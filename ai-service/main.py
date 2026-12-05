import logging
import secrets
import json
from typing import Optional

from fastapi import FastAPI, UploadFile, Form, File, HTTPException, Header, Depends
from fastapi.responses import JSONResponse

from app.config import settings
from app.schemas import (
    IngestResponse, QueryRequest, QueryResponse, DeleteResponse,
    HealthResponse, CompareResponse, GapAnalysisResponse, QueryDocument,
)
from app.loaders import UnsupportedFileTypeError
from app.rag import ingest_document, answer_question, delete_document_vectors, delete_project_vectors
from app.vector_store import is_qdrant_reachable
from fastapi.concurrency import run_in_threadpool
from app.compare import compare_versions
from app.gap_analysis import run_gap_analysis

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("eeip-ai-service")

app = FastAPI(title="EEIP AI Service", version="0.1.0")


def verify_internal_key(x_internal_key: str = Header(default="")):
    expected = settings.internal_api_key
    if not expected or not secrets.compare_digest(x_internal_key, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing internal API key")


@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(status="ok", qdrant_reachable=is_qdrant_reachable())


@app.post("/ingest", response_model=IngestResponse, dependencies=[Depends(verify_internal_key)])
async def ingest(
    project_id: str = Form(...),
    document_id: str = Form(...),
    document_name: str = Form(...),
    file: UploadFile = File(...),
):
    file_bytes = await file.read()
    try:
        chunk_count = ingest_document(
            project_id=project_id,
            document_id=document_id,
            document_name=document_name,
            file_bytes=file_bytes,
            filename=file.filename,
        )
    except UnsupportedFileTypeError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.exception("Ingest failed for document_id=%s", document_id)
        raise HTTPException(status_code=502, detail=f"Failed to process document: {exc}")

    return IngestResponse(document_id=document_id, chunks_indexed=chunk_count)


@app.post("/query", response_model=QueryResponse, dependencies=[Depends(verify_internal_key)])
def query(payload: QueryRequest):
    document_versions = {d.document_id: d.version for d in payload.documents}
    try:
        answer, referenced_document = answer_question(
            payload.project_id, payload.question, document_versions
        )
    except Exception as exc:
        logger.exception("Query failed for project_id=%s", payload.project_id)
        raise HTTPException(status_code=502, detail=f"Failed to answer question: {exc}")

    return QueryResponse(answer=answer, referenced_document=referenced_document)


@app.delete("/documents/{document_id}", response_model=DeleteResponse, dependencies=[Depends(verify_internal_key)])
def delete_document(document_id: str, project_id: Optional[str] = None):
    try:
        delete_document_vectors(document_id, project_id)
    except Exception as exc:
        logger.exception("Delete failed for document_id=%s", document_id)
        raise HTTPException(status_code=502, detail=f"Failed to delete document vectors: {exc}")

    return DeleteResponse(document_id=document_id, deleted=True)


@app.delete("/projects/{project_id}/vectors", dependencies=[Depends(verify_internal_key)])
def delete_project(project_id: str):
    try:
        delete_project_vectors(project_id)
    except Exception as exc:
        logger.exception("Project vector delete failed for project_id=%s", project_id)
        raise HTTPException(status_code=502, detail=f"Failed to delete project vectors: {exc}")

    return {"project_id": project_id, "deleted": True}

@app.post("/compare", response_model=CompareResponse, dependencies=[Depends(verify_internal_key)])
async def compare(
    old_name: str = Form(...),
    old_version: int = Form(...),
    old_file: UploadFile = File(...),
    new_name: str = Form(...),
    new_version: int = Form(...),
    new_file: UploadFile = File(...),
):
    old_bytes = await old_file.read()
    new_bytes = await new_file.read()
    try:
        result = await run_in_threadpool(
            compare_versions,
            old_name, old_version, old_bytes, old_file.filename,
            new_name, new_version, new_bytes, new_file.filename,
        )
    except (UnsupportedFileTypeError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.exception("Compare failed for %s v%s vs v%s", new_name, old_version, new_version)
        raise HTTPException(status_code=502, detail=f"Failed to compare documents: {exc}")

    return CompareResponse(**result)

@app.post("/gap-analysis", response_model=GapAnalysisResponse, dependencies=[Depends(verify_internal_key)])
async def gap_analysis(
    project_id: str = Form(...),
    requirements_name: str = Form(...),
    requirements_version: int = Form(...),
    documents: str = Form(...),
    requirements_file: UploadFile = File(...),
):
    try:
        evidence = {d.document_id: d.version for d in (QueryDocument(**item) for item in json.loads(documents))}
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid documents list")

    if not evidence:
        raise HTTPException(status_code=400, detail="No documents to check against")

    file_bytes = await requirements_file.read()
    try:
        result = await run_in_threadpool(
            run_gap_analysis,
            project_id, requirements_name, requirements_version,
            file_bytes, requirements_file.filename, evidence,
        )
    except (UnsupportedFileTypeError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.exception("Gap analysis failed for project_id=%s", project_id)
        raise HTTPException(status_code=502, detail=f"Failed to run gap analysis: {exc}")

    return GapAnalysisResponse(**result)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request, exc):
    logger.exception("Unhandled error on %s", request.url)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})
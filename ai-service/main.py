import logging

from fastapi import FastAPI, UploadFile, Form, File, HTTPException, Header, Depends
from fastapi.responses import JSONResponse

from app.config import settings
from app.schemas import IngestResponse, QueryRequest, QueryResponse, DeleteResponse, HealthResponse
from app.loaders import UnsupportedFileTypeError
from app.rag import ingest_document, answer_question, delete_document_vectors
from app.vector_store import is_qdrant_reachable

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("eeip-ai-service")

app = FastAPI(title="EEIP AI Service", version="0.1.0")


def verify_internal_key(x_internal_key: str = Header(default="")):
    """
    This service is only ever called by the Spring Boot backend, never
    directly by the browser — it should not be publicly exposed. This
    header check is a minimum bar, not a substitute for network-level
    isolation (keep this service off the public internet if you can).
    """
    if settings.internal_api_key and x_internal_key != settings.internal_api_key:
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
    try:
        answer, referenced_document = answer_question(payload.project_id, payload.question)
    except Exception as exc:
        logger.exception("Query failed for project_id=%s", payload.project_id)
        raise HTTPException(status_code=502, detail=f"Failed to answer question: {exc}")

    return QueryResponse(answer=answer, referenced_document=referenced_document)


@app.delete("/documents/{document_id}", response_model=DeleteResponse, dependencies=[Depends(verify_internal_key)])
def delete_document(document_id: str):
    try:
        delete_document_vectors(document_id)
    except Exception as exc:
        logger.exception("Delete failed for document_id=%s", document_id)
        raise HTTPException(status_code=502, detail=f"Failed to delete document vectors: {exc}")

    return DeleteResponse(document_id=document_id, deleted=True)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request, exc):
    logger.exception("Unhandled error on %s", request.url)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})

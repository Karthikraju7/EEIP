from typing import Optional
from pydantic import BaseModel


class IngestResponse(BaseModel):
    document_id: str
    chunks_indexed: int


class QueryRequest(BaseModel):
    project_id: str
    question: str


class QueryResponse(BaseModel):
    answer: str
    referenced_document: Optional[str] = None


class DeleteResponse(BaseModel):
    document_id: str
    deleted: bool


class HealthResponse(BaseModel):
    status: str
    qdrant_reachable: bool

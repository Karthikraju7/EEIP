from typing import List, Optional
from pydantic import BaseModel


class IngestResponse(BaseModel):
    document_id: str
    chunks_indexed: int


class QueryDocument(BaseModel):
    document_id: str
    version: int


class QueryRequest(BaseModel):
    project_id: str
    question: str
    documents: List[QueryDocument]


class QueryResponse(BaseModel):
    answer: str
    referenced_document: Optional[str] = None


class DeleteResponse(BaseModel):
    document_id: str
    deleted: bool


class HealthResponse(BaseModel):
    status: str
    qdrant_reachable: bool

class CompareResponse(BaseModel):
    summary: str
    changed_sections: int
    truncated: bool

class GapEvidence(BaseModel):
    document_name: Optional[str] = None
    version: Optional[int] = None
    page: Optional[int] = None
    excerpt: str


class GapResult(BaseModel):
    requirement: str
    status: str
    explanation: str
    searched_again: bool = False
    evidence: List[GapEvidence]


class GapAnalysisResponse(BaseModel):
    requirements_document: str
    total_requirements: int
    covered: int
    ambiguous: int
    possible_gaps: int
    truncated: bool
    results: List[GapResult]
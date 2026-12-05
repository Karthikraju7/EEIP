import operator
import re
import time
from functools import lru_cache, wraps
from typing import Annotated, Dict, List, Literal, TypedDict

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel, Field
from qdrant_client.http import models as qmodels

try:
    from langgraph.types import Send
except ImportError:
    from langgraph.constants import Send

from app.config import settings
from app.loaders import load_documents_from_bytes
from app.vector_store import get_vector_store

MAX_REQUIREMENTS = 8
MAX_CONCURRENCY = 2
MAX_WINDOWS = 8
WINDOW_CHARS = 6000
EXCERPT_CHARS = 350
RECURSION_LIMIT = 50

EXTRACT_PROMPT = """Extract the functional requirements from the text below, which comes from a software requirements document.

Rules:
- Include only requirements that are explicitly stated. Do not invent or infer any.
- Write each as one short, standalone sentence that keeps the original meaning and key terms.
- Skip background, goals, definitions and general quality targets such as performance or uptime.
- If the text has no requirements, return an empty list.

Text:
{text}
"""

JUDGE_PROMPT = """You check whether a software requirement is covered by technical documentation.

Requirement:
{requirement}

Excerpts from the project's other documents (numbered):
{excerpts}

Decide using ONLY these excerpts:
- COVERED: an excerpt explicitly describes how this requirement is met.
- PARTIAL: excerpts relate to it but are incomplete, vague or only cover part of it.
- NOT_FOUND: none of the excerpts address it.

Rules:
- List the numbers of the excerpts that support your verdict in evidence_numbers. Use an empty list for NOT_FOUND.
- The excerpts are only a sample of the documents, so NOT_FOUND means "not found in these excerpts", not proof that it is missing.
- Write explanation as one or two plain sentences. Do not invent details.
- Do not mention excerpt numbers in the explanation. Refer to "the documentation" or the document names instead.
"""


def timed(fn):
    @wraps(fn)
    def wrapper(state):
        start = time.perf_counter()
        try:
            return fn(state)
        finally:
            print(f"[gap] {fn.__name__} {time.perf_counter() - start:.1f}s", flush=True)

    return wrapper


class ExtractedRequirements(BaseModel):
    requirements: List[str] = Field(default_factory=list)


class CoverageJudgement(BaseModel):
    verdict: Literal["COVERED", "PARTIAL", "NOT_FOUND"]
    evidence_numbers: List[int] = Field(default_factory=list)
    explanation: str


class GapState(TypedDict):
    project_id: str
    requirements_text: str
    evidence_versions: Dict[str, int]
    requirements: List[str]
    truncated: bool
    results: Annotated[List[dict], operator.add]


class AnalyzeInput(TypedDict):
    project_id: str
    evidence_versions: Dict[str, int]
    requirement: str
    position: int


@lru_cache
def _llm() -> ChatGoogleGenerativeAI:
    return ChatGoogleGenerativeAI(
        model=settings.gemini_chat_model,
        google_api_key=settings.google_api_key,
        max_retries=1,
        timeout=60,
    )


@lru_cache
def _extractor():
    return _llm().with_structured_output(ExtractedRequirements)


@lru_cache
def _judge():
    return _llm().with_structured_output(CoverageJudgement)


@timed
def extract_requirements(state: GapState) -> dict:
    splitter = RecursiveCharacterTextSplitter(chunk_size=WINDOW_CHARS, chunk_overlap=0)
    windows = splitter.split_text(state["requirements_text"])
    truncated = len(windows) > MAX_WINDOWS

    found: List[str] = []
    seen = set()
    failures = 0
    processed = 0

    for window in windows[:MAX_WINDOWS]:
        processed += 1
        try:
            out = _extractor().invoke(EXTRACT_PROMPT.format(text=window))
        except Exception as exc:
            print(f"[gap] extract failed: {type(exc).__name__}: {str(exc)[:300]}", flush=True)
            out = None
        if out is None:
            failures += 1
            continue

        for item in out.requirements:
            text = re.sub(r"\s+", " ", item).strip()
            key = text.lower()
            if len(text) < 8 or key in seen:
                continue
            seen.add(key)
            found.append(text)

        if len(found) > MAX_REQUIREMENTS:
            break

    if processed and failures == processed:
        raise RuntimeError("Could not extract requirements from the document")

    if len(found) > MAX_REQUIREMENTS:
        truncated = True
        found = found[:MAX_REQUIREMENTS]

    return {"requirements": found, "truncated": truncated}


def fan_out(state: GapState):
    if not state["requirements"]:
        return END
    return [
        Send(
            "analyze",
            {
                "project_id": state["project_id"],
                "evidence_versions": state["evidence_versions"],
                "requirement": requirement,
                "position": position,
            },
        )
        for position, requirement in enumerate(state["requirements"])
    ]


def _retrieve(payload: AnalyzeInput) -> List[dict]:
    versions = payload["evidence_versions"]

    search_filter = qmodels.Filter(
        must=[
            qmodels.FieldCondition(
                key="metadata.project_id",
                match=qmodels.MatchValue(value=str(payload["project_id"])),
            ),
            qmodels.FieldCondition(
                key="metadata.document_id",
                match=qmodels.MatchAny(any=list(versions.keys())),
            ),
        ]
    )

    docs = get_vector_store().similarity_search(
        payload["requirement"],
        k=settings.retrieval_top_k + 2,
        filter=search_filter,
    )

    evidence = []
    for doc in docs:
        document_id = str(doc.metadata.get("document_id"))
        page = doc.metadata.get("page")
        evidence.append(
            {
                "document_name": doc.metadata.get("document_name"),
                "version": versions.get(document_id),
                "page": page + 1 if isinstance(page, int) else None,
                "text": doc.page_content,
            }
        )
    return evidence


def _judge_requirement(requirement: str, evidence: List[dict]) -> dict:
    if not evidence:
        return {
            "status": "possible_gap",
            "evidence_numbers": [],
            "explanation": "No related text was retrieved from the other documents.",
            "error": False,
        }

    excerpts = "\n\n".join(
        "[{n}] ({name}{version}{page}) {text}".format(
            n=i,
            name=e["document_name"],
            version=f" v{e['version']}" if e["version"] else "",
            page=f", page {e['page']}" if e["page"] else "",
            text=e["text"],
        )
        for i, e in enumerate(evidence, start=1)
    )

    try:
        out = _judge().invoke(JUDGE_PROMPT.format(requirement=requirement, excerpts=excerpts))
    except Exception as exc:
        print(f"[gap] judge failed: {type(exc).__name__}: {str(exc)[:300]}", flush=True)
        out = None

    if out is None:
        return {
            "status": "ambiguous",
            "evidence_numbers": [],
            "explanation": "The automatic check failed for this requirement, so it needs manual review.",
            "error": True,
        }

    numbers = sorted({n for n in out.evidence_numbers if 1 <= n <= len(evidence)})
    verdict = out.verdict
    explanation = out.explanation.strip()

    if verdict == "COVERED" and not numbers:
        verdict = "PARTIAL"
        explanation += " No supporting excerpt was cited, so this is treated as unconfirmed."
    elif verdict == "PARTIAL" and not numbers:
        verdict = "NOT_FOUND"

    status = {"COVERED": "covered", "PARTIAL": "ambiguous", "NOT_FOUND": "possible_gap"}[verdict]

    return {
        "status": status,
        "evidence_numbers": numbers if verdict != "NOT_FOUND" else [],
        "explanation": explanation,
        "error": False,
    }


@timed
def analyze_requirement(payload: AnalyzeInput) -> dict:
    evidence = _retrieve(payload)
    judgement = _judge_requirement(payload["requirement"], evidence)
    cited = [evidence[n - 1] for n in judgement["evidence_numbers"]]

    return {
        "results": [
            {
                "position": payload["position"],
                "requirement": payload["requirement"],
                "status": judgement["status"],
                "explanation": judgement["explanation"],
                "llm_error": judgement["error"],
                "evidence": [
                    {
                        "document_name": e["document_name"],
                        "version": e["version"],
                        "page": e["page"],
                        "excerpt": e["text"][:EXCERPT_CHARS],
                    }
                    for e in cited
                ],
            }
        ]
    }


@lru_cache
def _graph():
    graph = StateGraph(GapState)

    graph.add_node("extract", extract_requirements)
    graph.add_node("analyze", analyze_requirement)

    graph.add_edge(START, "extract")
    graph.add_conditional_edges("extract", fan_out)
    graph.add_edge("analyze", END)

    return graph.compile()


def run_gap_analysis(
    project_id: str,
    requirements_name: str,
    requirements_version: int,
    requirements_bytes: bytes,
    requirements_filename: str,
    evidence_versions: Dict[str, int],
) -> dict:
    docs = load_documents_from_bytes(requirements_bytes, requirements_filename)
    text = "\n\n".join(d.page_content for d in docs).strip()
    if not text:
        raise ValueError("The requirements document has no readable text")

    started = time.perf_counter()
    final = _graph().invoke(
        {
            "project_id": project_id,
            "requirements_text": text,
            "evidence_versions": evidence_versions,
            "requirements": [],
            "truncated": False,
            "results": [],
        },
        config={"recursion_limit": RECURSION_LIMIT, "max_concurrency": MAX_CONCURRENCY},
    )
    print(f"[gap] total {time.perf_counter() - started:.1f}s", flush=True)

    results = sorted(final.get("results", []), key=lambda r: r["position"])

    errors = sum(1 for r in results if r.get("llm_error"))
    if results and errors * 2 > len(results):
        raise RuntimeError(
            "The AI model failed for most requirements, possibly because of rate limits. "
            "Please try again in a minute."
        )

    for r in results:
        r.pop("position", None)
        r.pop("llm_error", None)

    return {
        "requirements_document": f"{requirements_name} (v{requirements_version})",
        "total_requirements": len(results),
        "covered": sum(1 for r in results if r["status"] == "covered"),
        "ambiguous": sum(1 for r in results if r["status"] == "ambiguous"),
        "possible_gaps": sum(1 for r in results if r["status"] == "possible_gap"),
        "truncated": final.get("truncated", False),
        "results": results,
    }
import uuid
from typing import Dict, Optional

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import ChatGoogleGenerativeAI
from qdrant_client.http import models as qmodels

from app.config import settings
from app.loaders import load_documents_from_bytes
from app.vector_store import get_vector_store, get_qdrant_client, ensure_collection
RAG_PROMPT = """You are an assistant answering questions about a software team's engineering documents.

Use ONLY the context below to answer.
If the context does not contain the answer, say:
"I couldn't find this information in the uploaded documents."

Instructions:
- Respond in plain text only.
- Do NOT use Markdown.
- Do NOT use **bold**, bullet points, headings, or tables.
- Write in short, natural sentences.
- Summarize instead of copying large portions of the document.
- If the user asks for a summary, provide a concise paragraph followed by key details on separate lines.
- Never invent information that is not present in the context.

Context:
{context}

Question:
{question}

Answer:
"""


def ingest_document(
    project_id: str,
    document_id: str,
    document_name: str,
    file_bytes: bytes,
    filename: str,
) -> int:
    raw_docs = load_documents_from_bytes(file_bytes, filename)

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
    )
    chunks = splitter.split_documents(raw_docs)

    if not chunks:
        return 0

    for chunk in chunks:
        chunk.metadata.update(
            {
                "project_id": project_id,
                "document_id": document_id,
                "document_name": document_name,
            }
        )

    store = get_vector_store()
    ids = [str(uuid.uuid4()) for _ in chunks]
    store.add_documents(chunks, ids=ids)

    return len(chunks)

NO_DOCUMENTS_MESSAGE = (
    "I couldn't find anything relevant in this project's documents yet. "
    "Try uploading the document that covers this, or rephrase the question."
)


def answer_question(
    project_id: str,
    question: str,
    document_versions: Optional[Dict[str, int]] = None,
) -> tuple[str, Optional[str]]:
    if document_versions is not None and not document_versions:
        return NO_DOCUMENTS_MESSAGE, None

    store = get_vector_store()

    conditions = [
        qmodels.FieldCondition(
            key="metadata.project_id",
            match=qmodels.MatchValue(value=str(project_id)),
        )
    ]

    if document_versions is not None:
        conditions.append(
            qmodels.FieldCondition(
                key="metadata.document_id",
                match=qmodels.MatchAny(any=list(document_versions.keys())),
            )
        )

    results = store.similarity_search(
        question,
        k=settings.retrieval_top_k,
        filter=qmodels.Filter(must=conditions),
    )

    if not results:
        return NO_DOCUMENTS_MESSAGE, None

    context = "\n\n---\n\n".join(doc.page_content for doc in results)

    top = results[0]
    referenced_document = top.metadata.get("document_name")
    version = (document_versions or {}).get(str(top.metadata.get("document_id")))
    if referenced_document and version is not None:
        referenced_document = f"{referenced_document} (v{version})"

    llm = ChatGoogleGenerativeAI(
        model=settings.gemini_chat_model,
        google_api_key=settings.google_api_key,
        temperature=0.2,
    )

    prompt = RAG_PROMPT.format(
        context=context,
        question=question,
    )

    response = llm.invoke(prompt)

    if isinstance(response.content, str):
        answer = response.content
    elif isinstance(response.content, list):
        answer = "".join(
            part.get("text", "")
            for part in response.content
            if isinstance(part, dict)
        )
    else:
        answer = str(response.content)

    return answer, referenced_document
    store = get_vector_store()

    project_filter = qmodels.Filter(
        must=[
            qmodels.FieldCondition(
                key="metadata.project_id",
                match=qmodels.MatchValue(value=str(project_id)),
            )
        ]
    )

    results = store.similarity_search(
        question,
        k=settings.retrieval_top_k,
        filter=project_filter,
    )


    if not results:
        return (
            "I couldn't find anything relevant in this project's documents yet. "
            "Try uploading the document that covers this, or rephrase the question.",
            None,
        )

    context = "\n\n---\n\n".join(doc.page_content for doc in results)
    referenced_document = results[0].metadata.get("document_name")


    llm = ChatGoogleGenerativeAI(
        model=settings.gemini_chat_model,
        google_api_key=settings.google_api_key,
        temperature=0.2,
    )

    prompt = RAG_PROMPT.format(
        context=context,
        question=question,
    )

    response = llm.invoke(prompt)


    if isinstance(response.content, str):
        answer = response.content
    elif isinstance(response.content, list):
        answer = "".join(
            part.get("text", "")
            for part in response.content
            if isinstance(part, dict)
        )
    else:
        answer = str(response.content)

    return answer, referenced_document


def _match(key: str, value) -> qmodels.FieldCondition:
    return qmodels.FieldCondition(key=key, match=qmodels.MatchValue(value=str(value)))


def _delete_by_filter(conditions: list) -> None:
    ensure_collection()
    get_qdrant_client().delete(
        collection_name=settings.qdrant_collection,
        points_selector=qmodels.FilterSelector(filter=qmodels.Filter(must=conditions)),
    )


def delete_document_vectors(document_id: str, project_id: Optional[str] = None) -> None:
    conditions = [_match("metadata.document_id", document_id)]
    if project_id:
        conditions.append(_match("metadata.project_id", project_id))
    _delete_by_filter(conditions)


def delete_project_vectors(project_id: str) -> None:
    _delete_by_filter([_match("metadata.project_id", project_id)])
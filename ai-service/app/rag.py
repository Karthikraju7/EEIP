import uuid
from typing import Optional

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import ChatGoogleGenerativeAI
from qdrant_client.http import models as qmodels

from app.config import settings
from app.loaders import load_documents_from_bytes
from app.vector_store import get_vector_store, get_qdrant_client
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


def answer_question(project_id: str, question: str) -> tuple[str, Optional[str]]:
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

    print("Project ID:", project_id)
    print("Results found:", len(results))

    for doc in results:
        print(doc.metadata)

    if not results:
        return (
            "I couldn't find anything relevant in this project's documents yet. "
            "Try uploading the document that covers this, or rephrase the question.",
            None,
        )

    context = "\n\n---\n\n".join(doc.page_content for doc in results)
    referenced_document = results[0].metadata.get("document_name")

    print("Chat Model:", settings.gemini_chat_model)
    print("API Key Prefix:", settings.google_api_key[:12])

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

    print(type(response.content))
    print(response.content)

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


def delete_document_vectors(document_id: str) -> None:
    client = get_qdrant_client()

    client.delete(
        collection_name=settings.qdrant_collection,
        points_selector=qmodels.FilterSelector(
            filter=qmodels.Filter(
                must=[
                    qmodels.FieldCondition(
                        key="metadata.document_id",
                        match=qmodels.MatchValue(value=str(document_id)),
                    )
                ]
            )
        ),
    )
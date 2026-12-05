from functools import lru_cache

from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_qdrant import QdrantVectorStore

from app.config import settings

# gemini-embedding-001 outputs 3072-dimensional vectors
EMBEDDING_DIM = 3072

_collection_ready = False


@lru_cache
def get_qdrant_client() -> QdrantClient:
    kwargs = {
        "url": settings.qdrant_url,
        "timeout": 30,
        "check_compatibility": False,
    }

    if settings.qdrant_api_key:
        kwargs["api_key"] = settings.qdrant_api_key

    return QdrantClient(**kwargs)


@lru_cache
def get_embeddings() -> GoogleGenerativeAIEmbeddings:
    return GoogleGenerativeAIEmbeddings(
        model=settings.gemini_embedding_model,
        google_api_key=settings.google_api_key,
    )


def ensure_collection() -> None:
    global _collection_ready
    if _collection_ready:
        return

    client = get_qdrant_client()

    existing = [c.name for c in client.get_collections().collections]

    if settings.qdrant_collection not in existing:
        client.create_collection(
            collection_name=settings.qdrant_collection,
            vectors_config=qmodels.VectorParams(
                size=EMBEDDING_DIM,
                distance=qmodels.Distance.COSINE,
            ),
        )

        client.create_payload_index(
            collection_name=settings.qdrant_collection,
            field_name="metadata.project_id",
            field_schema=qmodels.PayloadSchemaType.KEYWORD,
        )

        client.create_payload_index(
            collection_name=settings.qdrant_collection,
            field_name="metadata.document_id",
            field_schema=qmodels.PayloadSchemaType.KEYWORD,
        )

    _collection_ready = True


def get_vector_store() -> QdrantVectorStore:
    ensure_collection()

    return QdrantVectorStore(
        client=get_qdrant_client(),
        collection_name=settings.qdrant_collection,
        embedding=get_embeddings(),
    )


def is_qdrant_reachable() -> bool:
    try:
        get_qdrant_client().get_collections()
        return True
    except Exception:
        return False
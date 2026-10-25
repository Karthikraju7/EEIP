import json
import os
import warnings

warnings.filterwarnings("ignore")

from qdrant_client.http import models as qmodels

from app.config import settings
from app.rag import delete_document_vectors, ingest_document
from app.vector_store import get_qdrant_client, get_vector_store

settings.qdrant_collection = "eval_isolation"
settings.chunk_size = 1000
settings.chunk_overlap = 150

with open("eval_set.json", encoding="utf-8") as f:
    data = json.load(f)


def only(project_id):
    return qmodels.Filter(
        must=[qmodels.FieldCondition(key="metadata.project_id", match=qmodels.MatchValue(value=project_id))]
    )


try:
    get_qdrant_client().delete_collection(settings.qdrant_collection)
except Exception:
    pass

for i, path in enumerate(data["docs"]):
    name = os.path.basename(path)
    with open(path, "rb") as f:
        ingest_document("project_a", f"doc{i}", name, f.read(), name)

store = get_vector_store()
questions = [item["q"] for item in data["questions"][:10]]

leaks = 0
for q in questions:
    leaks += len(store.similarity_search(q, k=4, filter=only("project_b")))

found = sum(1 for q in questions if store.similarity_search(q, k=4, filter=only("project_a")))

print(f"cross-project leaks: {leaks} chunks returned for {len(questions)} queries to project_b (expected 0)")
print(f"same-project queries that returned results: {found}/{len(questions)}")

delete_document_vectors("doc0")
stale = 0
for q in questions:
    docs = store.similarity_search(q, k=6, filter=only("project_a"))
    stale += sum(1 for d in docs if d.metadata.get("document_id") == "doc0")
print(f"chunks from a deleted document still returned: {stale} (expected 0)")

get_qdrant_client().delete_collection(settings.qdrant_collection)
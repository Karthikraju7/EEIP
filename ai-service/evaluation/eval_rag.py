import contextlib
import io
import json
import os
import statistics
import time

from qdrant_client.http import models as qmodels

from app.config import settings
from app.rag import answer_question, ingest_document
from app.vector_store import get_qdrant_client, get_vector_store

PROJECT_ID = "eval"
CONFIGS = [(500, 75), (1000, 150), (1500, 225)]
MAX_K = 6
PAUSE = 4.5

with open("eval_set.json", encoding="utf-8") as f:
    data = json.load(f)

project_filter = qmodels.Filter(
    must=[qmodels.FieldCondition(key="metadata.project_id", match=qmodels.MatchValue(value=PROJECT_ID))]
)


def norm(text):
    return " ".join(text.lower().replace("’", "'").split())


def drop_collection(name):
    try:
        get_qdrant_client().delete_collection(name)
    except Exception:
        pass


def ingest_all():
    total = 0
    for i, path in enumerate(data["docs"]):
        name = os.path.basename(path)
        with open(path, "rb") as f:
            total += ingest_document(PROJECT_ID, f"doc{i}", name, f.read(), name)
    return total


def first_hit_ranks():
    store = get_vector_store()
    ranks = []
    for item in data["questions"]:
        docs = store.similarity_search(item["q"], k=MAX_K, filter=project_filter)
        rank = None
        for i, d in enumerate(docs, start=1):
            if norm(item["phrase"]) in norm(d.page_content):
                rank = i
                break
        ranks.append(rank)
        time.sleep(1.5)
    return ranks


def hit_rate(ranks, k):
    return 100 * sum(1 for r in ranks if r and r <= k) / len(ranks)


def mrr(ranks):
    return sum(1 / r for r in ranks if r) / len(ranks)


def ask(question):
    for _ in range(2):
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                answer, _ = answer_question(PROJECT_ID, question)
            return answer
        except Exception:
            time.sleep(20)
    return ""


results = {}
for i, (size, overlap) in enumerate(CONFIGS):
    if i > 0:
        print("Waiting 65 seconds for Gemini embedding quota to reset...")
        time.sleep(65)
    settings.chunk_size = size
    settings.chunk_overlap = overlap
    settings.qdrant_collection = f"eval_{size}"
    drop_collection(settings.qdrant_collection)

    start = time.perf_counter()
    chunks = ingest_all()
    ingest_sec = time.perf_counter() - start

    ranks = first_hit_ranks()
    results[size] = {"hit4": hit_rate(ranks, 4), "mrr": mrr(ranks)}
    print(f"chunk {size}/{overlap}: {chunks} chunks | ingest {ingest_sec:.1f}s | "
          f"hit@1 {hit_rate(ranks, 1):.0f}% | hit@2 {hit_rate(ranks, 2):.0f}% | "
          f"hit@4 {hit_rate(ranks, 4):.0f}% | hit@6 {hit_rate(ranks, 6):.0f}% | MRR {mrr(ranks):.2f}")

best = max(results, key=lambda s: (results[s]["hit4"], results[s]["mrr"]))
settings.qdrant_collection = f"eval_{best}"

correct = 0
latencies = []
for item in data["questions"]:
    start = time.perf_counter()
    answer = ask(item["q"])
    latencies.append((time.perf_counter() - start) * 1000)
    if norm(item["phrase"]) in norm(answer):
        correct += 1
    time.sleep(PAUSE)

refused = 0
for q in data["out_of_scope"]:
    if "couldn't find" in norm(ask(q)):
        refused += 1
    time.sleep(PAUSE)

latencies.sort()
p95 = latencies[int(len(latencies) * 0.95) - 1]
print(f"best chunk size: {best}")
print(f"answer accuracy: {correct}/{len(data['questions'])}")
print(f"out-of-scope refusals: {refused}/{len(data['out_of_scope'])}")
print(f"end-to-end latency: median {statistics.median(latencies):.0f} ms | p95 {p95:.0f} ms")

for size, _ in CONFIGS:
    drop_collection(f"eval_{size}")
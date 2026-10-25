import warnings

warnings.filterwarnings("ignore")

import contextlib
import io
import json
import os
import time

from app.config import settings
from app.rag import answer_question, ingest_document
from app.vector_store import get_qdrant_client

PROJECT_ID = "eval"
COLLECTION = "eval_1000"
PROGRESS_FILE = "eval_answers_progress.json"
PAUSE = 15
N_QUESTIONS = 30
N_OOS = 10

settings.chunk_size = 1000
settings.chunk_overlap = 150
settings.qdrant_collection = COLLECTION

with open("eval_set.json", encoding="utf-8") as f:
    data = json.load(f)

names = [c.name for c in get_qdrant_client().get_collections().collections]
if COLLECTION not in names:
    print("eval_1000 missing, ingesting documents...")
    for i, path in enumerate(data["docs"]):
        name = os.path.basename(path)
        with open(path, "rb") as f:
            ingest_document(PROJECT_ID, f"doc{i}", name, f.read(), name)

progress = {"in": {}, "oos": {}}
if os.path.exists(PROGRESS_FILE):
    with open(PROGRESS_FILE, encoding="utf-8") as f:
        progress = json.load(f)

for group in ("in", "oos"):
    for k in list(progress[group]):
        v = progress[group][k]
        if not v["ok"] and "answer" not in v:
            del progress[group][k]


def save():
    with open(PROGRESS_FILE, "w", encoding="utf-8") as f:
        json.dump(progress, f)


def norm(text):
    return " ".join(text.lower().replace("’", "'").split())


def is_quota(err):
    e = err.upper()
    return "RESOURCE_EXHAUSTED" in e or "429" in e


def ask(question):
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            answer, _ = answer_question(PROJECT_ID, question)
    except Exception as e:
        return None, str(e)
    return answer, ""


def stop_for_quota():
    save()
    print("Quota exhausted. Progress saved - run the script again later and it continues.")
    raise SystemExit


questions = data["questions"][:N_QUESTIONS]
for n, item in enumerate(questions, start=1):
    key = str(n)
    if key in progress["in"]:
        continue
    answer, err = ask(item["q"])
    if answer is None:
        print(f"[{n}/{len(questions)}] ERROR: {err[:600]}")
        if is_quota(err):
            stop_for_quota()
        continue
    ok = norm(item["phrase"]) in norm(answer)
    progress["in"][key] = {"ok": ok, "answer": "" if ok else answer}
    save()
    print(f"[{n}/{len(questions)}] {'OK  ' if ok else 'MISS'} | {item['q']}")
    if not ok:
        print(f"      expected: {item['phrase']!r}")
        print(f"      got: {answer[:400]!r}")
    time.sleep(PAUSE)

out_of_scope = data["out_of_scope"][:N_OOS]
for n, q in enumerate(out_of_scope, start=1):
    key = str(n)
    if key in progress["oos"]:
        continue
    answer, err = ask(q)
    if answer is None:
        print(f"[oos {n}/{len(out_of_scope)}] ERROR: {err[:600]}")
        if is_quota(err):
            stop_for_quota()
        continue
    ok = "couldn't find" in norm(answer)
    progress["oos"][key] = {"ok": ok, "answer": "" if ok else answer}
    save()
    print(f"[oos {n}/{len(out_of_scope)}] {'REFUSED' if ok else 'ANSWERED'} | {q}")
    if not ok:
        print(f"      got: {answer[:400]!r}")
    time.sleep(PAUSE)

done_in = {k: v for k, v in progress["in"].items() if int(k) <= len(questions)}
done_oos = {k: v for k, v in progress["oos"].items() if int(k) <= len(out_of_scope)}
complete = len(done_in) == len(questions) and len(done_oos) == len(out_of_scope)

print()
print(f"answer accuracy: {sum(1 for v in done_in.values() if v['ok'])}/{len(done_in)} answered")
print(f"out-of-scope refusals: {sum(1 for v in done_oos.values() if v['ok'])}/{len(done_oos)} answered")

if complete:
    for size in (500, 1000, 1500):
        try:
            get_qdrant_client().delete_collection(f"eval_{size}")
        except Exception:
            pass
    print("Finished. Temporary collections deleted.")
else:
    print("Incomplete - run the script again to finish the remaining questions.")
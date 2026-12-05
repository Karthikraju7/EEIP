import sys
from pathlib import Path

from app.gap_analysis import run_gap_analysis
from app.rag import delete_project_vectors, ingest_document

DOCS = Path("evaluation/eval_docs")
PROJECT = "gap-test"

api = DOCS / "payments-api-spec.pdf"
arch = DOCS / "payments-architecture.pdf"
req = Path(sys.argv[1]) if len(sys.argv) > 1 else DOCS / "payments-requirements.pdf"

try:
    delete_project_vectors(PROJECT)
    ingest_document(PROJECT, "9001", api.name, api.read_bytes(), api.name)
    ingest_document(PROJECT, "9002", arch.name, arch.read_bytes(), arch.name)

    result = run_gap_analysis(
        PROJECT, req.name, 1, req.read_bytes(), req.name, {"9001": 1, "9002": 1}
    )

    print(result["requirements_document"])
    print(
        "total", result["total_requirements"],
        "| covered", result["covered"],
        "| ambiguous", result["ambiguous"],
        "| possible gaps", result["possible_gaps"],
        "| truncated", result["truncated"],
    )
    for r in result["results"]:
        print("\n[" + r["status"] + "]", r["requirement"])
        print("  ", r["explanation"])
        for e in r["evidence"]:
            print("   -", e["document_name"], "v" + str(e["version"]), "p" + str(e["page"]))
finally:
    delete_project_vectors(PROJECT)
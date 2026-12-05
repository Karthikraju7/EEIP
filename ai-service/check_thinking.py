import time

from langchain_google_genai import ChatGoogleGenerativeAI

from app.config import settings
from app.gap_analysis import JUDGE_PROMPT, CoverageJudgement

REQUIREMENT = "A single payment request must not exceed 100,000 INR."
EXCERPTS = (
    "[1] (payments-api-spec.pdf v1, page 3) Create Payment. Method POST /api/payments. "
    "Request fields: orderId, amount, currency, paymentMethod. A single payment request must not "
    "exceed 100,000 INR. A successful request returns HTTP 201.\n\n"
    "[2] (payments-architecture.pdf v1, page 6) Sensitive payment information is never stored in the "
    "application database. Gateway transaction identifiers are stored instead.\n\n"
    "[3] (payments-api-spec.pdf v1, page 7) Invalid input is indicated by HTTP 400."
)

VARIANTS = {
    "default": {},
    "thinking_level=low": {"thinking_level": "low"},
    "thinking_level=minimal": {"thinking_level": "minimal"},
    "thinking_budget=0": {"thinking_budget": 0},
}

prompt = JUDGE_PROMPT.format(requirement=REQUIREMENT, excerpts=EXCERPTS)

for name, extra in VARIANTS.items():
    try:
        llm = ChatGoogleGenerativeAI(
            model=settings.gemini_chat_model,
            google_api_key=settings.google_api_key,
            max_retries=1,
            timeout=90,
            **extra,
        ).with_structured_output(CoverageJudgement)
    except Exception as exc:
        print(f"{name}: cannot build ({type(exc).__name__}: {str(exc)[:150]})", flush=True)
        continue

    for run in range(2):
        start = time.perf_counter()
        try:
            out = llm.invoke(prompt)
            verdict = out.verdict if out else None
            print(f"{name} run{run + 1}: {time.perf_counter() - start:.1f}s verdict={verdict}", flush=True)
        except Exception as exc:
            print(
                f"{name} run{run + 1}: ERR {type(exc).__name__} {str(exc)[:150]} "
                f"({time.perf_counter() - start:.1f}s)",
                flush=True,
            )
import time

from app.gap_analysis import _llm

for i in range(3):
    start = time.perf_counter()
    try:
        reply = _llm().invoke("Reply with the single word: ok")
        print("OK ", repr(reply.content), f"{time.perf_counter() - start:.1f}s")
    except Exception as exc:
        print("ERR", type(exc).__name__, str(exc)[:500], f"{time.perf_counter() - start:.1f}s")
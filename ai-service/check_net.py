import time

import httpx

from app.config import settings

targets = {
    "qdrant": (settings.qdrant_url, {"api-key": settings.qdrant_api_key or ""}),
    "gemini": ("https://generativelanguage.googleapis.com/", {}),
}

for name, (url, headers) in targets.items():
    for i in range(5):
        start = time.perf_counter()
        try:
            r = httpx.get(url, timeout=20, headers=headers)
            print(name, i + 1, "status", r.status_code, f"{time.perf_counter() - start:.1f}s")
        except Exception as exc:
            print(name, i + 1, "ERR", type(exc).__name__, f"{time.perf_counter() - start:.1f}s")
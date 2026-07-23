# EEIP AI Service (Phase 2)

FastAPI + LangChain + Qdrant + Gemini. This service is **internal only** — the
React frontend never talks to it directly. Spring Boot calls it for two things:
indexing a document after upload, and answering a chat question.

Verified: imports cleanly, boots with `uvicorn`, and fails *gracefully*
(clean 502, not a crash) when Qdrant/Gemini aren't reachable — tested without
live credentials. The actual RAG quality (chunking, retrieval, answers) is
**not** verified — that needs your real Gemini key and real documents, which
I don't have.

## Setup

```bash
cd ai-service
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Fill in `.env`:
1. **GOOGLE_API_KEY** — https://aistudio.google.com/apikey (free tier)
2. **QDRANT_URL** + **QDRANT_API_KEY** — create a free cluster at https://cloud.qdrant.io, or run locally: `docker run -p 6333:6333 qdrant/qdrant`
3. **INTERNAL_API_KEY** — make up any random string. Set the identical value in Spring Boot's config. This is a shared secret between the two backend services, not something the frontend or a user ever sees.

Run it:
```bash
uvicorn main:app --port 8001 --reload
```

Check it's alive: `curl http://localhost:8001/health` → `{"status":"ok","qdrant_reachable":true}`. If `qdrant_reachable` is `false`, fix that before testing anything else — every other endpoint depends on it.

## Endpoints (called by Spring Boot, not the browser)

### POST /ingest
`multipart/form-data`: `project_id`, `document_id`, `document_name` (form fields) + `file`.
Call this **after** Spring Boot has already saved the file and created the Document row — pass it the same `document_id` so vectors and the DB record can be matched later.
Response: `{ "document_id": "...", "chunks_indexed": 12 }`

### POST /query
JSON: `{ "project_id": "...", "question": "..." }`
Response: `{ "answer": "...", "referenced_document": "spec.pdf" }`
This is what `ChatController` should call and pass straight through to the frontend's chat response shape.

### DELETE /documents/{document_id}
Removes that document's vectors from Qdrant. Call this from wherever `DocumentController` currently deletes the file/DB row — otherwise deleted documents keep answering questions forever.

### GET /health
No auth required. Everything else requires header `X-Internal-Key: <INTERNAL_API_KEY>`.

## Wiring it into Spring Boot

You (or your friend) need to add HTTP calls from the existing controllers/services to this service. Rough shape — adapt to whatever your actual `DocumentService`/`ChatService` look like:

**application.yml**
```yaml
ai-service:
  base-url: http://localhost:8001
  internal-key: ${AI_SERVICE_INTERNAL_KEY}
```

**In DocumentService, after the file is saved and the Document entity is persisted:**
```java
MultipartBodyBuilder builder = new MultipartBodyBuilder();
builder.part("project_id", projectId.toString());
builder.part("document_id", document.getId().toString());
builder.part("document_name", document.getDocumentName());
builder.part("file", file.getResource());

webClient.post()
    .uri(aiServiceBaseUrl + "/ingest")
    .header("X-Internal-Key", aiServiceInternalKey)
    .contentType(MediaType.MULTIPART_FORM_DATA)
    .body(BodyInserters.fromMultipartData(builder.build()))
    .retrieve()
    .toBodilessEntity()
    .block();
```
If this call fails, decide now whether upload should still succeed with a "processing" state, or roll back — don't leave it undecided, that's exactly the kind of gap that turns into a confusing bug two weeks from now.

**In ChatService, replace the dummy response with:**
```java
Map<String, String> body = Map.of("project_id", projectId.toString(), "question", question);

QueryResponse response = webClient.post()
    .uri(aiServiceBaseUrl + "/query")
    .header("X-Internal-Key", aiServiceInternalKey)
    .bodyValue(body)
    .retrieve()
    .bodyToMono(QueryResponse.class)
    .block();

// response.answer() -> Conversation.answer
// response.referencedDocument() -> Conversation.referencedDocument (matches ChatResponse.referencedDocument)
```

**In DocumentService's delete method, add a call to `DELETE /documents/{documentId}` before or after the DB delete** — same pattern as above.

The `referencedDocument` field name in `/query`'s response (`referenced_document`, snake_case — Python convention) needs to map to the frontend's `referencedDocument` (camelCase) — make sure your `ChatResponse` DTO does that mapping; don't pass the raw snake_case through.

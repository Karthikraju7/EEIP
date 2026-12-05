# EEIP: Engineering Knowledge Workspace

> **EEIP** (Enterprise Engineering Intelligence Platform) is a full-stack workspace where software teams keep their engineering documents, such as requirement docs, API specs and design notes, in per-project workspaces. You can ask questions about them in plain English, track document versions, see what changed between versions, and check requirements against the technical documents. Every answer points back to the document it came from.

---

## Features

### Project Workspaces
* Create, edit and delete projects to keep each codebase or initiative isolated.
* Dashboard with live stats: projects, documents and AI conversations.

### Document Lifecycle
* Upload PDF, DOCX and TXT files. Each upload is chunked and indexed automatically and tracked as `PENDING`, `INDEXED` or `FAILED`. A failed upload shows its reason and has a Retry button.
* **Versioning:** upload a new version of an existing document. The newest successfully indexed version is the live one. Chat searches live versions only, and older versions stay available for download and history.
* **What changed:** pick any version and get a short summary of what changed from the previous one. The two texts are diffed first, and only the changed passages are sent to Gemini, so the summary stays tied to real changes.
* **Reliable deletion:** deleting a document or project hides it immediately, then a background worker removes its vectors, files and database rows. Failed steps are retried instead of silently leaving orphaned data.

### AI Chat, Grounded in Your Docs
* Answers are generated from the documents uploaded to the project, not from the model's general knowledge.
* Every answer cites its source document and version, for example `notes.txt (v2)`.
* Conversation history is saved per project.

### Requirement Gap Analysis (LangGraph)
* Pick a requirements document. EEIP extracts its requirements and checks each one against the live versions of the project's other documents.
* Each requirement is labelled **Covered**, **Ambiguous** or **Possible gap**, with the explanation and the cited excerpts (document, version, page).
* A possible gap means the requirement was not found in the retrieved text. It is never reported as "missing", because retrieval can miss things.

### Secure, Isolated Auth
* JWT authentication with protected routes on the API and the frontend.
* Every project and document lookup is scoped to the logged-in owner.
* Profile management with password change.

---

## Architecture

```mermaid
flowchart LR
    A[React frontend] -->|JWT REST| B[Spring Boot backend]
    B --> C[(PostgreSQL / Neon)]
    B --> D[(Uploaded files)]
    B -->|X-Internal-Key| E[FastAPI AI service]
    E --> F[(Qdrant)]
    E --> G[Google Gemini]
```

Three independently deployable services talk over REST. The frontend never talks to the AI service directly. Spring Boot is the only service exposed to the browser, which keeps the Gemini and Qdrant credentials off the client.

PostgreSQL is the source of truth for users, projects, document metadata, versions and conversations. Qdrant stores only vectors and retrieval metadata, never the original files.

### Document flow
1. Upload: Spring Boot saves the file and a `PENDING` row, then sends the file to FastAPI.
2. FastAPI chunks it (1,000 characters, 150 overlap), embeds each chunk with Gemini and stores the vectors in Qdrant, tagged with project and document ID.
3. Spring Boot marks the document `INDEXED` (or `FAILED` with a reason). A new version becomes the live one only after it is indexed, so a failed upload never hides a working version.

### Chat flow
1. Spring Boot sends the question plus the list of live, indexed document IDs for that project to FastAPI.
2. FastAPI embeds the question and searches Qdrant with a filter on the project ID and that document list, so old versions and deleted documents can never be retrieved.
3. It builds a grounded prompt, calls Gemini and returns the answer with the source document and version. Spring Boot saves the conversation.

### Deletion flow
1. One database transaction marks the item `DELETING` and inserts a cleanup task. The item disappears from the app immediately.
2. A scheduled worker (every 10 seconds) deletes the vectors from Qdrant by filter, then the files, then the database rows.
3. Failed steps are retried with exponential backoff (30 seconds up to 30 minutes, 8 attempts). Every step is safe to repeat. Tasks that keep failing are marked `FAILED` for manual attention.

PostgreSQL and Qdrant can't share one transaction, so this task-table approach gives reliable cross-system cleanup without adding a message broker.

### Gap analysis graph

```mermaid
flowchart TD
    S([Start]) --> X[Extract requirements]
    X --> B1[Analyze requirement 1]
    X --> B2[Analyze requirement 2]
    X --> BN[Analyze requirement N]
    B1 --> M[Merge results]
    B2 --> M
    BN --> M
    M --> E([Report])
```

Each branch retrieves evidence (filtered to the project and its live documents), asks Gemini for a structured verdict with numbered citations, and then checks the citations in code. A verdict with no valid citation is downgraded, so the model can't claim coverage it didn't cite. Branches run in parallel and the shared state merges their results.

LangGraph is used only here, where the workflow has real structure: extraction, a fan-out of independent branches and a merge. The plain chat Q&A stays a simple function.

---

## Evaluation

Measured on a 30-question set over three payments documents (architecture, API spec, requirements), before the versioning and gap analysis work. The retrieval pipeline itself is unchanged since.

| Chunk size / overlap | Chunks | Top-1 hit | Top-4 hit | MRR  |
|----------------------|--------|-----------|-----------|------|
| 500 / 75             | 53     | 80%       | 100%      | 0.89 |
| **1000 / 150**       | 27     | **93%**   | 100%      | 0.96 |
| 1500 / 225           | 27     | 93%       | 100%      | 0.96 |

1,000 / 150 was chosen as the smallest setting that reached the best result.

* **Answers:** 26/30 by strict phrase match. All 4 misses were correct answers worded differently from the expected phrase, so 30/30 on manual review.
* **Refusals:** 10/10 out-of-scope questions were refused with "I couldn't find this information".
* **Isolation:** 0 cross-project leaks over 10 queries, and 0 chunks returned from a deleted document.

---

## Tech Stack

| Category        | Technology                                               |
|-----------------|-----------------------------------------------------------|
| Frontend        | React, React Router, Axios, Tailwind CSS, Vite            |
| Backend         | Spring Boot, Spring Security, JWT, Spring Data JPA        |
| Database        | PostgreSQL (Neon)                                         |
| AI Service      | FastAPI, LangChain, LangGraph, Google Gemini              |
| Vector Store    | Qdrant                                                    |
| Security        | JWT, password hashing, internal service-to-service key    |

---

## Authentication & Authorization

* Users register and log in through Spring Boot, which issues a JWT.
* The frontend attaches the JWT to every protected request and clears the session on a `401`.
* Projects and documents are always looked up together with their owner, so one user can't read, download or delete another user's data.
* The AI service only accepts requests from Spring Boot, authenticated with an internal shared-secret header (`X-Internal-Key`). If the key is not configured, the AI service rejects every request.

---

## Running Locally

Each service reads its settings from environment variables. Don't commit real values.

**backend** (Spring Boot): `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `AI_SERVICE_URL`, `INTERNAL_API_KEY`

```
cd backend
./mvnw spring-boot:run
```

**ai-service** (FastAPI): create a `.env` with `GOOGLE_API_KEY`, `GEMINI_CHAT_MODEL`, `GEMINI_EMBEDDING_MODEL`, `QDRANT_URL`, `QDRANT_API_KEY`, `QDRANT_COLLECTION`, `CHUNK_SIZE`, `CHUNK_OVERLAP`, `RETRIEVAL_TOP_K`, `INTERNAL_API_KEY` (same value as the backend)

```
cd ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend** (React): optionally set `VITE_API_BASE_URL` (defaults to `http://localhost:8080/api`)

```
cd Frontend
npm install
npm run dev
```

---

## Known Limitations

* **Not deployed.** It runs locally only. Free hosting tiers were too limited for three services plus Qdrant. A Docker Compose setup is the next step.
* **Local file storage.** Uploads are stored on the backend's disk, so it can't run as several stateless instances. Fix: move files to object storage.
* **Single cleanup worker.** The deletion worker assumes one backend instance. Fix: row locking (`SELECT ... FOR UPDATE SKIP LOCKED`) on cleanup tasks.
* **Gap analysis scope.** One run checks at most 8 requirements, 2 at a time, to stay inside Gemini's rate limits, and results aren't saved. Fix: run it as a background job with polling and stored reports.
* **Evidence pool.** Gap analysis checks against all other live documents in the project, including other requirements documents, so keep requirements and design documents in separate projects or read the citations accordingly.
* **Possible gaps need a human.** They mean "not found in the retrieved text", not "missing".
* **Stateless chat.** Conversation history is saved but not fed back into the model, so each question is answered on its own.
* **Schema management.** Hibernate `ddl-auto: update` creates the tables. Fix: Flyway migrations.
* **Internal key rotation.** The shared secret has no rotation mechanism.

---

## Project Structure

```
EEIP/
├── Frontend/       # React + Tailwind: pages, components, services, auth context
├── backend/        # Spring Boot: controllers, services, repositories, entities, DTOs, cleanup worker
└── ai-service/     # FastAPI + LangChain + LangGraph: ingestion, retrieval, comparison, gap analysis, evaluation scripts
```

## Developed By

**Venu Madhav Nadavala**: Frontend (React) and AI service
**Karthik Dommaraju**: Backend (Spring Boot) and AI service 

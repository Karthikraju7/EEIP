# EEIP Frontend — Phase 1

React frontend for the Enterprise Engineering Intelligence Platform, built against the **Doc 2 (MVP)** endpoint spec. Auth, projects, documents, profile are fully wired. AI Chat is wired to the real endpoints — it will show a friendly error until the backend chat route exists, per your Phase 1 → Phase 2 plan.

## Run it

```bash
npm install
cp .env.example .env   # point VITE_API_BASE_URL at your friend's Spring Boot server
npm run dev
```

Runs on `http://localhost:5173`.

## The endpoint contract — get your friend to confirm this

The URLs are locked to Doc 2. What is **not** locked, and will break silently if mismatched, is the JSON shape. This frontend assumes:

**POST /api/auth/login, POST /api/auth/register**
```json
{ "token": "jwt-string", "user": { "id": 1, "name": "...", "email": "..." } }
```
If register doesn't return a token (e.g. requires email verification), the frontend already falls back to redirecting to `/login` — but confirm which behavior your friend is building.

**GET /api/auth/me** → the same `user` object shape as above (no `token` wrapper).

**GET /api/projects** → either a plain array or `{ "projects": [...] }` — frontend handles both. Each project needs: `id`, `projectName`, `description`, `documentCount`, `createdAt`.

**GET/POST /api/projects/{id}/documents** → array of documents (or `{ documents: [...] }`), each with: `id`, `documentName`, `fileType`, `uploadedAt`.

**Upload** is sent as `multipart/form-data` with field name `file`. Confirm Spring Boot expects that exact field name.

**POST /api/projects/{id}/chat** — request: `{ "question": "..." }`. Response assumed: `{ "answer": "...", "referencedDocument": "..." }`.

**GET /api/projects/{id}/chat/history** → array of `{ question, answer, referencedDocument, timestamp }` (or wrapped in `{ conversations: [...] }`).

**401 responses** trigger an automatic logout + redirect to `/login` globally (see `src/services/api.js`). Make sure Spring Security actually returns 401 (not 403) for expired/invalid JWTs, or this won't fire.

If any of these shapes differ from what your friend builds, the fastest fix is editing the relevant `.then((res) => res.data)` mapping in `src/services/*.js` and the field access in the matching page/component — not rewriting the UI.

## What's deliberately not done in Phase 1

- Document download button expects a raw file blob response (`responseType: 'blob'`). If Spring Boot returns a signed URL instead, swap the implementation in `documentService.js`.
- No pagination anywhere — fine for MVP, will matter once a project has 50+ documents.
- No optimistic UI beyond document delete. Everything else waits on the network response, which will feel slow on an unoptimized backend — flag it if that becomes a problem rather than assuming it's a frontend bug.

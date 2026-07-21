# EEIP — Backend API Spec (Phase 1)

For the Spring Boot side. Frontend (React) is already built against this exactly — endpoints, methods, and payload shapes. If you need to change something, tell me before you build it, not after — I'll have to change the frontend to match either way, but finding out early is cheaper.

Base path: `/api`. All endpoints except register/login/health require `Authorization: Bearer <jwt>`.

---

## Auth

### POST /api/auth/register
Request:
```json
{ "name": "Ada Lovelace", "email": "ada@example.com", "password": "min8chars" }
```
Response (200):
```json
{ "token": "jwt-string", "user": { "id": 1, "name": "Ada Lovelace", "email": "ada@example.com" } }
```
If you're not issuing a token on register (e.g. requiring email verification first), tell me — the frontend currently expects one and falls back to redirecting to login if it's missing.

### POST /api/auth/login
Request:
```json
{ "email": "ada@example.com", "password": "min8chars" }
```
Response (200): same shape as register.
Response (401) on bad credentials — frontend shows a generic "check your credentials" message, doesn't need a specific error format, but a JSON body with a `message` field will be shown if present:
```json
{ "message": "Invalid email or password" }
```

### GET /api/auth/me
Response (200): the `user` object only, no token wrapper:
```json
{ "id": 1, "name": "Ada Lovelace", "email": "ada@example.com" }
```
Response (401) if the token is invalid/expired — **must be 401, not 403**. The frontend auto-logs-out on 401 globally; it won't catch 403.

---

## Projects

### GET /api/projects
Returns all projects for the logged-in user. Response (200), either shape works (frontend handles both):
```json
[{ "id": 1, "projectName": "...", "description": "...", "documentCount": 3, "createdAt": "2026-07-01T10:00:00Z" }]
```

### GET /api/projects/{projectId}
Response (200): single project object, same shape as above.
Response (404) if not found or not owned by this user.

### POST /api/projects
Request:
```json
{ "projectName": "Payments Service Redesign", "description": "..." }
```
Response (201): the created project object.

### PUT /api/projects/{projectId}
Request: same shape as POST. Response (200): updated project.

### DELETE /api/projects/{projectId}
Response (204), no body.

---

## Documents

### POST /api/projects/{projectId}/documents
`multipart/form-data`, field name **must be `file`**. Accepts PDF, DOCX, TXT.
Response (201):
```json
{ "id": 101, "documentName": "spec.pdf", "fileType": "PDF", "uploadedAt": "2026-07-01T10:05:00Z" }
```
Response (400) if file type isn't one of the three — frontend just shows "Upload failed. Only PDF, DOCX, and TXT are supported," no need for a detailed error body.

### GET /api/projects/{projectId}/documents
Response (200): array of document objects, same shape as above.

### GET /api/documents/{documentId}
Response (200): single document object.

### GET /api/documents/{documentId}/download
Response (200): raw file bytes with correct `Content-Type` and `Content-Disposition: attachment; filename="..."`. Frontend requests this as a blob and triggers a browser download — if you return a signed URL instead of raw bytes, tell me, that's a different frontend implementation.

### DELETE /api/documents/{documentId}
Response (204), no body.

---

## AI Chat (Phase 1: dummy responses, Phase 2: real RAG)

### POST /api/projects/{projectId}/chat
Request:
```json
{ "question": "Explain the authentication flow." }
```
Response (200):
```json
{ "answer": "...", "referencedDocument": "architecture-notes.docx" }
```
`referencedDocument` can be null/omitted if there's no relevant source yet — frontend handles that fine. For Phase 1, this can just return a canned string; the frontend doesn't care how the answer was produced.

### GET /api/projects/{projectId}/chat/history
Response (200): array, oldest first:
```json
[{ "question": "...", "answer": "...", "referencedDocument": "...", "timestamp": "2026-07-01T10:32:00Z" }]
```

---

## Profile

### GET /api/users/profile
Response (200): `{ "name": "...", "email": "..." }`

### PUT /api/users/profile
Request: `{ "name": "..." }` (or whatever fields you decide are editable — confirm with me).
Response (200): updated profile.

### PUT /api/users/change-password
Request:
```json
{ "currentPassword": "...", "newPassword": "..." }
```
Response (200) on success. Response (400/401) if `currentPassword` is wrong — frontend shows a generic error either way.

---

## Non-negotiable for the frontend to work correctly

1. **401 for invalid/expired tokens, not 403.** The auto-logout depends on this.
2. **CORS** must allow `http://localhost:5173` (Vite dev server) with credentials if you're doing anything session-based, though pure JWT-in-header shouldn't need it.
3. Field names above are what the frontend reads directly (`projectName`, `documentName`, `fileType`, `uploadedAt`, `referencedDocument`). If your entity fields are named differently in the DB, that's fine — just make sure the DTOs serialize to these names, or tell me what you're actually returning so I update the frontend instead of you reshaping your entities to match me.

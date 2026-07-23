# 🧠 EEIP — Enterprise Engineering Intelligence Platform

> **EEIP** is a full-stack platform that lets software teams organize their engineering documents — API specs, requirement docs, design notes, meeting notes — into per-project workspaces and query them in plain English using Retrieval-Augmented Generation (RAG). Every answer is grounded in the actual uploaded document it came from, not a guess.

---

## 🚀 Features

### 📁 Project Workspaces
* Create, edit, and delete projects to keep each codebase or initiative's documents isolated.
* Dashboard view with live stats — total projects, documents uploaded, AI conversations.

### 📄 Document Management
* Upload PDF, DOCX, and TXT files per project.
* View, download, and delete uploaded documents.
* Every upload is automatically chunked and indexed for retrieval — no manual step required.

### 🤖 AI Chat, Grounded in Your Docs
* Ask questions about a project in plain language and get an answer generated from the documents actually uploaded to it — not the model's general knowledge.
* Every AI response cites the source document it was pulled from.
* Full conversation history saved per project.

### 🔐 Secure, Isolated Auth
* JWT-based authentication with protected routes on both the API and the frontend.
* Profile management with password change support.

### 🎨 Purpose-Built UI
* Dark, blueprint-inspired design system (custom Tailwind tokens, not default component-library styling).
* Fully responsive, built as a real multi-page app — not a single dumped dashboard.

---

## 🏗️ Architecture

Three independently deployable services, talking over REST:

```
React (frontend)
      │  JWT-authenticated REST calls
      ▼
Spring Boot (backend)  ──── owns auth, projects, documents, users, PostgreSQL
      │  internal REST calls (shared secret header)
      ▼
FastAPI (ai-service)    ──── owns chunking, embeddings, vector search, LLM calls
      │
      ▼
Qdrant (vector DB)  +  Google Gemini (embeddings + generation)
```

The frontend never talks to the AI service directly — every AI request goes through Spring Boot, which is the only service exposed to the browser. This keeps the LLM/vector-DB credentials off the client entirely.

**Document flow:** upload → Spring Boot stores the file + metadata in Postgres → forwards the file to FastAPI → FastAPI chunks it, embeds each chunk with Gemini, stores the vectors in Qdrant tagged with the project and document ID.

**Chat flow:** question → Spring Boot forwards it to FastAPI → FastAPI embeds the question, retrieves the nearest chunks from Qdrant *scoped to that project*, builds a grounded prompt, calls Gemini, returns the answer + source document name → Spring Boot saves the conversation and returns it to the frontend.

---

## ⚙️ Tech Stack

| Category            | Technology                                              |
|----------------------|----------------------------------------------------------|
| 🌐 Frontend          | React, React Router, Axios, Tailwind CSS, Vite           |
| 🧠 Backend           | Spring Boot, Spring Security, JWT Authentication          |
| 🗄️ Database          | PostgreSQL (Neon)                                         |
| 🤖 AI Service        | FastAPI, LangChain, Google Gemini (embeddings + chat)     |
| 🔎 Vector Store      | Qdrant                                                     |
| 🔒 Security          | JWT + password hashing + internal service-to-service auth |
| ☁️ Deployment         | *(add hosting details once deployed)*                     |

---

## 🔐 Authentication & Authorization

* Users register and log in through Spring Boot, which issues a **JWT** on success.
* The frontend attaches the JWT to every protected request via an Axios interceptor and clears the session automatically on a `401` response.
* The AI service is **never** exposed to the browser — it only accepts requests from Spring Boot, authenticated with a separate internal shared-secret header, kept entirely out of the frontend and out of version control.

---

## 📂 Project Structure

```
eeip/
├── frontend/       # React + Tailwind — pages, components, services, auth context
├── backend/        # Spring Boot — controllers, services, repositories, entities, DTOs
└── ai-service/      # FastAPI + LangChain — ingestion, embeddings, retrieval, RAG chat
```

Each service has its own README with setup steps, environment variables, and a full API reference.

---

## 📝 Upcoming Features

* **Semantic document search** — search across all of a project's documents outside of the chat interface.
* **Team collaboration** — shared project access across multiple users, not just the owner.
* **GitHub repository import** — pull in README/docs directly from a linked repo.
* **Redis caching** — cache frequent queries and reduce redundant Gemini calls.
* **CI/CD pipeline** — automated builds and deploys for all three services.
* **Docker Compose** — one-command local spin-up of frontend, backend, AI service, Postgres, and Qdrant together.

---

## 👨‍💻 Developed By

**Venu Madhav Nadavala** — Frontend (React) & AI Service (FastAPI + LangChain + RAG)
**Karthik Dommaraju** — Backend (Spring Boot) & AI Service (FastAPI + LangChain + RAG)

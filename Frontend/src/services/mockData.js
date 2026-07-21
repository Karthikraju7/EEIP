// Mock data used only in Demo Mode (see AuthContext.loginDemo).
// Lets you preview the post-login UI before the Spring Boot backend exists.

export const MOCK_USER = { id: 1, name: 'Demo User', email: 'demo@eeip.dev' }

export const MOCK_PROJECTS = [
  {
    id: 1,
    projectName: 'Payments Service Redesign',
    description: 'API docs and architecture notes for the new payments microservice.',
    documentCount: 3,
    createdAt: '2026-06-12T10:00:00Z',
  },
  {
    id: 2,
    projectName: 'Auth Platform Migration',
    description: 'Requirement docs and meeting notes for moving to JWT-based auth.',
    documentCount: 2,
    createdAt: '2026-07-01T10:00:00Z',
  },
]

export const MOCK_DOCUMENTS = {
  1: [
    { id: 101, documentName: 'payments-api-spec.pdf', fileType: 'PDF', uploadedAt: '2026-06-12T10:05:00Z' },
    { id: 102, documentName: 'architecture-notes.docx', fileType: 'DOCX', uploadedAt: '2026-06-14T09:00:00Z' },
    { id: 103, documentName: 'meeting-notes-june.txt', fileType: 'TXT', uploadedAt: '2026-06-20T15:30:00Z' },
  ],
  2: [
    { id: 201, documentName: 'jwt-auth-requirements.pdf', fileType: 'PDF', uploadedAt: '2026-07-01T10:10:00Z' },
    { id: 202, documentName: 'migration-plan.docx', fileType: 'DOCX', uploadedAt: '2026-07-03T11:00:00Z' },
  ],
}

export const MOCK_CHAT_HISTORY = {
  1: [
    {
      question: 'Explain JWT Authentication.',
      answer:
        'JWT (JSON Web Token) authentication issues a signed token on login that the client sends with every request, so the server can verify identity without a session lookup.',
      referencedDocument: 'architecture-notes.docx',
      timestamp: '10:32 AM',
    },
  ],
  2: [],
}

export function isDemoMode() {
  return localStorage.getItem('eeip_token') === 'demo-token'
}

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms))

export const mockApi = {
  getProjects: async () => {
    await delay()
    return MOCK_PROJECTS
  },
  getProject: async (id) => {
    await delay()
    const project = MOCK_PROJECTS.find((p) => String(p.id) === String(id))
    if (!project) throw new Error('Not found')
    return project
  },
  createProject: async (payload) => {
    await delay()
    const project = {
      id: Date.now(),
      documentCount: 0,
      createdAt: new Date().toISOString(),
      ...payload,
    }
    MOCK_PROJECTS.unshift(project)
    return project
  },
  getDocuments: async (projectId) => {
    await delay()
    return MOCK_DOCUMENTS[projectId] || []
  },
  uploadDocument: async (projectId, file, onProgress) => {
    onProgress?.(100)
    await delay()
    const doc = {
      id: Date.now(),
      documentName: file.name,
      fileType: file.name.split('.').pop().toUpperCase(),
      uploadedAt: new Date().toISOString(),
    }
    MOCK_DOCUMENTS[projectId] = [...(MOCK_DOCUMENTS[projectId] || []), doc]
    return doc
  },
  deleteDocument: async () => {
    await delay(200)
    return { success: true }
  },
  downloadDocument: async (documentName) => {
    await delay(200)
    return new Blob(
      [`Demo file: ${documentName}\n\nThis is placeholder content — real downloads will stream the actual file once the backend is connected.`],
      { type: 'text/plain' }
    )
  },
  getChatHistory: async (projectId) => {
    await delay()
    return MOCK_CHAT_HISTORY[projectId] || []
  },
  askQuestion: async (projectId, question) => {
    await delay(600)
    return {
      answer: `This is a demo answer for "${question}" — real answers will come from Gemini + RAG once the backend and Phase 2 AI service are wired in.`,
      referencedDocument: (MOCK_DOCUMENTS[projectId] || [])[0]?.documentName,
    }
  },
}

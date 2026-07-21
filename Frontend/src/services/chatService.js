import api from './api'
import { isDemoMode, mockApi } from './mockData'

// POST /api/projects/{projectId}/chat
export const askQuestion = (projectId, question) =>
  isDemoMode()
    ? mockApi.askQuestion(projectId, question)
    : api.post(`/projects/${projectId}/chat`, { question }).then((res) => res.data)

// GET /api/projects/{projectId}/chat/history
export const getChatHistory = (projectId) =>
  isDemoMode()
    ? mockApi.getChatHistory(projectId)
    : api.get(`/projects/${projectId}/chat/history`).then((res) => res.data)

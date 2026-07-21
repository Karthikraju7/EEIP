import api from './api'
import { isDemoMode, mockApi } from './mockData'

// GET /api/projects
export const getProjects = () =>
  isDemoMode() ? mockApi.getProjects() : api.get('/projects').then((res) => res.data)

// GET /api/projects/{projectId}
export const getProject = (projectId) =>
  isDemoMode() ? mockApi.getProject(projectId) : api.get(`/projects/${projectId}`).then((res) => res.data)

// POST /api/projects
export const createProject = (payload) =>
  isDemoMode() ? mockApi.createProject(payload) : api.post('/projects', payload).then((res) => res.data)

// PUT /api/projects/{projectId}
export const updateProject = (projectId, payload) =>
  api.put(`/projects/${projectId}`, payload).then((res) => res.data)

// DELETE /api/projects/{projectId}
export const deleteProject = (projectId) => api.delete(`/projects/${projectId}`).then((res) => res.data)

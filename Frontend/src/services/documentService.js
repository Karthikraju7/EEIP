import api from './api'
import { isDemoMode, mockApi } from './mockData'

// POST /api/projects/{projectId}/documents (multipart upload)
export const uploadDocument = (projectId, file, onProgress) => {
  if (isDemoMode()) return mockApi.uploadDocument(projectId, file, onProgress)

  const formData = new FormData()
  formData.append('file', file)
  return api
    .post(`/projects/${projectId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total))
        }
      },
    })
    .then((res) => res.data)
}

// GET /api/projects/{projectId}/documents
export const getDocuments = (projectId) =>
  isDemoMode()
    ? mockApi.getDocuments(projectId)
    : api.get(`/projects/${projectId}/documents`).then((res) => res.data)

// GET /api/documents/{documentId}
export const getDocument = (documentId) => api.get(`/documents/${documentId}`).then((res) => res.data)

// GET /api/documents/{documentId}/download
export const downloadDocument = (documentId, documentName) =>
  isDemoMode()
    ? mockApi.downloadDocument(documentName)
    : api.get(`/documents/${documentId}/download`, { responseType: 'blob' }).then((res) => res.data)

// DELETE /api/documents/{documentId}
export const deleteDocument = (documentId) =>
  isDemoMode() ? mockApi.deleteDocument(documentId) : api.delete(`/documents/${documentId}`).then((res) => res.data)

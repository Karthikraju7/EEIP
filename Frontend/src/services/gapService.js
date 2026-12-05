import api from './api'

// POST /api/projects/{projectId}/gap-analysis
export const runGapAnalysis = (projectId, requirementsDocumentId) =>
  api.post(`/projects/${projectId}/gap-analysis`, { requirementsDocumentId }).then((res) => res.data)
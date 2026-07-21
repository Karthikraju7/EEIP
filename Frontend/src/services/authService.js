import api from './api'

// POST /api/auth/register
export const register = (payload) => api.post('/auth/register', payload).then((res) => res.data)

// POST /api/auth/login
export const login = (payload) => api.post('/auth/login', payload).then((res) => res.data)

// GET /api/auth/me
export const getCurrentUser = () => api.get('/auth/me').then((res) => res.data)

// GET /api/users/profile
export const getProfile = () => api.get('/users/profile').then((res) => res.data)

// PUT /api/users/profile
export const updateProfile = (payload) => api.put('/users/profile', payload).then((res) => res.data)

// PUT /api/users/change-password
export const changePassword = (payload) =>
  api.put('/users/change-password', payload).then((res) => res.data)

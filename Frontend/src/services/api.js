  import axios from 'axios'

  // Spring Boot backend base URL. Override via .env -> VITE_API_BASE_URL
  const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

  const api = axios.create({
    baseURL: BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
  })

  // Attach JWT to every request
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('eeip_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  // Global 401 handling -> force logout
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem('eeip_token')
        localStorage.removeItem('eeip_user')
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login'
        }
      }
      return Promise.reject(error)
    }
  )

  export default api

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import * as authService from '../services/authService'
import { MOCK_USER } from '../services/mockData'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('eeip_user')
    return stored ? JSON.parse(stored) : null
  })
  const [token, setToken] = useState(() => localStorage.getItem('eeip_token'))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const persistSession = (jwt, userData) => {
    localStorage.setItem('eeip_token', jwt)
    localStorage.setItem('eeip_user', JSON.stringify(userData))
    setToken(jwt)
    setUser(userData)
  }

  const login = useCallback(async (credentials) => {
    setLoading(true)
    setError(null)
    try {
      const data = await authService.login(credentials)
      // Expected shape: { token, user: { id, name, email } }
      persistSession(data.token, data.user)
      return data
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to sign in. Check your credentials.'
      setError(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const register = useCallback(async (details) => {
    setLoading(true)
    setError(null)
    try {
      const data = await authService.register(details)
      if (data.token) {
        persistSession(data.token, data.user)
      }
      return data
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to create account.'
      setError(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Demo Mode: bypasses the real backend so the UI can be previewed before
  // Spring Boot exists. Not a real auth path — remove once the backend is live.
  const loginDemo = useCallback(() => {
    persistSession('demo-token', MOCK_USER)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('eeip_token')
    localStorage.removeItem('eeip_user')
    setToken(null)
    setUser(null)
  }, [])

  // Validate session on load if a token exists but user was never confirmed
  useEffect(() => {
    if (token && !user) {
      authService
        .getCurrentUser()
        .then((data) => {
          setUser(data)
          localStorage.setItem('eeip_user', JSON.stringify(data))
        })
        .catch(() => logout())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token),
    loading,
    error,
    login,
    register,
    loginDemo,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

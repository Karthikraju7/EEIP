import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from '../pages/Home'
import Login from '../pages/Login'
import Register from '../pages/Register'
import Dashboard from '../pages/Dashboard'
import ProjectDetails from '../pages/ProjectDetails'
import Documents from '../pages/Documents'
import AIChat from '../pages/AIChat'
import Profile from '../pages/Profile'
import NotFound from '../pages/NotFound'
import ProtectedRoute from '../components/ProtectedRoute'
import GapAnalysis from '../pages/GapAnalysis'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/projects/:projectId"
        element={
          <ProtectedRoute>
            <ProjectDetails />
          </ProtectedRoute>
        }
      >
        <Route path="documents" element={<Documents />} />
        <Route path="gap-analysis" element={<GapAnalysis />} />
        <Route path="chat" element={<AIChat />} />
      </Route>

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

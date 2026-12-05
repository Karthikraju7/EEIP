import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import LoadingSpinner from '../components/LoadingSpinner'
import * as projectService from '../services/projectService'

const tabs = [
  { to: '', label: 'Overview', end: true },
  { to: 'documents', label: 'Documents' },
  { to: 'chat', label: 'AI Chat' },
  { to: 'gap-analysis', label: 'Gap Analysis' },
]

export default function ProjectDetails() {
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  useEffect(() => {
    setLoading(true)
    projectService
      .getProject(projectId)
      .then(setProject)
      .catch(() => setError('Could not load this project.'))
      .finally(() => setLoading(false))
  }, [projectId])

  const handleDeleteProject = async () => {
    const name = project?.projectName || project?.name
    const message = `Delete "${name}"? All its documents and chat history will be permanently removed.`
    if (!window.confirm(message)) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await projectService.deleteProject(projectId)
      navigate('/dashboard')
    } catch (err) {
      setDeleteError('Could not delete this project. Please try again.')
      setDeleting(false)
    }
  }

  const isOverview = location.pathname === `/projects/${projectId}`

  return (
    <div className="min-h-screen bg-graphite-950">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 px-6 md:px-10 py-8 max-w-6xl">
          {loading ? (
            <LoadingSpinner label="Loading project" />
          ) : error ? (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
              {error}
            </p>
          ) : (
            <>
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <div className="label-eyebrow mb-1.5">Project</div>
                  <h1 className="font-display font-semibold text-2xl text-ink-100">
                    {project?.projectName || project?.name}
                  </h1>
                  <p className="text-sm text-ink-500 mt-2 max-w-xl">{project?.description}</p>
                </div>
                <button
                  onClick={handleDeleteProject}
                  disabled={deleting}
                  className="btn-ghost text-xs px-3 py-1.5 hover:text-red-400 shrink-0"
                >
                  {deleting ? 'Deleting…' : 'Delete project'}
                </button>
              </div>

              {deleteError && (
                <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-6">
                  {deleteError}
                </p>
              )}

              <div className="flex items-center gap-1 border-b border-graphite-700 mb-8">
                {tabs.map((tab) => (
                  <NavLink
                    key={tab.label}
                    to={tab.to}
                    end={tab.end}
                    className={({ isActive }) =>
                      `px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                        isActive
                          ? 'border-amber-500 text-ink-100'
                          : 'border-transparent text-ink-400 hover:text-ink-100'
                      }`
                    }
                  >
                    {tab.label}
                  </NavLink>
                ))}
              </div>

              {isOverview ? (
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="card p-5">
                    <p className="font-display font-semibold text-3xl text-ink-100">
                      {project?.documentCount ?? 0}
                    </p>
                    <p className="text-xs text-ink-500 mt-1.5 font-mono uppercase tracking-wide">
                      Documents
                    </p>
                  </div>
                  <div className="card p-5 sm:col-span-2">
                    <p className="text-xs text-ink-500 font-mono uppercase tracking-wide mb-2">
                      Recent uploads
                    </p>
                    <p className="text-sm text-ink-400">
                      {project?.documentCount ? 'Go to the Documents tab to view all files.' : 'No documents uploaded yet.'}
                    </p>
                  </div>
                </div>
              ) : (
                <Outlet context={{ project }} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
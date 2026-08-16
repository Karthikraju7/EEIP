import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import ProjectCard from '../components/ProjectCard'
import LoadingSpinner from '../components/LoadingSpinner'
import * as projectService from '../services/projectService'

export default function Dashboard() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ projectName: '', description: '' })
  const [submitting, setSubmitting] = useState(false)

  const loadProjects = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await projectService.getProjects()
      setProjects(Array.isArray(data) ? data : data.projects || [])
    } catch (err) {
      setError('Could not load projects. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await projectService.createProject(form)
      setForm({ projectName: '', description: '' })
      setShowForm(false)
      loadProjects()
    } catch (err) {
      setError('Could not create the project. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const totalDocs = projects.reduce(
    (sum, p) => sum + (p.documentCount ?? 0),
    0
  )

  const totalConversations = projects.reduce(
    (sum, p) => sum + (p.conversationCount ?? 0),
    0
  )

  const stats = [
    { label: 'Total projects', value: projects.length },
    { label: 'Uploaded documents', value: totalDocs },
    { label: 'AI conversations', value: totalConversations },
  ]

  return (
    <div className="min-h-screen bg-graphite-950">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 px-6 md:px-10 py-8 max-w-6xl">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="label-eyebrow mb-1.5">Workspace</div>
              <h1 className="font-display font-semibold text-2xl text-ink-100">Dashboard</h1>
            </div>
            <button onClick={() => setShowForm((s) => !s)} className="btn-primary">
              New project
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-10">
            {stats.map((s) => (
              <div key={s.label} className="card p-5">
                <p className="font-display font-semibold text-3xl text-ink-100">{s.value}</p>
                <p className="text-xs text-ink-500 mt-1.5 font-mono uppercase tracking-wide">{s.label}</p>
              </div>
            ))}
          </div>

          {showForm && (
            <form onSubmit={handleCreate} className="card p-6 mb-10 flex flex-col gap-4">
              <h2 className="font-display font-medium text-ink-100">Create a project</h2>
              <div>
                <label className="block text-xs font-medium text-ink-400 mb-1.5">Project name</label>
                <input
                  required
                  value={form.projectName}
                  onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                  className="input-field"
                  placeholder="Payments Service Redesign"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-400 mb-1.5">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field min-h-[80px] resize-none"
                  placeholder="What this project covers"
                />
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Creating…' : 'Create project'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-6">
              {error}
            </p>
          )}

          {loading ? (
            <LoadingSpinner label="Loading projects" />
          ) : projects.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="font-display text-ink-200 mb-2">No projects yet</p>
              <p className="text-sm text-ink-500">Create your first project to start uploading documents.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

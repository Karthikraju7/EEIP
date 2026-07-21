import React from 'react'
import { Link } from 'react-router-dom'

export default function ProjectCard({ project }) {
  const created = project.createdAt || project.created_at
  const formattedDate = created
    ? new Date(created).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—'

  return (
    <Link
      to={`/projects/${project.id}`}
      className="card group p-5 flex flex-col gap-4 hover:border-cyan-400/60 transition-colors relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-blueprint-grid bg-grid opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <div className="flex items-start justify-between relative">
        <h3 className="font-display font-semibold text-ink-100 text-lg leading-snug pr-4">
          {project.projectName || project.name}
        </h3>
        <span className="font-mono text-[10px] px-2 py-1 rounded border border-graphite-700 text-ink-500 shrink-0">
          #{String(project.id).padStart(3, '0')}
        </span>
      </div>

      <p className="text-sm text-ink-400 leading-relaxed line-clamp-2 relative">
        {project.description || 'No description provided.'}
      </p>

      <div className="flex items-center justify-between pt-3 border-t border-graphite-700 relative">
        <span className="font-mono text-xs text-cyan-300">
          {project.documentCount ?? 0} doc{(project.documentCount ?? 0) === 1 ? '' : 's'}
        </span>
        <span className="text-xs text-ink-500">{formattedDate}</span>
      </div>
    </Link>
  )
}

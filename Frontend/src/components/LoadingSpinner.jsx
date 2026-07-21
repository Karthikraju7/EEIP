import React from 'react'

export default function LoadingSpinner({ label = 'Loading', size = 'md' }) {
  const dims = size === 'sm' ? 'w-4 h-4 border-2' : 'w-8 h-8 border-2'
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-ink-400" role="status" aria-live="polite">
      <span
        className={`${dims} rounded-full border-graphite-700 border-t-cyan-400 animate-spin`}
        aria-hidden="true"
      />
      <span className="font-mono text-xs uppercase tracking-widest">{label}</span>
    </div>
  )
}

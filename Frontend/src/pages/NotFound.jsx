import React from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-screen blueprint-bg flex flex-col items-center justify-center text-center px-6">
      <span className="font-mono text-cyan-400 text-sm mb-3">404</span>
      <h1 className="font-display font-semibold text-2xl text-ink-100 mb-3">Page not found</h1>
      <p className="text-sm text-ink-500 mb-8 max-w-sm">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link to="/" className="btn-primary">
        Back to home
      </Link>
    </div>
  )
}

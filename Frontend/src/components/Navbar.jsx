import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { isDemoMode } from '../services/mockData'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U'

  return (
    <header className="h-16 border-b border-graphite-700 bg-graphite-900/80 backdrop-blur sticky top-0 z-30 flex items-center justify-between px-6">
      <Link to="/dashboard" className="flex items-center gap-2.5 group">
        <span className="w-7 h-7 rounded-md bg-amber-500 flex items-center justify-center font-mono text-[13px] font-bold text-graphite-950">
          E
        </span>
        <span className="font-display font-semibold text-ink-100 tracking-tight">EEIP</span>
        {isDemoMode() && (
          <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400 border border-amber-500/30 rounded px-1.5 py-0.5 ml-1">
            Demo
          </span>
        )}
      </Link>

      <div className="flex items-center gap-4">
        <Link to="/profile" className="flex items-center gap-2.5 group">
          <span className="text-sm text-ink-400 group-hover:text-ink-100 transition-colors hidden sm:inline">
            {user?.name || 'Account'}
          </span>
          <span className="w-8 h-8 rounded-full bg-graphite-800 border border-graphite-600 flex items-center justify-center font-mono text-[11px] text-cyan-300">
            {initials}
          </span>
        </Link>
        <button onClick={handleLogout} className="btn-ghost text-xs font-mono uppercase tracking-wider">
          Log out
        </button>
      </div>
    </header>
  )
}

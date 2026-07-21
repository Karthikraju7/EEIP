import React from 'react'
import { NavLink } from 'react-router-dom'

const items = [
  { to: '/dashboard', label: 'Dashboard', icon: '◧' },
  { to: '/profile', label: 'Profile', icon: '◌' },
]

export default function Sidebar() {
  return (
    <aside className="w-56 shrink-0 border-r border-graphite-700 bg-graphite-900 min-h-[calc(100vh-4rem)] py-6 hidden md:flex md:flex-col">
      <nav className="flex flex-col gap-1 px-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-graphite-800 text-cyan-300 border border-graphite-700'
                  : 'text-ink-400 hover:text-ink-100 hover:bg-graphite-800/60 border border-transparent'
              }`
            }
          >
            <span className="font-mono text-cyan-400/80" aria-hidden="true">
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto px-6 pt-6">
        <div className="label-eyebrow mb-2">System</div>
        <div className="flex items-center gap-2 text-xs text-ink-500">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          Phase 1 — Core platform
        </div>
      </div>
    </aside>
  )
}

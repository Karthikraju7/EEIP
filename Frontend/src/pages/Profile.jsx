import React, { useState } from 'react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'
import * as authService from '../services/authService'

export default function Profile() {
  const { user } = useAuth()
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' })
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setStatus(null)
    try {
      await authService.changePassword(passwordForm)
      setStatus({ type: 'success', message: 'Password updated.' })
      setPasswordForm({ currentPassword: '', newPassword: '' })
    } catch (err) {
      setStatus({ type: 'error', message: 'Could not update password. Check your current password.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-graphite-950">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 px-6 md:px-10 py-8 max-w-2xl">
          <div className="mb-8">
            <div className="label-eyebrow mb-1.5">Account</div>
            <h1 className="font-display font-semibold text-2xl text-ink-100">Profile</h1>
          </div>

          <div className="card p-6 mb-6 flex items-center gap-4">
            <span className="w-14 h-14 rounded-full bg-graphite-800 border border-graphite-600 flex items-center justify-center font-mono text-lg text-cyan-300">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </span>
            <div>
              <p className="font-display font-medium text-ink-100">{user?.name || '—'}</p>
              <p className="text-sm text-ink-500">{user?.email || '—'}</p>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-display font-medium text-ink-100 mb-5">Change password</h2>
            <form onSubmit={handleChangePassword} className="flex flex-col gap-4 max-w-sm">
              <div>
                <label className="block text-xs font-medium text-ink-400 mb-1.5">Current password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-400 mb-1.5">New password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="input-field"
                />
              </div>

              {status && (
                <p
                  className={`text-sm rounded-lg px-3 py-2 border ${
                    status.type === 'success'
                      ? 'text-cyan-300 bg-cyan-400/10 border-cyan-400/20'
                      : 'text-red-400 bg-red-500/10 border-red-500/20'
                  }`}
                >
                  {status.message}
                </p>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-fit mt-1">
                {submitting ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  )
}

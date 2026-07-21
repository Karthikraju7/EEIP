import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, loginDemo, loading, error } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })

  const handleDemoLogin = () => {
    loginDemo()
    navigate('/dashboard', { replace: true })
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await login(form)
      const redirectTo = location.state?.from?.pathname || '/dashboard'
      navigate(redirectTo, { replace: true })
    } catch {
      // error already captured in context
    }
  }

  return (
    <div className="min-h-screen blueprint-bg flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center gap-2.5 mb-10 w-fit">
          <span className="w-7 h-7 rounded-md bg-amber-500 flex items-center justify-center font-mono text-[13px] font-bold text-graphite-950">
            E
          </span>
          <span className="font-display font-semibold text-ink-100">EEIP</span>
        </Link>

        <div className="card p-8">
          <div className="label-eyebrow mb-2">Welcome back</div>
          <h1 className="font-display font-semibold text-2xl text-ink-100 mb-8">Log in</h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-ink-400 mb-1.5">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                className="input-field"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-ink-400 mb-1.5">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                className="input-field"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
              {loading ? 'Signing in…' : 'Log in'}
            </button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <span className="h-px flex-1 bg-graphite-700" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">
              No backend yet?
            </span>
            <span className="h-px flex-1 bg-graphite-700" />
          </div>

          <button type="button" onClick={handleDemoLogin} className="btn-secondary w-full">
            View demo UI (no backend needed)
          </button>
        </div>

        <p className="text-center text-sm text-ink-500 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-cyan-300 hover:text-cyan-200">
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}

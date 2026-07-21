import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register, loading, error } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const data = await register(form)
      // If backend returns a token immediately, go to dashboard; otherwise send to login.
      navigate(data?.token ? '/dashboard' : '/login', { replace: true })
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
          <div className="label-eyebrow mb-2">Get started</div>
          <h1 className="font-display font-semibold text-2xl text-ink-100 mb-8">Create an account</h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-ink-400 mb-1.5">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                className="input-field"
                placeholder="Ada Lovelace"
              />
            </div>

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
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                className="input-field"
                placeholder="At least 8 characters"
              />
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full">
              {loading ? 'Creating account…' : 'Register'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-ink-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-cyan-300 hover:text-cyan-200">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}

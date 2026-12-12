import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'

function getErrorMessage(error, fallback) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(', ') || fallback
  }
  return error.response?.data?.message || fallback
}

function getToken(data) {
  return data?.access_token ?? data?.token
}

export default function Login({ onAuthenticated, adminOnly = false }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const { data } = await api.post('/auth/login', { email, password })
      const token = getToken(data)
      if (!token) throw new Error('The server did not return an access token.')

      localStorage.setItem('access_token', token)
      const user = data.user ?? (data.id ? data : (await api.get('/auth/me')).data)
      if (adminOnly && user.role !== 'admin') {
        localStorage.removeItem('access_token')
        localStorage.removeItem('role')
        localStorage.removeItem('user')
        setError('This account does not have administrator access.')
        return
      }

      localStorage.setItem('user', JSON.stringify(user))
      if (user.role) {
        localStorage.setItem('role', user.role)
        onAuthenticated?.(user.role)
      }
      navigate('/')
    } catch (requestError) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('role')
      localStorage.removeItem('user')
      setError(getErrorMessage(requestError, 'Unable to sign in. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
          Event Booking
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          {adminOnly ? 'Admin sign in' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {adminOnly
            ? 'Sign in with an administrator account to manage events.'
            : 'Sign in to discover events and manage your bookings.'}
        </p>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength={100}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              placeholder="you@example.com"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              maxLength={64}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <p className="-mt-2 text-right text-sm">
            <Link
              to="/forgot-password"
              className="font-semibold text-indigo-700 hover:text-indigo-900"
            >
              Forgot Password?
            </Link>
          </p>
          {error && (
            <p className="text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {adminOnly ? (
          <p className="mt-6 text-center text-sm text-slate-600">
            Not an administrator?{' '}
            <Link
              to="/login"
              className="font-semibold text-indigo-700 hover:text-indigo-900"
            >
              User sign in
            </Link>
          </p>
        ) : (
          <>
            <p className="mt-6 text-center text-sm text-slate-600">
              Don’t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-700 hover:text-indigo-900"
              >
                Create one
              </Link>
            </p>
            <p className="mt-3 text-center text-sm">
              <Link
                to="/"
                className="font-semibold text-indigo-700 hover:text-indigo-900"
              >
                Browse events without an account
              </Link>
            </p>
            <p className="mt-3 text-center text-sm text-slate-600">
              Administrator?{' '}
              <Link
                to="/admin-login"
                className="font-semibold text-indigo-700 hover:text-indigo-900"
              >
                Admin sign in
              </Link>
            </p>
          </>
        )}
      </section>
    </main>
  )
}

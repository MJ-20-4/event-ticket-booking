import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import ThemeToggle from '../components/ThemeToggle'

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

export default function Login({
  onAuthenticated,
  adminOnly = false,
  theme,
  onThemeToggle,
}) {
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
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-ink">
      <section className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 shadow-lg shadow-black/10 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-action-link">
            Event Booking
          </p>
          <ThemeToggle theme={theme} onToggle={onThemeToggle} />
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">
          {adminOnly ? 'Admin sign in' : 'Welcome back'}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {adminOnly
            ? 'Sign in with an administrator account to manage events.'
            : 'Sign in to discover events and manage your bookings.'}
        </p>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-ink-secondary">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength={100}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3.5 py-3 text-ink outline-none transition placeholder:text-ink-muted focus:border-focus focus:ring-4 focus:ring-focus/20"
              placeholder="you@example.com"
            />
          </label>
          <label className="block text-sm font-medium text-ink-secondary">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              maxLength={64}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3.5 py-3 text-ink outline-none transition focus:border-focus focus:ring-4 focus:ring-focus/20"
            />
          </label>
          <p className="-mt-2 text-right text-sm">
            <Link
              to="/forgot-password"
              className="font-semibold text-action-link hover:text-action-link"
            >
              Forgot Password?
            </Link>
          </p>
          {error && (
            <p className="text-sm text-status-danger" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-action px-4 py-3 font-semibold text-on-action shadow-sm transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-disabled"
          >
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {adminOnly ? (
          <p className="mt-6 text-center text-sm text-ink-muted">
            Not an administrator?{' '}
            <Link
              to="/login"
              className="font-semibold text-action-link hover:underline"
            >
              User sign in
            </Link>
          </p>
        ) : (
          <>
            <p className="mt-6 text-center text-sm text-ink-muted">
              Don’t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-action-link hover:underline"
              >
                Create one
              </Link>
            </p>
            <p className="mt-3 text-center text-sm">
              <Link
                to="/"
                className="font-semibold text-action-link hover:underline"
              >
                Browse events without an account
              </Link>
            </p>
            <p className="mt-3 text-center text-sm text-ink-muted">
              Administrator?{' '}
              <Link
                to="/admin-login"
                className="font-semibold text-action-link hover:underline"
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

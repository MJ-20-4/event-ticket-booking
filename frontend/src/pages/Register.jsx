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

export default function Register({ onAuthenticated, theme, onThemeToggle }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    localStorage.removeItem('access_token')

    try {
      const { data: registrationData } = await api.post('/auth/register', {
        email,
        password,
      })
      let token = getToken(registrationData)
      let user =
        registrationData.user ?? (registrationData.id ? registrationData : null)

      if (!token) {
        const { data: loginData } = await api.post('/auth/login', {
          email,
          password,
        })
        token = getToken(loginData)
        user ??= loginData.user ?? (loginData.id ? loginData : null)
      }
      if (!token) throw new Error('The server did not return an access token.')

      localStorage.setItem('access_token', token)
      user ??= (await api.get('/auth/me')).data
      localStorage.setItem('user', JSON.stringify(user))
      if (user.role) {
        localStorage.setItem('role', user.role)
        onAuthenticated?.(user.role)
      }
      navigate('/')
    } catch (requestError) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      setError(
        getErrorMessage(requestError, 'Unable to create your account. Please try again.'),
      )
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
          Create your account
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Join to find events and keep all your bookings in one place.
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
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={64}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3.5 py-3 text-ink outline-none transition focus:border-focus focus:ring-4 focus:ring-focus/20"
            />
            <span className="mt-1 block text-xs font-normal text-ink-muted">
              Use at least 8 characters.
            </span>
          </label>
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
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-action-link hover:underline"
          >
            Sign in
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
      </section>
    </main>
  )
}

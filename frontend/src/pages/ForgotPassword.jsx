import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import ThemeToggle from '../components/ThemeToggle'

function getErrorMessage(error) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(', ')
  }
  return error.response?.data?.message || 'Unable to send reset instructions. Please try again.'
}

export default function ForgotPassword({ theme, onThemeToggle }) {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    setIsSubmitting(true)

    try {
      await api.post('/auth/forgot-password', { email })
      setMessage('If an account exists, a reset link was sent.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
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
          Forgot your password?
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Enter your email address and we’ll send reset instructions if an
          account exists.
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
          {error && (
            <p className="text-sm text-status-danger" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-status-success" role="status">
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-action px-4 py-3 font-semibold text-on-action shadow-sm transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-disabled"
          >
            {isSubmitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          Remembered your password?{' '}
          <Link
            to="/login"
            className="font-semibold text-action-link hover:underline"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  )
}

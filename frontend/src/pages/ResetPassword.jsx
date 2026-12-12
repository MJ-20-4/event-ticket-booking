import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api'
import ThemeToggle from '../components/ThemeToggle'

function getErrorMessage(error) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(', ')
  }
  return error.response?.data?.message || 'Unable to reset your password. Please try again.'
}

export default function ResetPassword({ theme, onThemeToggle }) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') ?? ''
  const [newPassword, setNewPassword] = useState('')
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!success) return undefined

    const timeout = window.setTimeout(
      () => navigate('/login', { replace: true }),
      1500,
    )
    return () => window.clearTimeout(timeout)
  }, [navigate, success])

  async function handleSubmit(event) {
    event.preventDefault()
    setSuccess('')
    setError('')
    setIsSubmitting(true)

    try {
      await api.post('/auth/reset-password', {
        token,
        new_password: newPassword,
      })
      setSuccess('Your password has been reset. Redirecting to sign in…')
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
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Choose a new password with at least 8 characters.
        </p>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-ink-secondary">
            New password
            <input
              type="password"
              name="new-password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={64}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-strong bg-surface px-3.5 py-3 text-ink outline-none transition focus:border-focus focus:ring-4 focus:ring-focus/20"
            />
          </label>
          {!token && (
            <p className="text-sm text-status-danger" role="alert">
              This reset link is invalid or missing its token.
            </p>
          )}
          {error && (
            <p className="text-sm text-status-danger" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-status-success" role="status">
              {success}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting || !token}
            className="w-full rounded-lg bg-action px-4 py-3 font-semibold text-on-action shadow-sm transition hover:bg-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink-disabled"
          >
            {isSubmitting ? 'Resetting…' : 'Reset password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          <Link
            to="/login"
            className="font-semibold text-action-link hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      </section>
    </main>
  )
}

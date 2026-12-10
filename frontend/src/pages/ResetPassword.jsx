import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api'

function getErrorMessage(error) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).filter(Boolean).join(', ')
  }
  return error.response?.data?.message || 'Unable to reset your password. Please try again.'
}

export default function ResetPassword() {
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
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
          Event Booking
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Choose a new password with at least 8 characters.
        </p>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-slate-700">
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
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          {!token && (
            <p className="text-sm text-red-700" role="alert">
              This reset link is invalid or missing its token.
            </p>
          )}
          {error && (
            <p className="text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-emerald-700" role="status">
              {success}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting || !token}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Resetting…' : 'Reset password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          <Link
            to="/login"
            className="font-semibold text-indigo-700 hover:text-indigo-900"
          >
            Back to sign in
          </Link>
        </p>
      </section>
    </main>
  )
}

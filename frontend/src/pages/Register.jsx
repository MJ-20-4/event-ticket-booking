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

export default function Register({ onAuthenticated }) {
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
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
          Event Booking
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Join to find events and keep all your bookings in one place.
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
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={64}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">
              Use at least 8 characters.
            </span>
          </label>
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
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-700 hover:text-indigo-900"
          >
            Sign in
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
      </section>
    </main>
  )
}

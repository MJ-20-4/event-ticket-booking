import { useState } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import api from './api'

function Navigation({ role, onLogout }) {
  const navigate = useNavigate()

  function handleLogout() {
    onLogout()
    navigate('/login')
  }

  const linkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-slate-100 text-slate-950'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
    }`

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link to="/" className="text-lg font-bold tracking-tight text-slate-950">
          Event Booking
        </Link>
        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/bookings" className={linkClass}>
            My Bookings
          </NavLink>
          {role === 'admin' && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
          >
            Logout
          </button>
        </div>
      </nav>
    </header>
  )
}

function Layout({ role, onLogout }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navigation role={role} onLogout={onLogout} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <Outlet />
      </main>
    </div>
  )
}

function AuthPage({ mode, onAuthenticated }) {
  const navigate = useNavigate()
  const location = useLocation()
  const isLogin = mode === 'login'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      if (!isLogin) {
        await api.post('/auth/register', { email, password })
        navigate('/login', {
          replace: true,
          state: { message: 'Account created. Please sign in.' },
        })
        return
      }

      const { data } = await api.post('/auth/login', { email, password })
      localStorage.setItem('access_token', data.access_token)
      const { data: user } = await api.get('/auth/me')
      localStorage.setItem('role', user.role)
      onAuthenticated(user.role)
      navigate('/')
    } catch (requestError) {
      const detail = requestError.response?.data?.detail
      setError(
        typeof detail === 'string'
          ? detail
          : `Unable to ${isLogin ? 'sign in' : 'create your account'}. Please try again.`,
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-950">
        {isLogin ? 'Sign in' : 'Create an account'}
      </h1>
      {isLogin && location.state?.message && (
        <p className="mt-3 text-sm text-emerald-700" role="status">
          {location.state.message}
        </p>
      )}
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Password
          <input
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        {error && (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-indigo-600 px-4 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? 'Please wait…'
            : isLogin
              ? 'Sign in'
              : 'Create account'}
        </button>
      </form>
      <p className="mt-5 text-sm text-slate-600">
        {isLogin ? 'New here?' : 'Already have an account?'}{' '}
        <Link
          to={isLogin ? '/register' : '/login'}
          className="font-semibold text-indigo-700 hover:text-indigo-900"
        >
          {isLogin ? 'Create an account' : 'Sign in'}
        </Link>
      </p>
    </section>
  )
}

function HomePage() {
  return (
    <section>
      <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
        Event Booking
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
        Find your next event
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        Browse upcoming events and manage your bookings from one place.
      </p>
    </section>
  )
}

function BookingsPage() {
  return (
    <section>
      <h1 className="text-2xl font-bold tracking-tight text-slate-950">
        My Bookings
      </h1>
      <p className="mt-2 text-slate-600">
        Your event bookings will appear here.
      </p>
    </section>
  )
}

function AdminPage() {
  return (
    <section>
      <h1 className="text-2xl font-bold tracking-tight text-slate-950">
        Admin
      </h1>
      <p className="mt-2 text-slate-600">
        Manage events and available seats here.
      </p>
    </section>
  )
}

function App() {
  const [role, setRole] = useState(() => localStorage.getItem('role'))

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('role')
    setRole(null)
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout role={role} onLogout={handleLogout} />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route
            path="/login"
            element={<AuthPage mode="login" onAuthenticated={setRole} />}
          />
          <Route
            path="/register"
            element={<AuthPage mode="register" onAuthenticated={setRole} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App

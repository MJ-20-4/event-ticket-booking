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
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Events from './pages/Events'
import MyBookings from './pages/MyBookings'
import Admin from './pages/Admin'

function Navigation({ role, onLogout }) {
  const navigate = useNavigate()
  const isAuthenticated = Boolean(role && localStorage.getItem('access_token'))

  function handleLogout() {
    onLogout()
    navigate('/')
  }

  const linkClass = ({ isActive }) =>
    `rounded-full px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-slate-100 text-slate-950'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 text-slate-950">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-950 text-amber-300 shadow-sm">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M4 7.5h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" />
              <path d="M12 7.5v2m0 2v2m0 2v2" />
            </svg>
          </span>
          <span>
            <span className="block text-base font-extrabold tracking-tight">
              Event Booking
            </span>
            <span className="hidden text-[11px] font-medium tracking-wide text-slate-500 sm:block">
              Make room for good times
            </span>
          </span>
        </Link>

        {isAuthenticated ? (
          <div className="flex flex-wrap items-center gap-1">
            <NavLink to="/" end className={linkClass}>
              Home
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My bookings
            </NavLink>
            {role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                Admin
              </NavLink>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="ml-1 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Log out
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1">
            <a href="#events" className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950 sm:inline-flex">
              Events
            </a>
            <a href="#about" className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950 sm:inline-flex">
              About
            </a>
            <Link
              to="/login"
              className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-900 focus:outline-none focus:ring-4 focus:ring-indigo-200"
            >
              Create account
            </Link>
          </div>
        )}
      </nav>
    </header>
  )
}

function Layout({ role, onLogout }) {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navigation role={role} onLogout={onLogout} />
      <main
        className={
          isHome ? '' : 'mx-auto max-w-6xl px-4 py-8 sm:py-12'
        }
      >
        <Outlet />
      </main>
    </div>
  )
}

function App() {
  const [role, setRole] = useState(() => localStorage.getItem('role'))
  const isAuthenticated = Boolean(role && localStorage.getItem('access_token'))

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('role')
    localStorage.removeItem('user')
    setRole(null)
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout role={role} onLogout={handleLogout} />}>
          <Route
            path="/"
            element={<Events isAuthenticated={isAuthenticated} />}
          />
          <Route
            path="/bookings"
            element={
              isAuthenticated ? <MyBookings /> : <Navigate to="/login" replace />
            }
          />
          <Route
            path="/admin"
            element={
              isAuthenticated && role === 'admin' ? (
                <Admin />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        <Route path="/login" element={<Login onAuthenticated={setRole} />} />
        <Route
          path="/register"
          element={<Register onAuthenticated={setRole} />}
        />
        <Route
          path="/admin-login"
          element={<Login onAuthenticated={setRole} adminOnly />}
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

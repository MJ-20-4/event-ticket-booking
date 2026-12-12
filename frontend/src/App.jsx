import { useLayoutEffect, useState } from 'react'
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
import ThemeToggle from './components/ThemeToggle'

function Navigation({ role, onLogout, theme, onThemeToggle }) {
  const navigate = useNavigate()
  const isAuthenticated = Boolean(role && localStorage.getItem('access_token'))

  function handleLogout() {
    onLogout()
    navigate('/')
  }

  const linkClass = ({ isActive }) =>
    `rounded-full px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-raised text-ink'
        : 'text-ink-muted hover:bg-raised hover:text-ink'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-surface/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 text-ink">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-header-action text-on-header-action shadow-sm">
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
            <span className="hidden text-[11px] font-medium tracking-wide text-ink-muted sm:block">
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
              className="ml-1 rounded-full border border-subtle px-4 py-2 text-sm font-semibold text-ink-secondary transition hover:border-strong hover:bg-raised"
            >
              Log out
            </button>
            <ThemeToggle theme={theme} onToggle={onThemeToggle} />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1">
            <a href="#events" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-muted transition hover:bg-raised hover:text-ink sm:inline-flex">
              Events
            </a>
            <a href="#about" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-muted transition hover:bg-raised hover:text-ink sm:inline-flex">
              About
            </a>
            <Link
              to="/login"
              className="rounded-full px-3 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-raised"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-header-action px-4 py-2.5 text-sm font-semibold text-on-header-action shadow-sm transition hover:bg-header-action-hover focus:outline-none focus:ring-4 focus:ring-focus/25"
            >
              Create account
            </Link>
            <ThemeToggle theme={theme} onToggle={onThemeToggle} />
          </div>
        )}
      </nav>
    </header>
  )
}

function Layout({ role, onLogout, theme, onThemeToggle }) {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navigation
        role={role}
        onLogout={onLogout}
        theme={theme}
        onThemeToggle={onThemeToggle}
      />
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
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('event-booking-theme')
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  })
  const isAuthenticated = Boolean(role && localStorage.getItem('access_token'))

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('event-booking-theme', theme)
  }, [theme])

  function handleLogout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('role')
    localStorage.removeItem('user')
    setRole(null)
  }

  function handleThemeToggle() {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <Layout
              role={role}
              onLogout={handleLogout}
              theme={theme}
              onThemeToggle={handleThemeToggle}
            />
          }
        >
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
        <Route
          path="/login"
          element={
            <Login
              onAuthenticated={setRole}
              theme={theme}
              onThemeToggle={handleThemeToggle}
            />
          }
        />
        <Route
          path="/register"
          element={
            <Register
              onAuthenticated={setRole}
              theme={theme}
              onThemeToggle={handleThemeToggle}
            />
          }
        />
        <Route
          path="/admin-login"
          element={
            <Login
              onAuthenticated={setRole}
              adminOnly
              theme={theme}
              onThemeToggle={handleThemeToggle}
            />
          }
        />
        <Route
          path="/forgot-password"
          element={
            <ForgotPassword theme={theme} onThemeToggle={handleThemeToggle} />
          }
        />
        <Route
          path="/reset-password"
          element={
            <ResetPassword theme={theme} onThemeToggle={handleThemeToggle} />
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App

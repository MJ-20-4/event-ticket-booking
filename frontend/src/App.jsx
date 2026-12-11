import { useState } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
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

function App() {
  const [role, setRole] = useState(() => localStorage.getItem('role'))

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
            element={
              role && localStorage.getItem('access_token') ? (
                <Events />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route path="/bookings" element={<MyBookings />} />
          <Route
            path="/admin"
            element={
              role === 'admin' ? <Admin /> : <Navigate to="/" replace />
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

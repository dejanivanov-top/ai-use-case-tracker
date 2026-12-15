import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'

// Wrap pages that need a login. Logged-out visitors are sent to /login.
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <p className="p-8 text-slate-500">Loading…</p>
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

// Manager-only pages. Employees are sent back to their own list.
// (This only hides the page: the database rules are what really protect the data.)
export function RequireManager() {
  const { profile, profileError, isManager } = useAuth()
  if (profileError) return <p className="p-8 text-red-600">Could not load your profile: {profileError}. Please refresh the page.</p>
  if (!profile) return <p className="p-8 text-slate-500">Loading…</p>
  if (!isManager) return <Navigate to="/" replace />
  return <Outlet />
}

// Pages like /login and /signup: if you are already logged in, go to the app.
export function RedirectIfLoggedIn() {
  const { session, loading } = useAuth()
  if (loading) return <p className="p-8 text-slate-500">Loading…</p>
  if (session) return <Navigate to="/" replace />
  return <Outlet />
}

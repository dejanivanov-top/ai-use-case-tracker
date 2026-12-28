import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import Loading from '../components/Loading'
import { useAuth } from './AuthProvider'

// Wrap pages that need a login. Logged-out visitors are sent to /login.
export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

// Manager-only pages. Employees are sent back to their own list.
// (This only hides the page: the database rules are what really protect the data.)
export function RequireManager() {
  const { profile, profileError, isManager } = useAuth()
  if (profileError) {
    return <div className="wrap py-6"><ErrorMessage>Could not load your profile: {profileError}. Please refresh the page.</ErrorMessage></div>
  }
  if (!profile) return <Loading />
  if (!isManager) return <Navigate to="/" replace />
  return <Outlet />
}

// Pages like /login and /signup: if you are already logged in, go to the app.
// While someone is logging in, the page calls holdRedirect(true), so the card can
// be stamped first. The page then opens the app itself.
export function RedirectIfLoggedIn() {
  const { session, loading } = useAuth()
  const [held, holdRedirect] = useState(false)
  if (loading) return <Loading />
  if (session && !held) return <Navigate to="/" replace />
  return <Outlet context={{ holdRedirect }} />
}

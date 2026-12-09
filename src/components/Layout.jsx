import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'

const GITHUB_URL = 'https://github.com/dejanivanov-top/ai-use-case-tracker'

const navClass = ({ isActive }) =>
  isActive ? 'font-medium text-indigo-700' : 'text-gray-600 hover:text-gray-900'

export default function Layout() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-semibold">
              AI Use-Case Tracker
            </Link>
            {user && (
              <nav className="flex gap-4 text-sm">
                <NavLink to="/" end className={navClass}>My use cases</NavLink>
                {isManager && <NavLink to="/review" className={navClass}>Review</NavLink>}
                {isManager && <NavLink to="/dashboard" className={navClass}>Dashboard</NavLink>}
              </nav>
            )}
          </div>
          {user && (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-gray-600">
                {profile?.full_name ?? user.email}
                {profile?.role === 'manager' && (
                  <span className="ml-2 rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">
                    Manager
                  </span>
                )}
              </span>
              <button
                onClick={handleLogout}
                className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-100"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 text-sm text-gray-500">
          <a href={GITHUB_URL} className="underline hover:text-gray-800" target="_blank" rel="noreferrer">
            Source code on GitHub
          </a>
        </div>
      </footer>
    </div>
  )
}

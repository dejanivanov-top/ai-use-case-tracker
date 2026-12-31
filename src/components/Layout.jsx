import { useLayoutEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import HoleBackground from './HoleBackground'
import ThemePicker from './ThemePicker'

const GITHUB_URL = 'https://github.com/dejanivanov-top/ai-use-case-tracker'

// The frame around every page: header, hole background, footer with the theme picker.
export default function Layout() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // A new page starts at the top. Back and Forward (POP) keep the browser's own position.
  const navigationType = useNavigationType()
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigationType])

  // Log in and Sign up keep the plain header while the card is being stamped.
  const showNav = user && !['/login', '/signup'].includes(pathname)

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    // Review fills the screen on a computer, so its list can scroll by itself.
    <div className={pathname === '/review' ? 'app app-fit' : 'app'}>
      <header>
        <div className="wrap flex flex-wrap items-center gap-x-2 gap-y-2 py-[clamp(10px,1.8vh,22px)]">
          <Link to="/" className="mr-auto text-xl font-bold">AI Use-Case Tracker</Link>
          {showNav && (
            <>
              <nav className="order-last flex w-full justify-between sm:order-none sm:w-auto sm:gap-1">
                <NavLink to="/" end className="nav-link">My use cases</NavLink>
                {isManager && <NavLink to="/review" className="nav-link">Review</NavLink>}
                {isManager && <NavLink to="/dashboard" className="nav-link">Dashboard</NavLink>}
              </nav>
              <span className="ml-3 hidden max-w-48 truncate min-[420px]:block">{profile?.full_name ?? user.email}</span>
              <button type="button" onClick={handleLogout} className="link">Log out</button>
            </>
          )}
        </div>
      </header>

      <main className="relative flex flex-1 flex-col">
        <HoleBackground />
        <Outlet />
      </main>

      <footer className="on-deep relative bg-deep text-base text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
          <ThemePicker />
          <a href={GITHUB_URL} className="link" target="_blank" rel="noreferrer">Source code on GitHub</a>
        </div>
      </footer>
    </div>
  )
}

import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import Logo from './Logo'

const GITHUB_URL = 'https://github.com/dejanivanov-top/ai-use-case-tracker'

// Two looks share this frame:
// - Employee area (login, sign-up, My use cases, the form): light and friendly.
// - Manager area (Review, Dashboard): a dark, denser "manager console".
const MANAGER_PATHS = ['/review', '/dashboard']

function initials(name) {
  return (name ?? '?')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

export default function Layout() {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const managerArea = MANAGER_PATHS.some((p) => pathname.startsWith(p))

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  const name = profile?.full_name ?? user?.email

  const t = managerArea
    ? {
        page: 'bg-slate-200/70',
        header: 'bg-slate-950 border-b border-slate-800',
        brand: 'text-white',
        logo: 'text-slate-800',
        sub: 'text-amber-400',
        subText: 'Manager console',
        navIdle: 'text-slate-400 hover:text-white',
        navActive: 'text-white after:bg-amber-400',
        userName: 'text-white',
        userMeta: 'text-slate-400',
        avatar: 'bg-slate-800 text-amber-300 ring-slate-700',
        logout: 'border-slate-700 text-slate-300 hover:bg-slate-900 hover:text-white',
        mobileBorder: 'border-slate-800',
        main: 'max-w-7xl',
      }
    : {
        page: 'bg-slate-50',
        header: 'bg-white/90 backdrop-blur border-b border-slate-200',
        brand: 'text-slate-900',
        logo: 'text-brand-800',
        sub: 'text-brand-600',
        subText: 'Impact reporting',
        navIdle: 'text-slate-500 hover:text-slate-900',
        navActive: 'text-brand-800 after:bg-brand-600',
        userName: 'text-slate-900',
        userMeta: 'text-slate-500',
        avatar: 'bg-brand-100 text-brand-800 ring-brand-200',
        logout: 'border-slate-300 text-slate-700 hover:bg-slate-100',
        mobileBorder: 'border-slate-200',
        main: 'max-w-6xl',
      }

  const navClass = ({ isActive }) =>
    `relative flex h-14 items-center px-1 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 ${
      isActive ? t.navActive : `${t.navIdle} after:bg-transparent`
    }`

  const links = (
    <>
      <NavLink to="/" end className={navClass}>My use cases</NavLink>
      {isManager && <NavLink to="/review" className={navClass}>Review</NavLink>}
      {isManager && <NavLink to="/dashboard" className={navClass}>Dashboard</NavLink>}
    </>
  )

  return (
    <div className={`flex min-h-screen flex-col ${t.page}`}>
      <header className={`sticky top-0 z-10 ${t.header}`}>
        {managerArea && <div className="h-0.5 bg-amber-400" />}
        <div className={`mx-auto flex h-14 items-center justify-between gap-6 px-6 ${t.main}`}>
          <div className="flex items-center gap-8">
            <Link to="/" className={`flex items-center gap-2.5 ${t.brand}`}>
              <Logo className={`h-8 w-8 ${t.logo}`} />
              <span className="leading-tight">
                <span className="block text-sm font-semibold tracking-tight">AI Use-Case Tracker</span>
                <span className={`block text-[11px] font-semibold uppercase tracking-wider ${t.sub}`}>{t.subText}</span>
              </span>
            </Link>
            {user && <nav className="hidden gap-6 sm:flex">{links}</nav>}
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-3 md:flex">
                <div className="text-right leading-tight">
                  <div className={`text-sm font-medium ${t.userName}`}>{name}</div>
                  <div className={`text-xs ${t.userMeta}`}>
                    {profile?.role === 'manager' ? 'Manager' : 'Employee'}
                    {profile?.departments?.name ? ` · ${profile.departments.name}` : ''}
                  </div>
                </div>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ring-1 ${t.avatar}`}>
                  {initials(name)}
                </span>
              </div>
              <button onClick={handleLogout}
                className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${t.logout}`}>
                Log out
              </button>
            </div>
          )}
        </div>
        {user && <nav className={`flex gap-6 border-t px-6 sm:hidden ${t.mobileBorder}`}>{links}</nav>}
      </header>

      <main className={`mx-auto w-full flex-1 px-6 py-8 ${t.main}`}>
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className={`mx-auto flex flex-wrap items-center justify-between gap-2 px-6 py-4 text-xs text-slate-500 ${t.main}`}>
          <span>AI Use-Case Tracker · Internal tool</span>
          <a href={GITHUB_URL} className="font-medium hover:text-slate-800" target="_blank" rel="noreferrer">
            Source code on GitHub
          </a>
        </div>
      </footer>
    </div>
  )
}

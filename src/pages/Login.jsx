import { useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import PunchClock from '../components/PunchClock'
import { supabase } from '../lib/supabase'

// The demo manager account for the grader. Shown on purpose, so it must never be
// a real person's account. Set in Netlify and .env.local; hidden when not set.
const DEMO_EMAIL = import.meta.env.VITE_DEMO_MANAGER_EMAIL
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_MANAGER_PASSWORD

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [clockedIn, setClockedIn] = useState(false)
  const { holdRedirect } = useOutletContext()
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    holdRedirect(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      holdRedirect(false)
      setBusy(false)
      setError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message)
      return
    }
    setClockedIn(true)
  }

  return (
    <PunchClock headline="Clock in, and see what AI saved you" clockedIn={clockedIn}
      onDone={() => navigate(location.state?.from ?? '/', { replace: true })}>
      <form onSubmit={handleSubmit} className="grid gap-3.5">
        <h2>Log in</h2>
        <div className="pair space-y-3.5 min-[480px]:space-y-0">
          <label className="label">
            Email
            <input type="email" required autoComplete="email" className="input"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="label">
            Password
            <input type="password" required autoComplete="current-password" className="input"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        <button type="submit" disabled={busy} className="btn">{busy ? 'Logging in…' : 'Log in'}</button>
        {DEMO_EMAIL && DEMO_PASSWORD && (
          <div className="note flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-base">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 [overflow-wrap:anywhere]">
              <dt className="col-span-2 font-semibold">Demo manager account</dt>
              <dt>Email</dt><dd className="select-all">{DEMO_EMAIL}</dd>
              <dt>Password</dt><dd className="select-all">{DEMO_PASSWORD}</dd>
            </dl>
            <button type="button" className="link" disabled={busy}
              onClick={() => { setEmail(DEMO_EMAIL); setPassword(DEMO_PASSWORD) }}>
              Fill it in
            </button>
          </div>
        )}
        <p>No account yet? <Link to="/signup" className="link">Sign up</Link></p>
      </form>
    </PunchClock>
  )
}

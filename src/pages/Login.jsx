import { useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import PunchClock from '../components/PunchClock'
import { supabase } from '../lib/supabase'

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
        <ErrorMessage>{error}</ErrorMessage>
        <button type="submit" disabled={busy} className="btn">{busy ? 'Logging in…' : 'Log in'}</button>
        <p>No account yet? <Link to="/signup" className="link">Sign up</Link></p>
      </form>
    </PunchClock>
  )
}

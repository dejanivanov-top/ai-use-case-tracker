import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import PunchClock from '../components/PunchClock'
import { supabase } from '../lib/supabase'

export default function SignUp() {
  const [fullName, setFullName] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [clockedIn, setClockedIn] = useState(false)
  const { holdRedirect } = useOutletContext()
  const navigate = useNavigate()

  // The department list comes from the database.
  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError('Could not load departments: ' + error.message)
        else setDepartments(data)
      })
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    holdRedirect(true)
    // full_name and department_id are saved to the profile by a database trigger.
    // The role is never sent: every new user is an employee.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim(), department_id: departmentId } },
    })
    if (error || !data.session) {
      holdRedirect(false)
      setBusy(false)
      setError(error ? error.message : 'Account created, but you are not logged in yet. Try logging in.')
      return
    }
    setClockedIn(true)
  }

  return (
    <PunchClock headline="Get your own time card" clockedIn={clockedIn} onDone={() => navigate('/', { replace: true })}>
      <form onSubmit={handleSubmit} className="grid gap-3.5">
        <h2>Sign up</h2>
        <div className="pair space-y-3.5 min-[480px]:space-y-0">
          <label className="label">
            Full name
            <input type="text" required autoComplete="name" className="input"
              value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <label className="label">
            Department
            <select required className="input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="" disabled>Choose one</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label className="label">
            Email
            <input type="email" required autoComplete="email" className="input"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="label">
            Password <span className="hint whitespace-nowrap">(6 or more characters)</span>
            <input type="password" required minLength={6} autoComplete="new-password" className="input"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        <button type="submit" disabled={busy} className="btn">{busy ? 'Creating account…' : 'Sign up'}</button>
        <p>Already have an account? <Link to="/login" className="link">Log in</Link></p>
      </form>
    </PunchClock>
  )
}

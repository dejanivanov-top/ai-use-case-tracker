import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AuthCard, { ErrorMessage, buttonClass, inputClass } from '../components/AuthCard'

export default function SignUp() {
  const [fullName, setFullName] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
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
    // full_name and department_id are saved to the profile by a database trigger.
    // The role is never sent: every new user is an employee.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim(), department_id: departmentId } },
    })
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    if (!data.session) {
      setError('Account created, but you are not logged in yet. Try logging in.')
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <AuthCard title="Create an account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm font-medium">
          Full name
          <input type="text" required autoComplete="name" className={inputClass}
            value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          Department
          <select required className={inputClass} value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="" disabled>Choose your department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Email
          <input type="email" required autoComplete="email" className={inputClass}
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          Password <span className="font-normal text-gray-500">(at least 6 characters)</span>
          <input type="password" required minLength={6} autoComplete="new-password" className={inputClass}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <ErrorMessage>{error}</ErrorMessage>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
      <p className="mt-4 text-sm text-gray-600">
        Already have an account? <Link to="/login" className="text-indigo-600 underline">Log in</Link>
      </p>
    </AuthCard>
  )
}

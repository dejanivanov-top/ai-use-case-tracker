import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { ErrorMessage, buttonClass, inputClass } from '../components/AuthCard'
import StatusBadge from '../components/StatusBadge'
import { AI_TOOLS } from '../lib/constants'
import { supabase } from '../lib/supabase'

// Used for both "New use case" (/use-cases/new) and "Edit" (/use-cases/:id/edit).
export default function UseCaseForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [departments, setDepartments] = useState([])
  const [form, setForm] = useState({
    title: '',
    problem: '',
    ai_tool: 'ChatGPT',
    department_id: '',
    hours_saved_per_week: '',
  })
  const [review, setReview] = useState(null) // status + manager comment, read-only
  const [loading, setLoading] = useState(isEdit)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.from('departments').select('id, name').order('name')
      .then(({ data }) => setDepartments(data ?? []))
  }, [])

  // New use case: default the department to the user's own.
  useEffect(() => {
    if (!isEdit && profile?.department_id) {
      setForm((f) => (f.department_id ? f : { ...f, department_id: profile.department_id }))
    }
  }, [isEdit, profile?.department_id])

  // Edit: load the existing use case (only your own).
  useEffect(() => {
    if (!isEdit) return
    supabase
      .from('use_cases')
      .select('title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        setLoading(false)
        if (error) return setError(error.message)
        if (!data) return setError('This use case does not exist or is not yours.')
        const { status, manager_comment, ...fields } = data
        setForm({ ...fields, hours_saved_per_week: String(fields.hours_saved_per_week) })
        setReview({ status, manager_comment })
      })
  }, [isEdit, id, user.id])

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const hours = Number(form.hours_saved_per_week)
    if (!Number.isFinite(hours) || hours < 0) {
      setError('Hours saved per week must be 0 or more.')
      return
    }
    // Status and manager_comment are never sent: the database decides those.
    const fields = {
      title: form.title.trim(),
      problem: form.problem.trim(),
      ai_tool: form.ai_tool,
      department_id: form.department_id,
      hours_saved_per_week: hours,
    }
    setBusy(true)
    const { error } = isEdit
      ? await supabase.from('use_cases').update(fields).eq('id', id)
      : await supabase.from('use_cases').insert({ ...fields, user_id: user.id })
    setBusy(false)
    if (error) {
      setError('Could not save: ' + error.message)
      return
    }
    navigate('/', { replace: true })
  }

  if (loading) return <p className="text-gray-500">Loading…</p>

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/" className="text-sm text-indigo-600 hover:underline">← My use cases</Link>
        <h1 className="mt-2 text-2xl font-semibold">{isEdit ? 'Edit use case' : 'New use case'}</h1>
      </div>

      {review && (
        <div className="rounded-lg border border-gray-200 bg-white p-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Status:</span> <StatusBadge status={review.status} />
          </div>
          {review.manager_comment && (
            <p className="mt-2"><span className="text-gray-600">Manager comment:</span> {review.manager_comment}</p>
          )}
          <p className="mt-2 text-gray-500">Only a manager can change the status and comment.</p>
        </div>
      )}

      {isEdit && !review ? (
        <ErrorMessage>{error}</ErrorMessage>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-gray-200 bg-white p-6">
          <label className="block text-sm font-medium">
            Title
            <input type="text" required maxLength={150} className={inputClass}
              value={form.title} onChange={update('title')} />
          </label>
          <label className="block text-sm font-medium">
            Problem it solves
            <textarea required rows={5} className={inputClass}
              value={form.problem} onChange={update('problem')} />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-medium">
              AI tool used
              <select required className={inputClass} value={form.ai_tool} onChange={update('ai_tool')}>
                {AI_TOOLS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Department
              <select required className={inputClass} value={form.department_id} onChange={update('department_id')}>
                <option value="" disabled>Choose…</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Hours saved per week
              <input type="number" required min="0" step="0.5" className={inputClass}
                value={form.hours_saved_per_week} onChange={update('hours_saved_per_week')} />
            </label>
          </div>
          {!isEdit && (
            <p className="text-sm text-gray-500">New use cases start with status <strong>Idea</strong>. A manager reviews them.</p>
          )}
          <ErrorMessage>{error}</ErrorMessage>
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className={`${buttonClass} sm:w-auto`}>
              {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create use case'}
            </button>
            <Link to="/" className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-100">Cancel</Link>
          </div>
        </form>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { ErrorMessage, inputClass } from '../components/AuthCard'
import CategoryBadge from '../components/CategoryBadge'
import ImageThumb from '../components/ImageThumb'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { CATEGORIES, STATUSES } from '../lib/constants'
import { useCategoryRecheck, useImageUrls } from '../lib/listHooks'
import { supabase } from '../lib/supabase'

// Manager only: every use case from every employee, with filters,
// and a way to change status and write a short comment.
export default function Review() {
  const [useCases, setUseCases] = useState(null)
  const [departments, setDepartments] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [error, setError] = useState('')
  const imageUrls = useImageUrls(useCases)
  // Reloads the list every few seconds while a category is still on its way.
  const recheck = useCategoryRecheck(useCases)

  useEffect(() => {
    supabase.from('departments').select('id, name').order('name')
      .then(({ data }) => setDepartments(data ?? []))
  }, [])

  useEffect(() => {
    // Ignore answers that arrive after the filters have changed again.
    let ignore = false
    let query = supabase
      .from('use_cases')
      .select(`id, title, problem, ai_tool, category, hours_saved_per_week, status, manager_comment, image_path, created_at,
               author:profiles(full_name), department:departments(name)`)
      .order('created_at', { ascending: false })
    if (statusFilter) query = query.eq('status', statusFilter)
    if (departmentFilter) query = query.eq('department_id', departmentFilter)
    if (categoryFilter) query = query.eq('category', categoryFilter)
    query.then(({ data, error }) => {
      if (ignore) return
      if (error) setError(error.message)
      else {
        setError('')
        setUseCases(data)
      }
    })
    return () => { ignore = true }
  }, [statusFilter, departmentFilter, categoryFilter, recheck])

  function handleSaved(updated) {
    setUseCases((list) => list.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)))
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Manager console" title="Review use cases"
        description="Approve, test or reject what employees submit, and leave a short comment." />

      <div className="flex flex-wrap items-end gap-4 rounded-md border border-slate-300 bg-white p-4 shadow-sm">
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Status
          <select className={inputClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Department
          <select className={inputClass} value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Category
          <select className={inputClass} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        {useCases && (
          <p className="ml-auto self-end pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {useCases.length} use case{useCases.length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {useCases === null && !error && <p className="text-slate-500">Loading…</p>}
      {useCases?.length === 0 && (
        <p className="rounded-md border border-dashed border-slate-400 bg-white p-8 text-center text-slate-600">
          No use cases match these filters.
        </p>
      )}

      <ul className="space-y-3">
        {useCases?.map((u) => <ReviewItem key={u.id} useCase={u} imageUrl={imageUrls[u.image_path]} onSaved={handleSaved} />)}
      </ul>
    </div>
  )
}

function ReviewItem({ useCase, imageUrl, onSaved }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const changed = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSave() {
    setBusy(true)
    setError('')
    setMessage('')
    // Only these two columns are sent. The database also refuses anything else.
    const changes = { status, manager_comment: comment.trim() || null }
    const { error } = await supabase.from('use_cases').update(changes).eq('id', useCase.id)
    setBusy(false)
    if (error) {
      setError('Could not save: ' + error.message)
      return
    }
    onSaved({ id: useCase.id, ...changes })
    setMessage('Saved')
  }

  return (
    <li className="overflow-hidden rounded-md border border-slate-300 bg-white shadow-sm">
      <div className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{useCase.title}</h2>
          <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">
            {useCase.author?.full_name ?? 'Unknown'} · {useCase.department?.name ?? 'No department'} ·{' '}
            {useCase.ai_tool} · {Number(useCase.hours_saved_per_week)} h/week ·{' '}
            {new Date(useCase.created_at).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CategoryBadge category={useCase.category} />
          <StatusBadge status={useCase.status} />
        </div>
      </div>
      <div className="mt-3 flex items-start gap-4">
        <p className="flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">{useCase.problem}</p>
        <ImageThumb url={imageUrl} size="h-24 w-32" />
      </div>

      </div>
      <div className="flex flex-wrap items-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4">
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Status
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="min-w-64 flex-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
          Manager comment
          <input type="text" maxLength={300} className={inputClass} placeholder="Optional short comment"
            value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        <button onClick={handleSave} disabled={busy || !changed}
          className="rounded-md bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:opacity-40">
          {busy ? 'Saving…' : 'Save'}
        </button>
        {message && !changed && <span className="pb-2 text-sm font-medium text-emerald-700">{message}</span>}
      </div>
      {error && <div className="px-5 pb-4"><ErrorMessage>{error}</ErrorMessage></div>}
    </li>
  )
}

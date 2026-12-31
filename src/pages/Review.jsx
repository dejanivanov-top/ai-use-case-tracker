import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import ErrorMessage from '../components/ErrorMessage'
import Holes from '../components/Holes'
import ImageThumb from '../components/ImageThumb'
import Loading from '../components/Loading'
import { CATEGORIES, NO_ROW_MESSAGE, STATUS_COLORS, STATUSES } from '../lib/constants'
import { hoursText } from '../lib/holes'
import { useCategoryRecheck, useImageUrls } from '../lib/listHooks'
import { recall, remember } from '../lib/pageCache'
import { supabase } from '../lib/supabase'
import { startWave } from '../lib/wave'

// What the manager sees in the status and comment fields: their unsaved
// changes if there are any, otherwise what is saved.
function fieldsOf(useCase, draft) {
  return draft ?? { status: useCase.status, comment: useCase.manager_comment ?? '' }
}
function isChanged(useCase, draft) {
  const { status, comment } = fieldsOf(useCase, draft)
  return status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')
}

// Manager only: every use case from every employee, with filters,
// and a way to change status and write a short comment.
export default function Review() {
  const { user } = useAuth()
  const [useCases, setUseCases] = useState(() => recall(user.id, 'review'))
  const [departments, setDepartments] = useState(() => recall(user.id, 'departments') ?? [])
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [open, setOpen] = useState(false) // small screens show the list or the details
  // Unsaved changes per use case: { id: { status, comment } }. They live here, so they
  // survive opening another use case, filtering, and the list reloading itself.
  const [drafts, setDrafts] = useState({})
  const split = useRef(null)
  const saves = useRef(0) // goes up on every save, so an older answer cannot undo it on screen
  const imageUrls = useImageUrls(useCases)
  // Reloads the list every few seconds while a category is still on its way.
  const recheck = useCategoryRecheck(useCases)

  useEffect(() => {
    supabase.from('departments').select('id, name').order('name')
      .then(({ data }) => {
        if (!data) return
        setDepartments(data)
        remember(user.id, 'departments', data)
      })
  }, [user.id])

  useEffect(() => {
    // Ignore answers that arrive after the filters have changed again.
    let ignore = false
    const before = saves.current
    let query = supabase
      .from('use_cases')
      .select(`id, title, problem, ai_tool, category, hours_saved_per_week, status, manager_comment, image_path, created_at,
               author:profiles(full_name), department:departments(name)`)
      .order('created_at', { ascending: false })
    if (statusFilter) query = query.eq('status', statusFilter)
    if (departmentFilter) query = query.eq('department_id', departmentFilter)
    if (categoryFilter) query = query.eq('category', categoryFilter)
    query.then(({ data, error }) => {
      if (ignore || before !== saves.current) return
      if (error) setError(error.message)
      else {
        setError('')
        setUseCases(data)
        // Only the full list is remembered, because the page always opens without filters.
        if (!statusFilter && !departmentFilter && !categoryFilter) remember(user.id, 'review', data)
      }
    })
    return () => { ignore = true }
  }, [user.id, statusFilter, departmentFilter, categoryFilter, recheck])

  const selected = useCases?.find((u) => u.id === selectedId) ?? useCases?.[0]

  function select(id) {
    setSelectedId(id)
    setOpen(true)
    // On a small screen the details replace the list, so start at the top.
    requestAnimationFrame(() => {
      const box = split.current
      if (getComputedStyle(box.querySelector('.list')).display !== 'none') return
      box.querySelector('.detail h2').focus({ preventScroll: true })
      box.scrollIntoView()
    })
  }

  function backToList() {
    setOpen(false)
    requestAnimationFrame(() => split.current.querySelector('[aria-current]')?.focus())
  }

  function setDraft(id, draft) {
    setDrafts((all) => ({ ...all, [id]: draft }))
  }

  function handleSaved(id, changes, savedDraft) {
    const update = (list) => list.map((u) => (u.id === id ? { ...u, ...changes } : u))
    saves.current += 1
    setUseCases(update)
    const full = recall(user.id, 'review')
    if (full) remember(user.id, 'review', update(full))
    // Keep anything typed while the save was on its way.
    setDrafts((all) => (all[id] === savedDraft ? { ...all, [id]: undefined } : all))
  }

  return (
    <>
      <div className="wrap page-head">
        <div data-clear>
          <h1>Review</h1>
          <p className="lead">Pick a use case, stamp it and leave a short comment.</p>
        </div>
        <div data-clear className="filters">
          <Filter label="Status" all="All statuses" value={statusFilter} onChange={setStatusFilter}
            options={STATUSES.map((s) => ({ id: s, name: s }))} />
          <Filter label="Department" all="All departments" value={departmentFilter} onChange={setDepartmentFilter}
            options={departments} />
          <Filter label="Category" all="All categories" value={categoryFilter} onChange={setCategoryFilter}
            options={CATEGORIES.map((c) => ({ id: c, name: c }))} />
          <p role="status" className="whitespace-nowrap pb-2 font-semibold">
            {useCases && `${useCases.length} use case${useCases.length === 1 ? '' : 's'}`}
          </p>
        </div>
      </div>

      {error && <div className="wrap pb-5"><ErrorMessage>Could not load the use cases: {error}</ErrorMessage></div>}
      {useCases === null && !error && <Loading cards={2} underHeading />}
      {useCases?.length === 0 && (
        <div className="wrap pb-10"><p className="card max-w-xl p-8">No use cases match these filters. Try choosing “All” in one of them.</p></div>
      )}

      {selected && (
        <div ref={split} className={open ? 'wrap split open' : 'wrap split'}>
          <ul className="list">
            {useCases.map((u) => (
              <li key={u.id}>
                <button type="button" className="review-item" aria-current={u.id === selected.id ? 'true' : undefined} onClick={() => select(u.id)}>
                  <span className="min-w-0">
                    <span className="block text-lg font-semibold leading-tight [overflow-wrap:anywhere]">{u.title}</span>
                    <span className={u.id === selected.id ? 'text-[0.95rem]' : 'text-[0.95rem] text-muted'}>
                      {u.author?.full_name ?? 'Unknown'}, {u.department?.name ?? 'No department'}, {Number(u.hours_saved_per_week)} h
                    </span>
                  </span>
                  <span className={`text-right text-[0.95rem] font-bold ${u.id === selected.id ? '' : STATUS_COLORS[u.status]}`}>
                    {u.status}
                    {isChanged(u, drafts[u.id]) && <span className="block font-normal">Not saved</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Detail key={selected.id} useCase={selected} imageUrl={imageUrls[selected.image_path]} draft={drafts[selected.id]}
            onDraft={(draft) => setDraft(selected.id, draft)} onSaved={handleSaved} onBack={backToList} />
        </div>
      )}
    </>
  )
}

function Filter({ label, all, value, onChange, options }) {
  return (
    <label className="label">
      {label}
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  )
}

function Detail({ useCase, imageUrl, draft, onDraft, onSaved, onBack }) {
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const card = useRef(null)

  const fields = fieldsOf(useCase, draft)
  const changed = isChanged(useCase, draft)

  async function handleSave(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    // Only these two columns are sent. The database also refuses anything else.
    const changes = { status: fields.status, manager_comment: fields.comment.trim() || null }
    const { data, error } = await supabase.from('use_cases').update(changes).eq('id', useCase.id).select('id').maybeSingle()
    setBusy(false)
    if (error || !data) {
      setError('Could not save: ' + (error?.message ?? NO_ROW_MESSAGE))
      return
    }
    onSaved(useCase.id, changes, draft)
    setSaved(true)
    if (card.current) startWave(card.current)
  }

  return (
    <article ref={card} className="card detail">
      <button type="button" className="link mb-3 min-[961px]:hidden" onClick={onBack}>Back to the list</button>
      <h2 tabIndex={-1} className="focus:outline-none">{useCase.title}</h2>
      <dl className="facts">
        <Fact label="Author">{useCase.author?.full_name ?? 'Unknown'}</Fact>
        <Fact label="Department">{useCase.department?.name ?? 'No department'}</Fact>
        <Fact label="AI tool">{useCase.ai_tool}</Fact>
        <Fact label="Category">{useCase.category ?? <em className="font-normal">Categorizing…</em>}</Fact>
        <Fact label="Added">{new Date(useCase.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</Fact>
      </dl>
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 max-w-[65ch] flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Holes hours={useCase.hours_saved_per_week} />
            <strong>{hoursText(useCase.hours_saved_per_week)} a week</strong>
          </div>
          <p className="mt-3 whitespace-pre-line text-lg [overflow-wrap:anywhere]">{useCase.problem}</p>
        </div>
        <div className="ml-auto"><ImageThumb url={imageUrl} size="h-16 w-24 [@media(min-height:701px)]:h-24 [@media(min-height:701px)]:w-32" /></div>
      </div>

      <form onSubmit={handleSave} className="decide">
        <div role="group" aria-label="Status" className="col-span-full">
          <span className="label">Status</span>
          <div className="mt-1.5 flex flex-wrap gap-2.5">
            {STATUSES.map((s) => (
              <button key={s} type="button" aria-pressed={fields.status === s} disabled={busy}
                className={`status-pick ${STATUS_COLORS[s]}`} onClick={() => onDraft({ ...fields, status: s })}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <label className="label">
          Manager comment
          <input type="text" maxLength={300} className="input" placeholder="Optional short comment"
            value={fields.comment} onChange={(e) => onDraft({ ...fields, comment: e.target.value })} />
        </label>
        <button type="submit" disabled={busy || !changed} className="btn">{busy ? 'Saving…' : saved && !changed ? 'Saved' : 'Save'}</button>
        {/* top-0: at the bottom edge this hidden text made the card 1px too tall, which showed a scrollbar */}
        <span role="status" className="sr-only top-0">{saved && !changed ? 'Saved' : ''}</span>
        {error && <div className="col-span-full"><ErrorMessage>{error}</ErrorMessage></div>}
      </form>
    </article>
  )
}

function Fact({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

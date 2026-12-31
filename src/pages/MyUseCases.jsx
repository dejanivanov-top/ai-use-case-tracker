import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorMessage from '../components/ErrorMessage'
import Holes from '../components/Holes'
import ImageThumb from '../components/ImageThumb'
import Loading from '../components/Loading'
import StatusBadge from '../components/StatusBadge'
import { NO_ROW_MESSAGE } from '../lib/constants'
import { inUse, totalHoursSaved } from '../lib/dashboard'
import { hoursText } from '../lib/holes'
import { deleteImage } from '../lib/images'
import { useCategoryRecheck, useImageUrls } from '../lib/listHooks'
import { recall, remember } from '../lib/pageCache'
import { supabase } from '../lib/supabase'

export default function MyUseCases() {
  const { user } = useAuth()
  const [useCases, setUseCases] = useState(() => recall(user.id, 'mine'))
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState(null) // the use case the dialog asks about
  const [deleting, setDeleting] = useState(false)
  const heading = useRef(null)
  const changes = useRef(0) // goes up on every delete, so an older answer cannot bring the card back
  const imageUrls = useImageUrls(useCases)
  // Reloads the list every few seconds while a category is still on its way.
  const recheck = useCategoryRecheck(useCases)

  useEffect(() => {
    if (useCases) remember(user.id, 'mine', useCases)
  }, [user.id, useCases])

  useEffect(() => {
    const before = changes.current
    // Only this user's own rows. (Managers can read everyone's, so we filter here too.)
    supabase
      .from('use_cases')
      .select('id, title, ai_tool, category, hours_saved_per_week, status, manager_comment, image_path, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (before !== changes.current) return
        if (error) return setError(error.message)
        setUseCases(data)
      })
  }, [user.id, recheck])

  async function handleDelete() {
    const useCase = toDelete
    setError('')
    setDeleting(true)
    // Delete the row first: if that fails, the use case and its screenshot both stay intact.
    const { data, error } = await supabase.from('use_cases').delete().eq('id', useCase.id).select('id').maybeSingle()
    setDeleting(false)
    setToDelete(null)
    if (error || !data) {
      setError('Could not delete: ' + (error?.message ?? NO_ROW_MESSAGE))
      return
    }
    changes.current += 1
    setUseCases((list) => list.filter((u) => u.id !== useCase.id))
    heading.current?.focus() // the card with the Delete button is gone
    // Then remove the screenshot file (the database cannot delete storage files itself).
    // If this fails, only an unused file is left behind, so we do not bother the user.
    deleteImage(useCase.image_path).catch(() => {})
  }

  const live = inUse(useCases ?? []).length

  return (
    <>
      <div className="wrap page-head">
        <div data-clear>
          <h1 ref={heading} tabIndex={-1}>My use cases</h1>
          <p className="lead">
            {live > 0
              ? `You save ${hoursText(totalHoursSaved(useCases))} a week with ${live} use case${live === 1 ? '' : 's'} in use.`
              : 'Share how AI helps you, and a manager will review it.'}
          </p>
        </div>
        <Link to="/use-cases/new" className="btn w-full sm:w-auto">New use case</Link>
      </div>

      {error && <div className="wrap pb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      {useCases === null && !error && <Loading cards={3} underHeading />}

      {useCases?.length === 0 && (
        <div className="wrap pb-10">
          <div className="card max-w-xl p-8">
            <Holes hours={0} />
            <h2 className="mt-5">Your first card is empty</h2>
            <p className="mt-2">Think of one task where AI saves you time, then log it with <strong>New use case</strong>.</p>
          </div>
        </div>
      )}

      {useCases?.length > 0 && (
        <ul className="wrap card-grid">
          {useCases.map((u) => (
            <li key={u.id} className="card use-case">
              <h2>{u.title}</h2>
              <p className="mt-1.5 mb-4 text-muted">
                {u.ai_tool}, {u.category ? <span title="Category chosen automatically by AI">{u.category.toLowerCase()}</span> : <em>Categorizing…</em>}, {hoursText(u.hours_saved_per_week)} a week
              </p>
              <Holes hours={u.hours_saved_per_week} />
              {imageUrls[u.image_path] && <div className="mt-4"><ImageThumb url={imageUrls[u.image_path]} /></div>}
              {u.manager_comment && <p className="note mt-4 text-base"><strong>Manager:</strong> {u.manager_comment}</p>}
              <div className="mt-auto flex items-center gap-4 pt-5">
                <span className="mr-auto"><StatusBadge status={u.status} /></span>
                <Link to={`/use-cases/${u.id}/edit`} className="link" aria-label={`Edit ${u.title}`}>Edit</Link>
                <button type="button" onClick={() => setToDelete(u)} className="link" aria-label={`Delete ${u.title}`}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog title={`Delete “${toDelete.title}”?`} confirmLabel="Delete use case" busyLabel="Deleting…" busy={deleting}
          onConfirm={handleDelete} onCancel={() => setToDelete(null)}>
          <p>The use case{toDelete.image_path ? ' and its screenshot' : ''} will be gone for good.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

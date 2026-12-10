import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { ErrorMessage, buttonClass, inputClass, secondaryButtonClass } from '../components/AuthCard'
import ImageThumb from '../components/ImageThumb'
import StatusBadge from '../components/StatusBadge'
import { AI_TOOLS } from '../lib/constants'
import { checkImage, MAX_IMAGE_MB } from '../lib/imageRules'
import { deleteImage, signedUrls, uploadImage } from '../lib/images'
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

  // Screenshot: the saved file, a newly chosen file, or "remove it on save".
  const [imagePath, setImagePath] = useState(null)
  const [imageUrl, setImageUrl] = useState(null)
  const [newFile, setNewFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [removeImage, setRemoveImage] = useState(false)
  const fileInput = useRef(null)

  // A newly chosen file only exists in the browser until saved; previewUrl shows it.
  function chooseFile(file) {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setNewFile(file)
    setPreviewUrl(file ? URL.createObjectURL(file) : null)
  }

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
      .select('title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, image_path')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        setLoading(false)
        if (error) return setError(error.message)
        if (!data) return setError('This use case does not exist or is not yours.')
        const { status, manager_comment, image_path, ...fields } = data
        setForm({ ...fields, hours_saved_per_week: String(fields.hours_saved_per_week) })
        setReview({ status, manager_comment })
        setImagePath(image_path)
        if (image_path) {
          signedUrls([image_path]).then((urls) => setImageUrl(urls[image_path])).catch(() => {})
        }
      })
  }, [isEdit, id, user.id])

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  // Used by both ways of adding a screenshot: choosing a file and pasting.
  function takeImage(file) {
    const problem = checkImage(file)
    if (fileInput.current) fileInput.current.value = ''
    if (problem) {
      setError(problem)
      chooseFile(null)
      return
    }
    setError('')
    chooseFile(file)
    setRemoveImage(false)
  }

  function handleFile(e) {
    const file = e.target.files[0]
    if (file) takeImage(file)
  }

  // Ctrl+V anywhere in the form. Text pasted into a text field stays text;
  // only an image on the clipboard becomes the screenshot.
  function handlePaste(e) {
    const image = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
    if (!image) return
    const inTextField = ['INPUT', 'TEXTAREA'].includes(e.target.tagName) && e.target.type !== 'file'
    if (inTextField && e.clipboardData.getData('text/plain')) return
    e.preventDefault()
    takeImage(image)
  }

  // Runs after the use case itself is saved (a new file needs the use case id
  // for its folder). Upload the new file first, then point the use case at it,
  // then delete the old file. If anything fails, the old screenshot stays.
  async function saveImage(useCaseId) {
    if (newFile) {
      const path = await uploadImage(user.id, useCaseId, newFile)
      const { error } = await supabase.from('use_cases').update({ image_path: path }).eq('id', useCaseId)
      if (error) {
        await deleteImage(path).catch(() => {})
        throw error
      }
      // A leftover old file would be harmless, so a failure here is ignored.
      await deleteImage(imagePath).catch(() => {})
    } else if (removeImage && imagePath) {
      const { error } = await supabase.from('use_cases').update({ image_path: null }).eq('id', useCaseId)
      if (error) throw error
      await deleteImage(imagePath).catch(() => {})
    }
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
    const { data, error } = isEdit
      ? await supabase.from('use_cases').update(fields).eq('id', id).select('id').single()
      : await supabase.from('use_cases').insert({ ...fields, user_id: user.id }).select('id').single()
    if (error) {
      setBusy(false)
      setError('Could not save: ' + error.message)
      return
    }
    try {
      await saveImage(data.id)
    } catch (e) {
      setBusy(false)
      setError('The use case was saved, but the screenshot could not be saved: ' + e.message)
      // A new use case now exists: continue on its edit page.
      if (!isEdit) navigate(`/use-cases/${data.id}/edit`, { replace: true })
      return
    }
    setBusy(false)
    navigate('/', { replace: true })
  }

  if (loading) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/" className="text-sm font-medium text-brand-700 hover:text-brand-900">← My use cases</Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{isEdit ? 'Edit use case' : 'New use case'}</h1>
      </div>

      {review && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Status:</span> <StatusBadge status={review.status} />
          </div>
          {review.manager_comment && (
            <p className="mt-2"><span className="text-slate-500">Manager comment:</span> {review.manager_comment}</p>
          )}
          <p className="mt-2 text-xs text-slate-400">Only a manager can change the status and comment.</p>
        </div>
      )}

      {isEdit && !review ? (
        <ErrorMessage>{error}</ErrorMessage>
      ) : (
        <form onSubmit={handleSubmit} onPaste={handlePaste} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <label className="block text-sm font-medium text-slate-700">
            Title
            <input type="text" required maxLength={150} className={inputClass}
              value={form.title} onChange={update('title')} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Problem it solves
            <textarea required rows={5} className={inputClass}
              value={form.problem} onChange={update('problem')} />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-medium text-slate-700">
              AI tool used
              <select required className={inputClass} value={form.ai_tool} onChange={update('ai_tool')}>
                {AI_TOOLS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Department
              <select required className={inputClass} value={form.department_id} onChange={update('department_id')}>
                <option value="" disabled>Choose…</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Hours saved per week
              <input type="number" required min="0" step="0.5" className={inputClass}
                value={form.hours_saved_per_week} onChange={update('hours_saved_per_week')} />
            </label>
          </div>
          <div className="text-sm font-medium text-slate-700">
            Screenshot (optional)
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <ImageThumb url={newFile ? previewUrl : removeImage ? null : imageUrl} size="h-20 w-28" />
              <div className="space-y-2">
                <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile}
                  aria-label="Screenshot" className="block text-sm font-normal text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-700 hover:file:bg-brand-100" />
                {/* Clicking this box puts the focus in the form, so Ctrl+V lands here. */}
                <div tabIndex={0} role="button" aria-label="Paste a screenshot here with Ctrl+V"
                  className="cursor-text rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20">
                  …or click here and press <kbd className="rounded border border-slate-300 bg-white px-1">Ctrl</kbd>+<kbd className="rounded border border-slate-300 bg-white px-1">V</kbd> to paste a screenshot
                </div>
              </div>
              {newFile && (
                <button type="button" onClick={() => chooseFile(null)} className="text-slate-500 hover:underline">
                  Don't use this image
                </button>
              )}
              {imagePath && !newFile && !removeImage && (
                <button type="button" onClick={() => setRemoveImage(true)} className="text-red-600 hover:underline">
                  Remove screenshot
                </button>
              )}
            </div>
            {removeImage && (
              <p className="mt-1 font-normal text-slate-600">
                The screenshot will be removed when you save.{' '}
                <button type="button" onClick={() => setRemoveImage(false)} className="text-brand-700 hover:underline">
                  Keep it
                </button>
              </p>
            )}
            <p className="mt-1.5 text-xs font-normal text-slate-400">
              One image, PNG, JPEG or WebP, up to {MAX_IMAGE_MB} MB. Only you and managers can see it.
              {newFile && ' The new image is uploaded when you save.'}
            </p>
          </div>
          {!isEdit && (
            <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">New use cases start with status <strong>Idea</strong>. A manager reviews them.</p>
          )}
          <ErrorMessage>{error}</ErrorMessage>
          <div className="flex gap-3 border-t border-slate-100 pt-5">
            <button type="submit" disabled={busy} className={`${buttonClass} sm:w-auto`}>
              {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create use case'}
            </button>
            <Link to="/" className={secondaryButtonClass}>Cancel</Link>
          </div>
        </form>
      )}
    </div>
  )
}

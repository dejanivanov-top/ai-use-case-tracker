import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import ErrorMessage from '../components/ErrorMessage'
import HoursField from '../components/HoursField'
import ImageThumb from '../components/ImageThumb'
import Loading from '../components/Loading'
import StatusBadge from '../components/StatusBadge'
import { AI_TOOLS, NO_ROW_MESSAGE } from '../lib/constants'
import { checkImage, MAX_IMAGE_MB } from '../lib/imageRules'
import { deleteImage, signedUrls, uploadImage } from '../lib/images'
import { forget } from '../lib/pageCache'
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

  // Ctrl+V anywhere on the page. Text pasted into a text field stays text;
  // only an image on the clipboard becomes the screenshot.
  function handlePaste(e) {
    const image = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
    if (!image) return
    const inTextField = ['INPUT', 'TEXTAREA'].includes(e.target.tagName)
    if (inTextField && e.clipboardData.getData('text/plain')) return
    e.preventDefault()
    takeImage(image)
  }
  // No dependency list: the listener always uses the newest handlePaste.
  useEffect(() => {
    if (loading || (isEdit && !review)) return
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  })

  // Points the use case at a screenshot file, or at none (null).
  async function saveImagePath(useCaseId, path) {
    const { data, error } = await supabase.from('use_cases').update({ image_path: path }).eq('id', useCaseId).select('id').maybeSingle()
    if (error) throw error
    if (!data) throw new Error(NO_ROW_MESSAGE)
  }

  // Runs after the use case itself is saved (a new file needs the use case id
  // for its folder). Upload the new file first, then point the use case at it,
  // then delete the old file. If anything fails, the old screenshot stays.
  async function saveImage(useCaseId) {
    if (newFile) {
      const path = await uploadImage(user.id, useCaseId, newFile)
      try {
        await saveImagePath(useCaseId, path)
      } catch (e) {
        await deleteImage(path).catch(() => {})
        throw e
      }
      // A leftover old file would be harmless, so a failure here is ignored.
      await deleteImage(imagePath).catch(() => {})
    } else if (removeImage && imagePath) {
      await saveImagePath(useCaseId, null)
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
      ? await supabase.from('use_cases').update(fields).eq('id', id).select('id').maybeSingle()
      : await supabase.from('use_cases').insert({ ...fields, user_id: user.id }).select('id').single()
    if (error || !data) {
      setBusy(false)
      setError('Could not save: ' + (error?.message ?? NO_ROW_MESSAGE))
      return
    }
    forget(user.id, 'mine') // the remembered list is out of date now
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

  const shownImage = newFile ? previewUrl : removeImage ? null : imageUrl

  return (
    <>
      <div className="wrap page-head">
        <div data-clear>
          <h1>{isEdit ? 'Edit use case' : 'New use case'}</h1>
          <p className="lead">{isEdit ? 'Only a manager can change the status and comment.' : 'It starts as an idea. A manager reviews it next.'}</p>
        </div>
        {review && (
          <div className="flex max-w-full items-center gap-4 bg-white px-4 py-2.5 sm:max-w-xl">
            <StatusBadge status={review.status} />
            {review.manager_comment && <p className="min-w-0 text-base [overflow-wrap:anywhere]"><strong>Manager:</strong> {review.manager_comment}</p>}
          </div>
        )}
      </div>

      {loading && <Loading underHeading />}
      {!loading && <div className="wrap">
        {isEdit && !review ? (
          <div className="space-y-4 pb-10">
            <ErrorMessage>{error}</ErrorMessage>
            <Link to="/" className="btn">Back to My use cases</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card form-card">
            <div className="form-side">
              <label className="label">
                Title
                <input type="text" required maxLength={150} className="input" value={form.title} onChange={update('title')} />
              </label>
              <label className="label">
                Problem it solves
                <textarea required rows={5} className="input" value={form.problem} onChange={update('problem')} />
              </label>
            </div>
            <div className="form-side">
              <div className="pair space-y-3.5 min-[480px]:space-y-0">
                <label className="label">
                  AI tool used
                  <select required className="input" value={form.ai_tool} onChange={update('ai_tool')}>
                    {AI_TOOLS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
                <label className="label">
                  Department
                  <select required className="input" value={form.department_id} onChange={update('department_id')}>
                    <option value="" disabled>Choose one</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </label>
              </div>
              <HoursField value={form.hours_saved_per_week}
                onChange={(hours) => setForm((f) => ({ ...f, hours_saved_per_week: hours }))} />
              <div>
                <div className="label" id="screenshot-label">Screenshot (optional)</div>
                <div className="note mt-1.5 flex flex-wrap items-center gap-4 rounded-md border-2 border-dashed border-ink">
                  <ImageThumb url={shownImage} />
                  <div className="min-w-0 flex-1 basis-52">
                    <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} hidden />
                    <button type="button" className="link" aria-describedby="screenshot-label"
                      onClick={() => fileInput.current.click()}>
                      {shownImage ? 'Choose another image' : 'Choose an image'}
                    </button>{' '}
                    or paste one with Ctrl+V
                    {newFile && (
                      <button type="button" onClick={() => chooseFile(null)} className="link block">Don't use this image</button>
                    )}
                    {imagePath && !newFile && !removeImage && (
                      <button type="button" onClick={() => setRemoveImage(true)} className="link block text-stamp-rejected">Remove screenshot</button>
                    )}
                    {removeImage && (
                      <p>
                        The screenshot will be removed when you save.{' '}
                        <button type="button" onClick={() => setRemoveImage(false)} className="link">Keep it</button>
                      </p>
                    )}
                    <p className="hint">PNG, JPEG or WebP, up to {MAX_IMAGE_MB} MB. Only you and managers can see it.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="form-actions space-y-4">
              <ErrorMessage>{error}</ErrorMessage>
              <div className="flex items-center gap-5">
                <button type="submit" disabled={busy} className="btn">{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create use case'}</button>
                <Link to="/" className="link">Cancel</Link>
              </div>
            </div>
          </form>
        )}
      </div>}
    </>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { ErrorMessage } from '../components/AuthCard'
import CategoryBadge from '../components/CategoryBadge'
import ImageThumb from '../components/ImageThumb'
import StatusBadge from '../components/StatusBadge'
import { deleteImage } from '../lib/images'
import { useCategoryRecheck, useImageUrls } from '../lib/listHooks'
import { supabase } from '../lib/supabase'

export default function MyUseCases() {
  const { user, profile } = useAuth()
  const [useCases, setUseCases] = useState(null)
  const [error, setError] = useState('')
  const imageUrls = useImageUrls(useCases)
  // Reloads the list every few seconds while a category is still on its way.
  const recheck = useCategoryRecheck(useCases)

  useEffect(() => {
    // Only this user's own rows. (Managers can read everyone's, so we filter here too.)
    supabase
      .from('use_cases')
      .select('id, title, ai_tool, category, hours_saved_per_week, status, manager_comment, image_path, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) return setError(error.message)
        setUseCases(data)
      })
  }, [user.id, recheck])

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setError('')
    // Delete the row first: if that fails, the use case and its screenshot both stay intact.
    const { error } = await supabase.from('use_cases').delete().eq('id', useCase.id)
    if (error) {
      setError('Could not delete: ' + error.message)
      return
    }
    setUseCases((list) => list.filter((u) => u.id !== useCase.id))
    // Then remove the screenshot file (the database cannot delete storage files itself).
    // If this fails, only an unused file is left behind, so we do not bother the user.
    deleteImage(useCase.image_path).catch(() => {})
  }

  const total = useCases?.length ?? 0
  const live = useCases?.filter((u) => u.status === 'In use') ?? []
  const liveHours = Math.round(live.reduce((sum, u) => sum + (Number(u.hours_saved_per_week) || 0), 0) * 10) / 10
  const firstName = profile?.full_name?.split(' ')[0]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand-600">{firstName ? `Hi ${firstName} 👋` : 'Welcome'}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">My use cases</h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile?.departments?.name ? `${profile.departments.name} · ` : ''}Share how AI helps you, and a manager will review it.
          </p>
        </div>
        <Link to="/use-cases/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800">
          <span className="text-lg leading-none">+</span> New use case
        </Link>
      </div>

      {useCases?.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <Stat label="Use cases logged" value={total} />
          <Stat label="In use" value={live.length} />
          <Stat label="Hours saved / week" value={liveHours} hint="From use cases in use" />
        </div>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {useCases === null && !error && <p className="text-slate-500">Loading…</p>}

      {useCases?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-brand-200 bg-white px-8 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-2xl text-brand-600">+</div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">No use cases yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            You haven't logged any use cases yet. Click <strong>New use case</strong> to add your first one.
          </p>
        </div>
      )}

      {/* Phones: one card per use case */}
      {useCases?.length > 0 && (
        <ul className="space-y-3 sm:hidden">
          {useCases.map((u) => (
            <li key={u.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <ImageThumb url={imageUrls[u.image_path]} />
                  <div className="font-semibold text-slate-900">{u.title}</div>
                </div>
                <StatusBadge status={u.status} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span>{u.ai_tool}</span>
                <span className="text-slate-300">·</span>
                <span className="tabular-nums">{Number(u.hours_saved_per_week)} h/week</span>
                <CategoryBadge category={u.category} />
              </div>
              {u.manager_comment && (
                <div className="mt-3 rounded-md border-l-2 border-brand-300 bg-brand-50/60 px-2.5 py-1.5 text-sm text-slate-600">
                  <span className="font-medium text-slate-700">Manager:</span> {u.manager_comment}
                </div>
              )}
              <div className="mt-3 flex gap-5 border-t border-slate-100 pt-3 text-sm">
                <Link to={`/use-cases/${u.id}/edit`} className="font-medium text-brand-700">Edit</Link>
                <button onClick={() => handleDelete(u)} className="font-medium text-slate-400 hover:text-red-600">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Larger screens: a table */}
      {useCases?.length > 0 && (
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm sm:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Title</th>
                <th className="px-5 py-3 font-semibold">AI tool</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 text-right font-semibold">Hours saved / week</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {useCases.map((u) => (
                <tr key={u.id} className="align-top transition-colors hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <ImageThumb url={imageUrls[u.image_path]} />
                      <div>
                        <div className="font-semibold text-slate-900">{u.title}</div>
                        {u.manager_comment && (
                          <div className="mt-1.5 rounded-md border-l-2 border-brand-300 bg-brand-50/60 px-2.5 py-1 text-slate-600">
                            <span className="font-medium text-slate-700">Manager:</span> {u.manager_comment}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-700">{u.ai_tool}</td>
                  <td className="px-5 py-4"><CategoryBadge category={u.category} /></td>
                  <td className="px-5 py-4 text-right font-medium tabular-nums text-slate-900">{Number(u.hours_saved_per_week)}</td>
                  <td className="px-5 py-4"><StatusBadge status={u.status} /></td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <Link to={`/use-cases/${u.id}/edit`} className="font-medium text-brand-700 hover:text-brand-900">Edit</Link>
                    <button onClick={() => handleDelete(u)} className="ml-4 font-medium text-slate-400 hover:text-red-600">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
      <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-900 sm:mt-2 sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 hidden text-xs text-slate-400 sm:block">{hint}</p>}
    </div>
  )
}

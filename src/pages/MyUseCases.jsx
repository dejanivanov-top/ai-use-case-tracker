import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { ErrorMessage } from '../components/AuthCard'
import CategoryBadge from '../components/CategoryBadge'
import ImageThumb from '../components/ImageThumb'
import StatusBadge from '../components/StatusBadge'
import { deleteImage, signedUrls } from '../lib/images'
import { supabase } from '../lib/supabase'

export default function MyUseCases() {
  const { user, profile } = useAuth()
  const [useCases, setUseCases] = useState(null)
  const [error, setError] = useState('')
  const [imageUrls, setImageUrls] = useState({})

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
        signedUrls(data.map((u) => u.image_path)).then(setImageUrls).catch(() => {})
      })
  }, [user.id])

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setError('')
    // Delete the screenshot file first. The database cannot delete storage files itself.
    try {
      await deleteImage(useCase.image_path)
    } catch (e) {
      setError('Could not delete the screenshot: ' + e.message)
      return
    }
    const { error } = await supabase.from('use_cases').delete().eq('id', useCase.id)
    if (error) {
      setError('Could not delete: ' + error.message)
      return
    }
    setUseCases((list) => list.filter((u) => u.id !== useCase.id))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">My use cases</h1>
          {profile?.full_name && (
            <p className="text-sm text-gray-600">
              {profile.full_name}
              {profile.departments?.name ? ` · ${profile.departments.name}` : ''}
            </p>
          )}
        </div>
        <Link to="/use-cases/new"
          className="rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700">
          + New use case
        </Link>
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      {useCases === null && !error && <p className="text-gray-500">Loading…</p>}

      {useCases?.length === 0 && (
        <p className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600">
          You haven't logged any use cases yet. Click <strong>New use case</strong> to add your first one.
        </p>
      )}

      {useCases?.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">AI tool</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 text-right font-medium">Hours saved / week</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {useCases.map((u) => (
                <tr key={u.id} className="align-top">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <ImageThumb url={imageUrls[u.image_path]} />
                      <div>
                        <div className="font-medium">{u.title}</div>
                        {u.manager_comment && (
                          <div className="mt-1 text-gray-600">
                            <span className="font-medium">Manager:</span> {u.manager_comment}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">{u.ai_tool}</td>
                  <td className="px-4 py-3"><CategoryBadge category={u.category} /></td>
                  <td className="px-4 py-3 text-right tabular-nums">{Number(u.hours_saved_per_week)}</td>
                  <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link to={`/use-cases/${u.id}/edit`} className="text-indigo-600 hover:underline">Edit</Link>
                    <button onClick={() => handleDelete(u)} className="ml-4 text-red-600 hover:underline">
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

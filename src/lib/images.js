import { imagePath } from './imageRules'
import { supabase } from './supabase'

// Screenshots live in the PRIVATE bucket "use-case-images".
// Who may upload, view or delete is decided by the storage policies in the database.
const bucket = () => supabase.storage.from('use-case-images')

// How long a viewing link works: 1 hour.
const LINK_SECONDS = 60 * 60

// Uploads a new file and returns its path. Never overwrites an existing file.
export async function uploadImage(userId, useCaseId, file) {
  const path = imagePath(userId, useCaseId, file, crypto.randomUUID())
  const { error } = await bucket().upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw error
  return path
}

export async function deleteImage(path) {
  if (!path) return
  const { error } = await bucket().remove([path])
  if (error) throw error
}

// Temporary viewing links for several files at once: { path: url }.
// Supabase only gives a link for files this user is allowed to see.
export async function signedUrls(paths) {
  const wanted = [...new Set(paths.filter(Boolean))]
  if (wanted.length === 0) return {}
  const { data, error } = await bucket().createSignedUrls(wanted, LINK_SECONDS)
  if (error) throw error
  return Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]))
}

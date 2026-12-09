// The rules for a screenshot. The storage bucket enforces the same limits,
// so these checks only give a friendly message before uploading.

export const MAX_IMAGE_MB = 5
export const IMAGE_TYPES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

// Returns an error message, or '' when the file is fine.
export function checkImage(file) {
  if (!IMAGE_TYPES[file.type]) return 'The screenshot must be a PNG, JPEG or WebP image.'
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `The screenshot must be ${MAX_IMAGE_MB} MB or smaller.`
  return ''
}

// Where the file is stored: <author id>/<use case id>/<random name>.<ext>
// The storage policies read the first two folders to decide who may see it.
export function imagePath(userId, useCaseId, file, randomName) {
  return `${userId}/${useCaseId}/${randomName}.${IMAGE_TYPES[file.type]}`
}

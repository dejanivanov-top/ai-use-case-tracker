import { useEffect, useRef, useState } from 'react'
import { signedUrls } from './images'

// How often, and how many times, to look again for a category that is still on its way.
const RECHECK_EVERY_MS = 3000
const MAX_RECHECKS = 10 // 10 × 3 s = 30 seconds

// While a use case in the list is still "Categorizing…", returns a number that
// goes up every 3 seconds, for at most 30 seconds. Put it in the dependencies of
// the effect that loads the list, and the list reloads until every category is in.
export function useCategoryRecheck(useCases) {
  const [tick, setTick] = useState(0)
  const waiting = useCases?.some((u) => !u.category) ?? false

  useEffect(() => {
    if (!waiting) return
    let checks = 0
    const timer = setInterval(() => {
      checks += 1
      if (checks >= MAX_RECHECKS) clearInterval(timer)
      setTick((t) => t + 1)
    }, RECHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [waiting])

  return tick
}

// Viewing links for the screenshots in the list: { path: url }.
// Each file is asked for once, so reloading the list does not reload the thumbnails.
export function useImageUrls(useCases) {
  const [urls, setUrls] = useState({})
  const requested = useRef(new Set())

  useEffect(() => {
    const missing = [...new Set((useCases ?? [])
      .map((u) => u.image_path)
      .filter((path) => path && !requested.current.has(path)))]
    if (missing.length === 0) return
    missing.forEach((path) => requested.current.add(path))
    signedUrls(missing)
      .then((found) => setUrls((current) => ({ ...current, ...found })))
      // Let a later reload try these files again.
      .catch(() => missing.forEach((path) => requested.current.delete(path)))
  }, [useCases])

  return urls
}

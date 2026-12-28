// A small screenshot preview. Clicking it opens the full image in a new tab.
// url is a temporary signed link (see src/lib/images.js).
export default function ImageThumb({ url, size = 'h-16 w-24' }) {
  if (!url) return null
  return (
    <a href={url} target="_blank" rel="noreferrer" title="Open screenshot"
      className={`inline-block shrink-0 overflow-hidden border-2 border-line bg-soft hover:border-ink ${size}`}>
      <img src={url} alt="Screenshot" className="h-full w-full object-cover" />
    </a>
  )
}

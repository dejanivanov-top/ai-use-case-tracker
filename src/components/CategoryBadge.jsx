// The category is chosen by AI a few seconds after saving.
// Until it arrives, the use case shows "Categorizing…".
export default function CategoryBadge({ category }) {
  if (!category) {
    return <span className="inline-block whitespace-nowrap text-xs italic text-slate-400">Categorizing…</span>
  }
  return (
    <span className="inline-block whitespace-nowrap rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
      title="Chosen automatically by AI">
      {category}
    </span>
  )
}

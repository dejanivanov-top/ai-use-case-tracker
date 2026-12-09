// The category is chosen by AI a few seconds after saving.
// Until it arrives, the use case shows "Categorizing…".
export default function CategoryBadge({ category }) {
  if (!category) {
    return <span className="inline-block whitespace-nowrap text-xs italic text-gray-500">Categorizing…</span>
  }
  return (
    <span className="inline-block whitespace-nowrap rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
      title="Chosen automatically by AI">
      {category}
    </span>
  )
}

const COLORS = {
  Idea: 'bg-gray-100 text-gray-700',
  Testing: 'bg-amber-100 text-amber-800',
  'In use': 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-700',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${COLORS[status] ?? COLORS.Idea}`}>
      {status}
    </span>
  )
}

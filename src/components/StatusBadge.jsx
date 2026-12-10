const COLORS = {
  Idea: 'bg-slate-50 text-slate-700 ring-slate-300',
  Testing: 'bg-amber-50 text-amber-800 ring-amber-300',
  'In use': 'bg-emerald-50 text-emerald-800 ring-emerald-300',
  Rejected: 'bg-red-50 text-red-700 ring-red-300',
}

const DOTS = {
  Idea: 'bg-slate-400',
  Testing: 'bg-amber-500',
  'In use': 'bg-emerald-500',
  Rejected: 'bg-red-500',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${COLORS[status] ?? COLORS.Idea}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[status] ?? DOTS.Idea}`} />
      {status}
    </span>
  )
}

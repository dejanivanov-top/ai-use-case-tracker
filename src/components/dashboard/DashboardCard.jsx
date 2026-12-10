// Shared building blocks for dashboard cards (manager console look).

export default function DashboardCard({ title, subtitle, children, dark = false }) {
  return (
    <section
      className={`rounded-md border p-5 shadow-sm ${
        dark ? 'border-slate-800 bg-slate-950 text-white' : 'border-slate-300 bg-white'
      }`}
    >
      <h2 className={`text-xs font-semibold uppercase tracking-wider ${dark ? 'text-amber-400' : 'text-slate-700'}`}>
        {title}
      </h2>
      {subtitle && <p className={`mt-0.5 text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function BigNumber({ value, unit }) {
  return (
    <p className="text-4xl font-semibold tabular-nums tracking-tight">
      {value}
      {unit && <span className="ml-2 text-base font-normal opacity-60">{unit}</span>}
    </p>
  )
}

// rows: [{ label, value }]
export function RowsTable({ rows, labelHeader = '', valueLabel }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500">No data yet.</p>
  const max = Math.max(...rows.map((r) => r.value), 0)
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-[11px] uppercase tracking-wider text-slate-500">
        <tr className="border-b border-slate-200">
          <th className="pb-2 font-semibold">{labelHeader}</th>
          <th className="pb-2 text-right font-semibold">{valueLabel}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((r) => (
          <tr key={r.label}>
            <td className="py-2.5 pr-4">
              <div className="font-medium text-slate-800">{r.label}</div>
              {/* A small bar so the biggest values stand out. */}
              <div className="mt-1.5 h-1.5 rounded-sm bg-slate-100">
                <div className="h-1.5 rounded-sm bg-slate-800" style={{ width: max ? `${(r.value / max) * 100}%` : 0 }} />
              </div>
            </td>
            <td className="py-2.5 text-right align-top font-semibold tabular-nums text-slate-900">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

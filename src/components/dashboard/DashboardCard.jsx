// Shared building blocks for dashboard cards.

export default function DashboardCard({ title, subtitle, children }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5">
      <h2 className="font-semibold">{title}</h2>
      {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function BigNumber({ value, unit }) {
  return (
    <p className="text-4xl font-semibold tabular-nums">
      {value}
      {unit && <span className="ml-2 text-lg font-normal text-gray-500">{unit}</span>}
    </p>
  )
}

// rows: [{ label, value }]
export function RowsTable({ rows, labelHeader = '', valueLabel }) {
  if (rows.length === 0) return <p className="text-sm text-gray-500">No data yet.</p>
  const max = Math.max(...rows.map((r) => r.value), 0)
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-gray-500">
        <tr>
          <th className="pb-2 font-medium">{labelHeader}</th>
          <th className="pb-2 text-right font-medium">{valueLabel}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {rows.map((r) => (
          <tr key={r.label}>
            <td className="py-2 pr-4">
              <div>{r.label}</div>
              {/* A small bar so the biggest values stand out. */}
              <div className="mt-1 h-1.5 rounded bg-indigo-100">
                <div className="h-1.5 rounded bg-indigo-500" style={{ width: max ? `${(r.value / max) * 100}%` : 0 }} />
              </div>
            </td>
            <td className="py-2 text-right align-top tabular-nums">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

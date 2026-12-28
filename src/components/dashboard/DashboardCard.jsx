// Shared building blocks for the lower, dark part of the dashboard.

// One section: a heading that says what is counted, then the numbers.
export default function DashboardCard({ title, children }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

// A single number on a white tile. The label is text or a status stamp.
// Put one or more inside <div className="tiles">.
export function NumberTile({ value, children }) {
  return (
    <div className="tile">
      <span className="tile-number">{value}</span>
      {children}
    </div>
  )
}

// A breakdown as bars. rows: [{ label, value }], largest first.
export function BarRows({ rows }) {
  const max = Math.max(...rows.map((r) => r.value), 0)
  return (
    <dl className="mt-3.5">
      {rows.map((r) => (
        <div key={r.label} className="bar-row">
          <dt>{r.label}</dt>
          <dd className="col-start-3 row-start-1 text-right text-xl font-bold tabular-nums">{r.value}</dd>
          <div className="bar col-start-2 row-start-1" aria-hidden="true" style={{ width: max ? `${(r.value / max) * 100}%` : 0 }} />
        </div>
      ))}
    </dl>
  )
}

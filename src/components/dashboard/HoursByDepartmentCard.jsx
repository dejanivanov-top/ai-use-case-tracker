import { hoursPerHole, MIN_HOLES } from '../../lib/holes'
import Holes from '../Holes'

// Hours saved per week by department, as punched holes.
// rows come from hoursByDepartment(): only use cases with status In use.
export default function HoursByDepartmentCard({ rows, largest }) {
  const perHole = hoursPerHole(largest)
  const columns = Math.max(MIN_HOLES, Math.ceil(largest / perHole))
  return (
    <section className="card hero-card">
      <h2 className="sr-only">Hours saved per week by department</h2>
      <dl>
        {rows.map((r) => (
          <div key={r.label} className="hero-row">
            <dt>{r.label}</dt>
            <dd className="col-start-3 row-start-1 text-right text-2xl font-bold tabular-nums">{r.value}</dd>
            <div className="col-start-2 row-start-1"><Holes hours={r.value / perHole} min={columns} /></div>
          </div>
        ))}
      </dl>
    </section>
  )
}

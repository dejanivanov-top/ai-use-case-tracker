import { useCasesPerStatus } from '../../lib/dashboard'
import StatusBadge from '../StatusBadge'
import DashboardCard, { NumberTile } from './DashboardCard'

export default function StatusCountCard({ useCases }) {
  return (
    <DashboardCard title={`${useCases.length} use case${useCases.length === 1 ? '' : 's'} by status`}>
      <div className="tiles">
        {useCasesPerStatus(useCases).map((r) => (
          <NumberTile key={r.label} value={r.value}><StatusBadge status={r.label} /></NumberTile>
        ))}
      </div>
    </DashboardCard>
  )
}

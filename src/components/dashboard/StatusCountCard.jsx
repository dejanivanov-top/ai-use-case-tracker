import { useCasesPerStatus } from '../../lib/dashboard'
import DashboardCard, { RowsTable } from './DashboardCard'

export default function StatusCountCard({ useCases }) {
  return (
    <DashboardCard title="Use cases per status" subtitle={`All ${useCases.length} use cases`}>
      <RowsTable rows={useCasesPerStatus(useCases)} labelHeader="Status" valueLabel="Use cases" />
    </DashboardCard>
  )
}

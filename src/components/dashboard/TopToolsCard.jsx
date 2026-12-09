import { mostUsedTools } from '../../lib/dashboard'
import DashboardCard, { RowsTable } from './DashboardCard'

export default function TopToolsCard({ useCases }) {
  return (
    <DashboardCard title="Most used AI tools" subtitle="Number of use cases per tool, all statuses">
      <RowsTable rows={mostUsedTools(useCases)} labelHeader="AI tool" valueLabel="Use cases" />
    </DashboardCard>
  )
}

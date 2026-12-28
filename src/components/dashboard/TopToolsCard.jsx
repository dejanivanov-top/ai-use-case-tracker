import { mostUsedTools } from '../../lib/dashboard'
import DashboardCard, { BarRows } from './DashboardCard'

export default function TopToolsCard({ useCases }) {
  return (
    <DashboardCard title="Most used AI tools">
      <BarRows rows={mostUsedTools(useCases)} />
    </DashboardCard>
  )
}

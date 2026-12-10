import { totalHoursSaved } from '../../lib/dashboard'
import DashboardCard, { BigNumber } from './DashboardCard'

export default function TotalHoursCard({ useCases }) {
  return (
    <DashboardCard dark title="Hours saved per week" subtitle="Only use cases with status In use">
      <BigNumber value={totalHoursSaved(useCases)} unit="hours / week" />
    </DashboardCard>
  )
}

import { hoursByDepartment } from '../../lib/dashboard'
import DashboardCard, { RowsTable } from './DashboardCard'

export default function HoursByDepartmentCard({ useCases, departments }) {
  return (
    <DashboardCard title="Hours saved per week by department" subtitle="Only use cases with status In use">
      <RowsTable rows={hoursByDepartment(useCases, departments)} labelHeader="Department" valueLabel="Hours / week" />
    </DashboardCard>
  )
}

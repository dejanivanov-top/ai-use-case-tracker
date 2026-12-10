import DashboardCard, { BigNumber } from './DashboardCard'

// A plain headline number on the dashboard.
export default function KpiCard({ title, subtitle, value, unit }) {
  return (
    <DashboardCard title={title} subtitle={subtitle}>
      <BigNumber value={value} unit={unit} />
    </DashboardCard>
  )
}

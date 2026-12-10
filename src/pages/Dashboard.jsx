import { useEffect, useState } from 'react'
import { ErrorMessage } from '../components/AuthCard'
import KpiCard from '../components/dashboard/KpiCard'
import PageHeader from '../components/PageHeader'
import { inUse } from '../lib/dashboard'
import HoursByDepartmentCard from '../components/dashboard/HoursByDepartmentCard'
import StatusCountCard from '../components/dashboard/StatusCountCard'
import TopToolsCard from '../components/dashboard/TopToolsCard'
import TotalHoursCard from '../components/dashboard/TotalHoursCard'
import { supabase } from '../lib/supabase'

// Manager only. Loads every use case once; each card calculates its own number.
// To add a card, follow .claude/skills/new-dashboard-card/SKILL.md
export default function Dashboard() {
  const [useCases, setUseCases] = useState(null)
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('use_cases').select('status, ai_tool, hours_saved_per_week, department:departments(name)'),
      supabase.from('departments').select('id, name').order('name'),
    ]).then(([uc, dep]) => {
      if (uc.error || dep.error) {
        setError((uc.error ?? dep.error).message)
        return
      }
      setUseCases(uc.data)
      setDepartments(dep.data)
    })
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Manager console" title="AI impact dashboard"
        description="Hours saved, adoption and tools across all departments." />
      <ErrorMessage>{error}</ErrorMessage>
      {useCases === null && !error && <p className="text-slate-500">Loading…</p>}
      {useCases && (
        <>
          {/* Headline numbers */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TotalHoursCard useCases={useCases} />
            <KpiCard title="Use cases logged" subtitle="All statuses" value={useCases.length} />
            <KpiCard title="In use" subtitle="Approved and running" value={inUse(useCases).length} />
            <KpiCard title="Adoption rate" subtitle="Share of use cases in use"
              value={useCases.length ? Math.round((inUse(useCases).length / useCases.length) * 100) : 0} unit="%" />
          </div>
          {/* Breakdowns */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <HoursByDepartmentCard useCases={useCases} departments={departments} />
            <StatusCountCard useCases={useCases} />
            <TopToolsCard useCases={useCases} />
          </div>
        </>
      )}
    </div>
  )
}

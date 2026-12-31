import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import ErrorMessage from '../components/ErrorMessage'
import HoursByDepartmentCard from '../components/dashboard/HoursByDepartmentCard'
import StatusCountCard from '../components/dashboard/StatusCountCard'
import TopToolsCard from '../components/dashboard/TopToolsCard'
import TotalHoursCard from '../components/dashboard/TotalHoursCard'
import { hoursByDepartment } from '../lib/dashboard'
import { recall, remember } from '../lib/pageCache'
import { supabase } from '../lib/supabase'

// Manager only. Loads every use case once; each card calculates its own number.
// To add a card, follow .claude/skills/new-dashboard-card/SKILL.md
export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(() => recall(user.id, 'dashboard'))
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
      const loaded = { useCases: uc.data, departments: dep.data }
      setData(loaded)
      remember(user.id, 'dashboard', loaded)
    })
  }, [user.id])

  if (error) return <div className="wrap py-6"><ErrorMessage>Could not load the dashboard: {error}</ErrorMessage></div>
  if (!data) return <DashboardLoading />

  const { useCases, departments } = data

  const byDepartment = hoursByDepartment(useCases, departments)
  const largest = byDepartment[0]?.value ?? 0 // sets how many hours one hole stands for

  return (
    <>
      <div className="wrap hero">
        <TotalHoursCard useCases={useCases} largest={largest} />
        <HoursByDepartmentCard rows={byDepartment} largest={largest} />
      </div>
      <div className="band">
        <div className="wrap band-cols">
          <StatusCountCard useCases={useCases} />
          <TopToolsCard useCases={useCases} />
        </div>
      </div>
    </>
  )
}

// The same shape as the real page, so nothing moves when the numbers arrive.
function DashboardLoading() {
  return (
    <>
      <div className="wrap hero loading" role="status">
        <span className="sr-only">Loading…</span>
        <div className="h-40" />
        <div className="card hero-card h-[42vh] motion-safe:animate-pulse" aria-hidden="true" />
      </div>
      <div className="band min-h-[30vh]" aria-hidden="true" />
    </>
  )
}

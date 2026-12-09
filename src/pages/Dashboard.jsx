import { useEffect, useState } from 'react'
import { ErrorMessage } from '../components/AuthCard'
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
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <ErrorMessage>{error}</ErrorMessage>
      {useCases === null && !error && <p className="text-gray-500">Loading…</p>}
      {useCases && (
        <>
          {/* Headline numbers */}
          <div className="grid gap-4 sm:grid-cols-2">
            <TotalHoursCard useCases={useCases} />
          </div>
          {/* Breakdowns */}
          <div className="grid gap-4 md:grid-cols-2">
            <HoursByDepartmentCard useCases={useCases} departments={departments} />
            <StatusCountCard useCases={useCases} />
            <TopToolsCard useCases={useCases} />
          </div>
        </>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import ErrorMessage from '../components/ErrorMessage'
import Loading from '../components/Loading'
import HoursByDepartmentCard from '../components/dashboard/HoursByDepartmentCard'
import StatusCountCard from '../components/dashboard/StatusCountCard'
import TopToolsCard from '../components/dashboard/TopToolsCard'
import TotalHoursCard from '../components/dashboard/TotalHoursCard'
import { hoursByDepartment } from '../lib/dashboard'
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

  if (error) return <div className="wrap py-6"><ErrorMessage>Could not load the dashboard: {error}</ErrorMessage></div>
  if (!useCases) return <Loading cards={2} />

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

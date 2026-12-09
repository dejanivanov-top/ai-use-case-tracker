// Calculations for the manager Dashboard.
// See .claude/skills/new-dashboard-card/SKILL.md for how to add a new one.

import { AI_TOOLS, STATUSES } from './constants.js'

// Only use cases with this status count toward hours saved.
export const IN_USE = 'In use'

export function inUse(useCases) {
  return useCases.filter((u) => u.status === IN_USE)
}

export function round1(n) {
  return Math.round(n * 10) / 10
}

export function hours(useCase) {
  return Number(useCase.hours_saved_per_week) || 0
}

// Total hours saved per week, counting only In use.
export function totalHoursSaved(useCases) {
  return round1(inUse(useCases).reduce((sum, u) => sum + hours(u), 0))
}

// Sort rows largest first; ties keep their original order.
function largestFirst(rows) {
  return [...rows].sort((a, b) => b.value - a.value)
}

// Number of use cases per status (every status, also 0).
export function useCasesPerStatus(useCases) {
  return largestFirst(
    STATUSES.map((status) => ({ label: status, value: useCases.filter((u) => u.status === status).length })),
  )
}

// Hours saved per week by department, counting only In use (every department, also 0).
export function hoursByDepartment(useCases, departments) {
  const active = inUse(useCases)
  return largestFirst(
    departments.map((d) => ({
      label: d.name,
      value: round1(active.filter((u) => u.department?.name === d.name).reduce((sum, u) => sum + hours(u), 0)),
    })),
  )
}

// Most used AI tools: number of use cases per tool (every tool, also 0).
export function mostUsedTools(useCases) {
  return largestFirst(
    AI_TOOLS.map((tool) => ({ label: tool, value: useCases.filter((u) => u.ai_tool === tool).length })),
  )
}

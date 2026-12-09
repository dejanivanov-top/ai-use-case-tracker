// Calculations for the manager Dashboard.
// See .claude/skills/new-dashboard-card/SKILL.md for how to add a new one.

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

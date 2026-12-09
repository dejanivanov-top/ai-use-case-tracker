// Run with: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hours, inUse, round1, totalHoursSaved, useCasesPerStatus } from './dashboard.js'

// Small made-up data set used by every test. Hours come back from Supabase as strings.
const sample = [
  { status: 'In use', ai_tool: 'Claude', hours_saved_per_week: '4', department: { name: 'Sales' } },
  { status: 'In use', ai_tool: 'ChatGPT', hours_saved_per_week: '2.5', department: { name: 'HR' } },
  { status: 'Testing', ai_tool: 'Claude', hours_saved_per_week: '10', department: { name: 'Sales' } },
  { status: 'Idea', ai_tool: 'Copilot', hours_saved_per_week: '3', department: { name: 'IT' } },
  { status: 'Rejected', ai_tool: 'Other', hours_saved_per_week: '7', department: { name: 'Finance' } },
]

test('inUse keeps only In use use cases', () => {
  assert.equal(inUse(sample).length, 2)
})

test('hours turns the string into a number', () => {
  assert.equal(hours(sample[1]), 2.5)
})

test('round1 rounds to one decimal', () => {
  assert.equal(round1(6.55555), 6.6)
})

test('totalHoursSaved sums In use only (ignores Testing 10, Idea 3, Rejected 7)', () => {
  assert.equal(totalHoursSaved(sample), 6.5)
  assert.equal(totalHoursSaved([]), 0)
})

test('useCasesPerStatus counts every status, largest first', () => {
  assert.deepEqual(useCasesPerStatus(sample), [
    { label: 'In use', value: 2 },
    { label: 'Idea', value: 1 },
    { label: 'Testing', value: 1 },
    { label: 'Rejected', value: 1 },
  ])
  assert.deepEqual(useCasesPerStatus([]).map((r) => r.value), [0, 0, 0, 0])
})

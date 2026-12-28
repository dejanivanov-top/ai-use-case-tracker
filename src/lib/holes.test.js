import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canvasWindow, holeFills, hoursPerHole, hoursText } from './holes.js'

test('holeFills gives one hole per hour and fills part of a hole for half hours', () => {
  assert.deepEqual(holeFills(2.5), [1, 1, 0.5, 0, 0, 0, 0, 0])
  assert.equal(holeFills(12).length, 12)
})

test('holeFills shows empty holes for 0 or nothing typed yet', () => {
  assert.deepEqual(holeFills(0), Array(8).fill(0))
  assert.deepEqual(holeFills(''), Array(8).fill(0))
  assert.deepEqual(holeFills('-3'), Array(8).fill(0))
})

test('holeFills shows 16 holes at most; above that only the number is shown', () => {
  assert.equal(holeFills(16).length, 16)
  assert.deepEqual(holeFills(17), [])
  assert.deepEqual(holeFills(100), [])
})

test('hoursPerHole stays at 1 up to 16 hours, then grows so 16 holes are enough', () => {
  assert.deepEqual([0, 16, 17, 40, 100, 161].map(hoursPerHole), [1, 1, 2, 5, 10, 20])
  assert.equal(hoursPerHole(5000), 500)
})

test('hoursText uses the right word for one hour', () => {
  assert.equal(hoursText('1'), '1 hour')
  assert.equal(hoursText('2.5'), '2.5 hours')
  assert.equal(hoursText(0), '0 hours')
})

test('canvasWindow draws at most two screens, also at the end of a very long page', () => {
  assert.deepEqual(canvasWindow(0, 800, 600), { top: 0, height: 600 })
  assert.deepEqual(canvasWindow(-50, 800, 5000), { top: 0, height: 1600 })
  assert.deepEqual(canvasWindow(5000, 800, 30000), { top: 4800, height: 1600 })
  assert.deepEqual(canvasWindow(29200, 800, 30000), { top: 28800, height: 1200 })
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { forget, forgetAll, recall, remember } from './pageCache.js'

test('a page is remembered per user', () => {
  remember('ana', 'review', [1])
  assert.deepEqual(recall('ana', 'review'), [1])
  assert.equal(recall('marko', 'review'), null)
})

test('one page, or everything, can be forgotten', () => {
  remember('ana', 'review', [1])
  remember('ana', 'mine', [2])
  forget('ana', 'review')
  assert.equal(recall('ana', 'review'), null)
  assert.deepEqual(recall('ana', 'mine'), [2])
  forgetAll()
  assert.equal(recall('ana', 'mine'), null)
})

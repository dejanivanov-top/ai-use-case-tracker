import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkImage, imagePath } from './imageRules.js'

const MB = 1024 * 1024

test('accepts PNG, JPEG and WebP up to 5 MB', () => {
  assert.equal(checkImage({ type: 'image/png', size: 1 * MB }), '')
  assert.equal(checkImage({ type: 'image/jpeg', size: 5 * MB }), '')
  assert.equal(checkImage({ type: 'image/webp', size: 10 }), '')
})

test('refuses other file types', () => {
  assert.match(checkImage({ type: 'image/gif', size: 10 }), /PNG, JPEG or WebP/)
  assert.match(checkImage({ type: 'application/pdf', size: 10 }), /PNG, JPEG or WebP/)
})

test('refuses files over 5 MB', () => {
  assert.match(checkImage({ type: 'image/png', size: 5 * MB + 1 }), /5 MB/)
})

test('stores the file in the author and use case folders', () => {
  assert.equal(imagePath('u1', 'c1', { type: 'image/jpeg' }, 'abc'), 'u1/c1/abc.jpg')
})

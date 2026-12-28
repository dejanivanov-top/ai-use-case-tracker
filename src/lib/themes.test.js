import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DEFAULT_THEME, readTheme, saveTheme, THEMES } from './themes.js'

function fakeStorage(start = {}) {
  const data = { ...start }
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v } }
}

test('a saved theme is remembered', () => {
  const storage = fakeStorage()
  saveTheme(storage, 'plum')
  assert.equal(readTheme(storage), 'plum')
})

test('nothing saved, or an unknown theme, gives the default', () => {
  assert.equal(readTheme(fakeStorage()), DEFAULT_THEME)
  assert.equal(readTheme(fakeStorage({ theme: 'neon' })), DEFAULT_THEME)
})

test('blocked browser storage never breaks the app', () => {
  const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.equal(readTheme(blocked), DEFAULT_THEME)
  assert.doesNotThrow(() => saveTheme(blocked, 'cyan'))
})

// Colours live in index.css. This reads them and checks that text stays readable.
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
function colours(id) {
  const block = css.match(new RegExp(`\\[data-theme='${id}'\\]\\s*{([^}]*)}`))[1]
  return Object.fromEntries([...block.matchAll(/--t-(\w+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]))
}
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test('text is readable in every theme (contrast 4.5 or more)', () => {
  assert.equal(THEMES.length, 3)
  const stamps = [...css.matchAll(/--color-stamp-\w+:\s*(#[0-9a-f]{6})/gi)].map((m) => m[1])
  assert.equal(stamps.length, 4)
  for (const { id, field } of THEMES) {
    const c = colours(id)
    assert.equal(c.field.toLowerCase(), field.toLowerCase())
    const pairs = [[c.ink, c.field], [c.ink, '#ffffff'], [c.ink, c.soft], [c.muted, '#ffffff'], [c.muted, c.soft], ['#ffffff', c.deep],
      ...stamps.flatMap((s) => [[s, '#ffffff'], [s, c.soft]])]
    for (const [a, b] of pairs) assert.ok(contrast(a, b) >= 4.5, `${id}: ${a} on ${b} is ${contrast(a, b).toFixed(2)}`)
  }
})

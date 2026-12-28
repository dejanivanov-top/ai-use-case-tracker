// Sends a wave through the hole background, starting at the middle of an element.
export function startWave(element) {
  const r = element.getBoundingClientRect()
  window.dispatchEvent(new CustomEvent('hole-wave', { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }))
}

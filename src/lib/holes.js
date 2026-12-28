// The punched holes: one hole is one hour saved.

export const MIN_HOLES = 8
export const MAX_HOLES = 16

// How full each hole is, from 0 to 1. Half an hour fills half a hole.
// Above MAX_HOLES hours there are no holes: the page shows only the number.
export function holeFills(hours, min = MIN_HOLES) {
  const h = Math.max(0, Number(hours) || 0)
  if (h > MAX_HOLES) return []
  return Array.from({ length: Math.max(min, Math.ceil(h)) }, (_, i) => Math.max(0, Math.min(1, h - i)))
}

// How many hours one hole stands for when the largest value must fit in MAX_HOLES holes:
// 1, 2, 5, 10, 20, 50, 100…
export function hoursPerHole(largest) {
  for (let size = 1; ; size *= 10) {
    for (const step of [1, 2, 5]) {
      if (largest <= step * size * MAX_HOLES) return step * size
    }
  }
}

export function hoursText(hours) {
  const h = Number(hours) || 0
  return `${h} ${h === 1 ? 'hour' : 'hours'}`
}

// The hole background only draws the part of the page near the screen, because
// browsers refuse very tall canvases. It moves along one screen at a time.
export function canvasWindow(scrolled, viewHeight, pageHeight) {
  const top = Math.min(
    Math.max(0, Math.floor(scrolled / viewHeight) * viewHeight),
    Math.max(0, Math.floor((pageHeight - 1) / viewHeight) * viewHeight),
  )
  return { top, height: Math.min(2 * viewHeight, pageHeight - top) }
}

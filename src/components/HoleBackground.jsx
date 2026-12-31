import { useEffect, useRef } from 'react'
import { canvasWindow } from '../lib/holes'

const REACH = 130 // how far from the mouse holes fill up, in pixels
const WAVE_SPEED = 1.4 // pixels per millisecond

// The sheet of holes behind every page. Holes near the mouse fill with the accent
// colour and fade again; startWave() sends a wave through them.
// Elements with data-clear keep a clear area around them, so text stays readable.
// Nothing is drawn while nothing moves.
export default function HoleBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const main = canvas.closest('main')
    const ctx = canvas.getContext('2d')
    const rings = document.createElement('canvas') // the empty holes, drawn once per layout
    const moving = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')

    let holes = [] // { x, y, fill } in page coordinates
    let cell = 22
    let top = 0
    let accent = ''
    let mouse = null
    let wave = null
    let frame = 0
    let pendingLayout = 0

    function layout() {
      pendingLayout = 0
      const box = main.getBoundingClientRect()
      const width = main.clientWidth
      const area = canvasWindow(-box.top, window.innerHeight, main.clientHeight)
      const scale = window.devicePixelRatio || 1
      top = area.top
      cell = width < 900 ? 17 : 22.4
      canvas.style.top = `${top}px`
      canvas.style.height = `${area.height}px`
      for (const c of [canvas, rings]) {
        c.width = Math.round(width * scale)
        c.height = Math.round(area.height * scale)
      }

      const clear = [...main.querySelectorAll('[data-clear]')].map((el) => {
        const r = el.getBoundingClientRect()
        return { left: r.left - box.left - 10, right: r.right - box.left + 10, top: r.top - box.top - 8, bottom: r.bottom - box.top + 8 }
      })
      holes = []
      for (let j = Math.floor(top / cell); j * cell < top + area.height; j++) {
        for (let x = 4; x < width + cell; x += cell) {
          const y = (j + 0.6) * cell
          if (!clear.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) holes.push({ x, y, fill: 0 })
        }
      }

      const colors = getComputedStyle(document.documentElement)
      accent = colors.getPropertyValue('--t-accent')
      const pen = rings.getContext('2d')
      pen.setTransform(scale, 0, 0, scale, 0, -top * scale)
      pen.globalAlpha = 0.2
      pen.strokeStyle = colors.getPropertyValue('--t-ink')
      pen.lineWidth = 1.6
      pen.beginPath()
      for (const h of holes) {
        pen.moveTo(h.x + cell * 0.33, h.y)
        pen.arc(h.x, h.y, cell * 0.33, 0, Math.PI * 2)
      }
      pen.stroke()
      ctx.setTransform(scale, 0, 0, scale, 0, -top * scale)
      cancelAnimationFrame(frame)
      draw(performance.now())
    }

    function draw(now) {
      frame = 0
      const radius = wave ? (now - wave.start) * WAVE_SPEED : 0
      if (wave && radius > Math.hypot(canvas.clientWidth, canvas.clientHeight)) wave = null

      let busy = Boolean(wave)
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (canvas.width && canvas.height) ctx.drawImage(rings, 0, 0)
      ctx.restore()
      ctx.fillStyle = accent
      ctx.beginPath()
      for (const h of holes) {
        let goal = 0
        if (mouse) goal = Math.max(goal, 1 - Math.hypot(h.x - mouse.x, h.y - mouse.y) / REACH)
        if (wave) goal = Math.max(goal, 1 - Math.abs(Math.hypot(h.x - wave.x, h.y - wave.y) - radius) / 90)
        const change = goal - h.fill
        if (Math.abs(change) > 0.005) {
          h.fill += change * (change > 0 ? 0.25 : 0.07)
          busy = true
        }
        if (h.fill > 0.03) {
          ctx.moveTo(h.x + cell * 0.4 * h.fill, h.y)
          ctx.arc(h.x, h.y, cell * 0.4 * h.fill, 0, Math.PI * 2)
        }
      }
      ctx.fill()
      if (busy) frame = requestAnimationFrame(draw)
    }

    const wake = () => { frame ||= requestAnimationFrame(draw) }
    const askLayout = () => { pendingLayout ||= requestAnimationFrame(layout) }

    function onMove(e) {
      if (e.pointerType !== 'mouse' || !moving.matches) return
      const box = main.getBoundingClientRect()
      mouse = { x: e.clientX - box.left, y: e.clientY - box.top }
      wake()
    }
    function onLeave() {
      mouse = null
      wake()
    }
    function onWave(e) {
      if (!moving.matches) return
      const box = main.getBoundingClientRect()
      wave = { x: e.detail.x - box.left, y: e.detail.y - box.top, start: performance.now() }
      wake()
    }
    function onScroll() {
      const area = canvasWindow(-main.getBoundingClientRect().top, window.innerHeight, main.clientHeight)
      if (area.top !== top) askLayout()
    }

    const sizes = new ResizeObserver(askLayout)
    sizes.observe(main)
    const content = new MutationObserver(askLayout)
    content.observe(main, { childList: true, subtree: true, characterData: true })
    const theme = new MutationObserver(askLayout)
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    document.fonts?.ready.then(askLayout)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', askLayout)
    window.addEventListener('hole-wave', onWave)
    document.documentElement.addEventListener('mouseleave', onLeave)
    layout()

    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(pendingLayout)
      sizes.disconnect()
      content.disconnect()
      theme.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', askLayout)
      window.removeEventListener('hole-wave', onWave)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  // The frame cuts the canvas off, so a canvas still sized for the previous page never adds a scrollbar.
  return (
    <div aria-hidden="true" className="hole-background pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-x-0 top-0 w-full" />
    </div>
  )
}

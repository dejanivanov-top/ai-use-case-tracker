import { useEffect, useRef, useState } from 'react'
import { startWave } from '../lib/wave'

const STAMP_MS = 1250 // stamp, then the card slides back into the clock

// The Log in and Sign up pages: a time clock that feeds out the form as a paper card.
// Set clockedIn after a successful login: the card is stamped, then onDone runs.
export default function PunchClock({ headline, clockedIn, onDone, children }) {
  const clock = useRef(null)
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone })

  useEffect(() => {
    if (!clockedIn) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!still) startWave(clock.current)
    const timer = setTimeout(() => done.current(), still ? 0 : STAMP_MS)
    return () => clearTimeout(timer)
  }, [clockedIn])

  return (
    <div className="wrap clock-page">
      <div data-clear className="justify-self-start">
        <h1>{headline}</h1>
        <p className="lead hidden max-w-[32ch] min-[961px]:block">Log how you use AI at work, and see the hours add up.</p>
      </div>
      <div className="clock" ref={clock}>
        <div className="clock-box">
          <Time />
          <span className="clock-lamp" aria-hidden="true" />
          <span className="clock-slot" aria-hidden="true" />
        </div>
        <div className="clock-feed">
          <div className={clockedIn ? 'clock-paper leaving' : 'clock-paper'}>
            {children}
            {clockedIn && <div className="clocked-in" role="status">Clocked in</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

function Time() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  const hand = (degrees) => `rotate(${degrees} 50 50)`

  return (
    <>
      <svg viewBox="0 0 100 100" className="h-19 w-19 flex-none" aria-hidden="true">
        <circle cx="50" cy="50" r="48" fill="#fff" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx="50" cy="12" r="3" className="fill-deep" transform={hand(i * 30)} />
        ))}
        <g className="stroke-deep" strokeLinecap="round">
          <line x1="50" y1="50" x2="50" y2="28" strokeWidth="7" transform={hand(now.getHours() * 30 + now.getMinutes() / 2)} />
          <line x1="50" y1="50" x2="50" y2="18" strokeWidth="5" transform={hand(now.getMinutes() * 6)} />
        </g>
        <line x1="50" y1="56" x2="50" y2="16" strokeWidth="2.5" className="stroke-accent" transform={hand(now.getSeconds() * 6)} />
      </svg>
      <div>
        <div className="text-[1.6rem] font-bold leading-none">{now.toTimeString().slice(0, 5)}</div>
        <div className="mt-1">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      </div>
    </>
  )
}

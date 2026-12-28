import { holeFills } from '../lib/holes'

// Hours saved per week: type a number, or click the holes.
// The holes do the same as the number field, so the keyboard and screen readers skip them.
export default function HoursField({ value, onChange }) {
  const fills = holeFills(value)
  return (
    <div>
      <label htmlFor="hours" className="label">Hours saved per week</label>
      <div className="mt-1.5 flex flex-wrap items-center gap-4">
        <input id="hours" type="number" required min="0" step="0.5" className="input mt-0! w-26! text-2xl font-bold!"
          value={value} onChange={(e) => onChange(e.target.value)} />
        <div className="holes [--size:28px]" aria-hidden="true">
          {fills.map((fill, i) => (
            <button key={i} type="button" tabIndex={-1} className={fill > 0 ? 'hole punched' : 'hole'}
              style={{ '--fill': `${fill * 100}%` }}
              // Clicking the last punched hole again takes it away.
              onClick={() => onChange(String(Number(value) === i + 1 ? i : i + 1))} />
          ))}
        </div>
      </div>
      <p className="hint mt-1.5">Type a number or punch the holes.</p>
    </div>
  )
}

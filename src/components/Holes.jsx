import { holeFills } from '../lib/holes'

// Punched holes for a number of hours. Decoration only: always write the number next to it.
export default function Holes({ hours, min }) {
  const fills = holeFills(hours, min)
  if (fills.length === 0) return null
  return (
    <div className="holes" aria-hidden="true">
      {fills.map((fill, i) => <Hole key={i} fill={fill} />)}
    </div>
  )
}

function Hole({ fill }) {
  return <span className={fill > 0 ? 'hole punched' : 'hole'} style={{ '--fill': `${fill * 100}%` }} />
}

import { STATUS_COLORS } from '../lib/constants'

// The status, stamped on the card.
export default function StatusBadge({ status }) {
  return <span className={`stamp ${STATUS_COLORS[status] ?? STATUS_COLORS.Idea}`}>{status}</span>
}

import { inUse, totalHoursSaved } from '../../lib/dashboard'
import { hoursPerHole, hoursText } from '../../lib/holes'

// The headline of the dashboard. It also explains the holes next to it.
export default function TotalHoursCard({ useCases, largest }) {
  const live = inUse(useCases).length
  return (
    <div data-clear className="w-fit">
      <h1>AI saves us {hoursText(totalHoursSaved(useCases))} every week</h1>
      <p className="lead max-w-[34ch]">
        One hole is {hoursPerHole(largest) === 1 ? 'one hour' : hoursText(hoursPerHole(largest))}. Only the {live} use case{live === 1 ? '' : 's'} in use count{live === 1 ? 's' : ''}.
      </p>
    </div>
  )
}

// Empty cards that hold the place while the data loads.
// Set underHeading when the page heading is already there, so the cards sit where the real ones will.
export default function Loading({ cards = 1, underHeading = false }) {
  return (
    <div className={underHeading ? 'wrap loading' : 'wrap loading pt-6'} role="status">
      <span className="sr-only">Loading…</span>
      <div className="card-grid" aria-hidden="true">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="card use-case gap-4 motion-safe:animate-pulse">
            <div className="h-6 w-3/4 bg-soft" />
            <div className="h-4 w-1/2 bg-soft" />
            <div className="mt-auto h-8 w-24 bg-soft" />
          </div>
        ))}
      </div>
    </div>
  )
}

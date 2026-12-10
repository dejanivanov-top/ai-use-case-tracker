// The app's mark: three rising bars in a navy square.
export default function Logo({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="currentColor" />
      <rect x="8" y="17" width="4" height="7" rx="1" fill="#87a5dc" />
      <rect x="14" y="12" width="4" height="12" rx="1" fill="#b6c9ec" />
      <rect x="20" y="8" width="4" height="16" rx="1" fill="#ffffff" />
    </svg>
  )
}

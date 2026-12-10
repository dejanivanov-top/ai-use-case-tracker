import Logo from './Logo'

// Shared look for the login and sign-up forms: a brand panel next to the form.
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="mx-auto my-4 grid max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-brand-900/10 md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-10 text-white md:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <div className="relative flex items-center gap-2.5">
          <Logo className="h-9 w-9 text-white/15" />
          <span className="text-sm font-semibold tracking-tight">AI Use-Case Tracker</span>
        </div>
        <div className="relative">
          <h2 className="text-2xl font-semibold leading-snug tracking-tight">
            Measure the impact of AI across your organisation.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-brand-100">
            <li className="flex gap-3"><Check />Log every way your team uses AI</li>
            <li className="flex gap-3"><Check />Managers review and approve each use case</li>
            <li className="flex gap-3"><Check />See hours saved by department and tool</li>
          </ul>
        </div>
        <p className="relative text-xs text-brand-200">Internal tool · Sign in with your work email</p>
      </div>
      <div className="p-8 sm:p-10">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-white" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
    </svg>
  )
}

export const inputClass =
  'mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20'

export const buttonClass =
  'w-full rounded-md bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:opacity-50'

export const secondaryButtonClass =
  'rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50'

export const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-slate-600'

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p>
  )
}

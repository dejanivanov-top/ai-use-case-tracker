// Shared look for the login and sign-up forms.
export default function AuthCard({ title, children }) {
  return (
    <div className="mx-auto max-w-sm rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h1 className="mb-6 text-xl font-semibold">{title}</h1>
      {children}
    </div>
  )
}

export const inputClass =
  'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'

export const buttonClass =
  'w-full rounded bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50'

export function ErrorMessage({ children }) {
  if (!children) return null
  return <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p>
}

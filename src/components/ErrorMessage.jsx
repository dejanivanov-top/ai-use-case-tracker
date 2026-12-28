export default function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="border-l-4 border-stamp-rejected bg-white px-3 py-2 font-medium text-stamp-rejected [overflow-wrap:anywhere]">
      {children}
    </p>
  )
}

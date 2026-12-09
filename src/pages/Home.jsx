import { useAuth } from '../auth/AuthProvider'

// Placeholder until the "My use cases" page is built on feature/use-case-form.
export default function Home() {
  const { profile } = useAuth()

  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}</h1>
      <p className="text-gray-600">
        You are logged in
        {profile?.departments?.name ? ` as part of ${profile.departments.name}` : ''}.
        Your use cases will appear here soon.
      </p>
    </div>
  )
}

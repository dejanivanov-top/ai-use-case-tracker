import { createContext, useContext, useEffect, useState } from 'react'
import { forgetAll } from '../lib/pageCache'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

// Keeps track of who is logged in, and loads their profile (name, department, role).
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id
  useEffect(() => {
    // Forget the previous user's profile straight away, so their role never carries over.
    setProfile(null)
    setProfileError('')
    if (!userId) {
      forgetAll()
      return
    }
    // Ignore a slow answer for a user who is no longer logged in.
    let ignore = false
    supabase
      .from('profiles')
      .select('id, full_name, role, department_id, departments(name)')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (ignore) return
        if (error) setProfileError(error.message)
        else setProfile(data)
      })
    return () => { ignore = true }
  }, [userId])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    profileError,
    isManager: profile?.role === 'manager',
    loading,
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

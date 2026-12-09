import { createClient } from '@supabase/supabase-js'

// Both values come from .env.local (on your computer) or Netlify's settings.
// This is the public (publishable/anon) key. The service_role key must never be used here.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill them in.',
  )
}

export const supabase = createClient(url, key)

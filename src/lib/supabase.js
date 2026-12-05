import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// False until both values are set in .env.local (locally) or in Vercel's Environment Variables.
export const isConfigured = Boolean(url && key)

export const supabase = isConfigured ? createClient(url, key) : null

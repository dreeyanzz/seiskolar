// Supabase client for the SEIskolar interactive prototype.
// Uses Vite environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY).
// When env vars are missing (e.g. a static build without Supabase configured), `supabase`
// stays null and StoreContext reports a clear, actionable setup notice rather than crashing.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null

// Translates raw Supabase / Postgres / network error messages into short, straightforward
// messages for toast banners and inline form alerts.
export function friendlyError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  const raw =
    typeof err === 'string'
      ? err
      : err &&
          typeof err === 'object' &&
          'message' in err &&
          typeof err.message === 'string'
        ? err.message
        : ''
  if (!raw) return fallback
  const lower = raw.toLowerCase()
  if (lower.includes('invalid login credentials')) return 'Wrong email or password.'
  if (lower.includes('email not confirmed')) return 'Your email is not confirmed yet.'
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to perform this action.'
  }
  if (lower.includes('duplicate key') || lower.includes('already exists')) {
    return 'That record already exists. Check the email or code and try again.'
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Cannot reach the database. Check your internet connection and retry.'
  }
  return raw
}

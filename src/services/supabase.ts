import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { getDemoClient, isDemo } from '../demo/session'

let supabaseClient: SupabaseClient | null = null

function connect(auth?: { persistSession: boolean; autoRefreshToken: boolean }): SupabaseClient {
  const demo = getDemoClient()
  if (demo) return demo
  // Failing here is better than a demo visitor reaching the real database.
  if (isDemo()) throw new Error('The demo was not started before the app loaded')

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return createClient(supabaseUrl, supabaseAnonKey, auth && { auth })
}

/** One shared client, so there is a single login state in the page. */
export function getSupabaseClient(): SupabaseClient {
  supabaseClient ??= connect()
  return supabaseClient
}

export const supabase = getSupabaseClient()

/** A second client that forgets its login, for checking a current password. */
export const createTemporaryClient = () => connect({ persistSession: false, autoRefreshToken: false })

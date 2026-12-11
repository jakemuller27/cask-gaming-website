import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const hasValidConfig =
  typeof supabaseUrl === 'string' &&
  /^https?:\/\/.+/i.test(supabaseUrl.trim()) &&
  typeof supabaseKey === 'string' &&
  supabaseKey.trim().length > 0

let client = null

if (hasValidConfig) {
  try {
    client = createClient(supabaseUrl.trim(), supabaseKey.trim(), {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  } catch {
    client = null
  }
}

export const supabase = client
export const supabaseConfigError = client ? null : 'Config missing'

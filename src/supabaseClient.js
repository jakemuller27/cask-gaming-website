import { createClient } from '@supabase/supabase-js'

const envUrl = import.meta.env.VITE_SUPABASE_URL
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const hasEnvConfig =
  typeof envUrl === 'string' &&
  /^https?:\/\/.+/i.test(envUrl.trim()) &&
  typeof envKey === 'string' &&
  envKey.trim().length > 0

function readSessionFallback(key) {
  try {
    if (typeof sessionStorage === 'undefined') return ''
    return sessionStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function isPublishableKey(key) {
  if (typeof key !== 'string') return false
  const trimmed = key.trim()
  if (!trimmed || trimmed.length > 1024) return false
  const lower = trimmed.toLowerCase()
  if (lower.startsWith('sb_secret_') || lower.includes('service_role')) return false
  return true
}

const supabaseUrl = (hasEnvConfig ? envUrl : readSessionFallback('VITE_SUPABASE_URL')).trim()
const supabaseKey = (hasEnvConfig ? envKey : readSessionFallback('VITE_SUPABASE_ANON_KEY')).trim()

const hasValidConfig =
  /^https?:\/\/.+/i.test(supabaseUrl) &&
  isPublishableKey(supabaseKey)

let client = null

if (hasValidConfig) {
  try {
    client = createClient(supabaseUrl, supabaseKey, {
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

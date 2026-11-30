/* Shared guestbook client.
 *
 * Talks to a Supabase project through its REST API with the PUBLIC key only.
 * No extra dependency is needed. Row Level Security (see supabase/schema.sql)
 * decides what the public key may do: read visible wishes and insert new ones.
 */

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '')
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

export const isGuestbookConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY)

if (import.meta.env.DEV && !isGuestbookConfigured) {
  console.warn(
    '[guestbook] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set. ' +
      'Copy .env.example to .env, fill both values, then restart `npm run dev`.'
  )
}

export const NAME_MAX = 60
export const MESSAGE_MAX = 400
export const MESSAGE_MIN = 3

const ENDPOINT = `${SUPABASE_URL}/rest/v1/guestbook_wishes`
const COLUMNS = 'id,guest_name,attendance,event,message,created_at'

function buildHeaders(extra = {}) {
  const headers = {
    apikey: SUPABASE_KEY,
    'Content-Type': 'application/json',
    ...extra,
  }

  // Legacy anon keys are JWTs and are sent as a bearer token. The newer
  // "publishable" keys (sb_publishable_...) must only be sent as `apikey`.
  if (SUPABASE_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`
  }

  return headers
}

/* Characters that are never useful in a name or wish: control characters,
   zero-width characters and bidirectional overrides (used to spoof text). */
const UNSAFE_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g

export function cleanName(value) {
  return String(value ?? '')
    .normalize('NFC')
    .replace(UNSAFE_CHARACTERS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
}

export function cleanMessage(value) {
  return String(value ?? '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(UNSAFE_CHARACTERS, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MESSAGE_MAX)
}

async function parseResponse(response) {
  if (!response.ok) {
    throw new Error(`Guestbook request failed (${response.status})`)
  }

  return response.json()
}

export async function fetchWishes({ signal, limit = 100 } = {}) {
  const query = `select=${COLUMNS}&order=created_at.desc&limit=${limit}`
  const response = await fetch(`${ENDPOINT}?${query}`, {
    headers: buildHeaders(),
    signal,
  })

  return parseResponse(response)
}

export async function createWish({ guestName, attendance, message }) {
  const response = await fetch(`${ENDPOINT}?select=${COLUMNS}`, {
    method: 'POST',
    headers: buildHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify({
      guest_name: guestName,
      attendance,
      event: 'reception',
      message,
    }),
  })

  const rows = await parseResponse(response)
  return rows[0]
}

// DeadlineBuddy: sync-timetables Edge Function
//
// Reads each section's Google Calendar (the secret iCal link one student connected),
// keeps ONLY that section's class sessions, and saves them to class_sessions.
// Everything else on the volunteer's calendar (personal events, meetings, hearings,
// other sections' classes) is thrown away here and never stored.
//
// Called two ways:
//   1. From the app, right after a student connects a link or taps Refresh
//      (Authorization: Bearer <student's login token>) -> syncs only that student's section
//   2. By pg_cron every few hours (header x-cron-secret: <CRON_SECRET>) -> syncs every section
//
// Self-contained on purpose (no imports), so it can be pasted into the Supabase dashboard editor.

// ---------------------------------------------------------------------------
// 1. Reading a .ics calendar file
// ---------------------------------------------------------------------------

type IcsProp = { name: string; params: Record<string, string>; value: string }
type IcsEvent = Record<string, IcsProp>
export type CalendarEvent = {
  uid: string
  summary: string
  start: Date
  end: Date | null
  location: string
  cancelled: boolean
  repeating: boolean
}

// Long lines in .ics files are folded onto the next line, which starts with a space or tab
function unfold(text: string): string[] {
  const out: string[] = []
  for (const line of text.split(/\r?\n/)) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && out.length) out[out.length - 1] += line.slice(1)
    else if (line) out.push(line)
  }
  return out
}

function parseLine(line: string): IcsProp | null {
  // The value starts at the first colon that isn't inside a quoted parameter
  let inQuotes = false
  let colon = -1
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') inQuotes = !inQuotes
    else if (ch === ':' && !inQuotes) {
      colon = i
      break
    }
  }
  if (colon < 0) return null
  const [rawName, ...rawParams] = line.slice(0, colon).split(';')
  const params: Record<string, string> = {}
  for (const p of rawParams) {
    const eq = p.indexOf('=')
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '')
  }
  return { name: rawName.toUpperCase(), params, value: line.slice(colon + 1) }
}

const unescapeText = (s: string) =>
  s.replace(/\\(n|N|,|;|\\)/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c))

// How far a time zone is ahead of UTC at a given moment, in milliseconds
function zoneOffset(timeZone: string, at: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(at))
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - Math.floor(at / 1000) * 1000
}

const INDIA = 'Asia/Kolkata'

// DTSTART / DTEND -> Date. Times with no zone are taken as India time. All-day dates return null.
function parseIcsDate(prop: IcsProp | undefined): Date | null {
  if (!prop) return null
  const m = prop.value.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/)
  if (!m || prop.params.VALUE === 'DATE' || m[4] === undefined) return null
  const [, y, mo, d, h, mi, s, z] = m
  const wall = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)
  if (z) return new Date(wall)
  let tz = prop.params.TZID || INDIA
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
  } catch {
    tz = INDIA
  }
  // Two passes so times right next to a daylight-saving change still land correctly
  let utc = wall - zoneOffset(tz, wall)
  utc = wall - zoneOffset(tz, utc)
  return new Date(utc)
}

export function parseIcs(text: string): { events: CalendarEvent[]; skippedRepeating: number } {
  const events: CalendarEvent[] = []
  let skippedRepeating = 0
  let current: IcsEvent | null = null
  let nested = 0 // inside a VALARM etc. within the event
  for (const line of unfold(text)) {
    const upper = line.toUpperCase()
    if (upper === 'BEGIN:VEVENT') {
      current = {}
      nested = 0
      continue
    }
    if (!current) continue
    if (upper.startsWith('BEGIN:')) {
      nested++
      continue
    }
    if (upper.startsWith('END:') && nested > 0) {
      nested--
      continue
    }
    if (upper === 'END:VEVENT') {
      const ev = current
      current = null
      const start = parseIcsDate(ev.DTSTART)
      if (!ev.UID || !start) continue
      const repeating = Boolean(ev.RRULE)
      if (repeating) {
        // A repeating series. Institute class invites are one event per session, so these are rare;
        // they're counted and reported rather than guessed at.
        skippedRepeating++
        continue
      }
      // A changed copy of one occurrence of a repeating event has its own RECURRENCE-ID
      const uid = ev['RECURRENCE-ID'] ? `${ev.UID.value}|${ev['RECURRENCE-ID'].value}` : ev.UID.value
      events.push({
        uid,
        summary: unescapeText(ev.SUMMARY?.value ?? '').trim(),
        start,
        end: parseIcsDate(ev.DTEND),
        location: unescapeText(ev.LOCATION?.value ?? '').trim(),
        cancelled: (ev.STATUS?.value ?? '').toUpperCase() === 'CANCELLED',
        repeating,
      })
      continue
    }
    if (nested > 0) continue
    const prop = parseLine(line)
    if (prop && !(prop.name in current)) current[prop.name] = prop
  }
  return { events, skippedRepeating }
}

// ---------------------------------------------------------------------------
// 2. Picking out one section's classes
// ---------------------------------------------------------------------------

export type ClassSession = {
  uid: string
  course_code: string | null
  session_no: number | null
  faculty: string | null
  room: string | null
  title: string
  starts_at: string
  ends_at: string | null
}

// "Session No: 20 - IS(D)-RPR-(CR B1)"
const SESSION_RE = /^\s*session\s*(?:no\.?|number|#)?\s*[:.]?\s*(\d+)\s*[-–—:]\s*(.+?)\s*$/i
// "IS(D)-RPR-(CR B1)" -> course IS, section D, faculty RPR, room CR B1
const DETAIL_RE =
  /^([A-Za-z][A-Za-z0-9&]*)\s*(?:\(\s*([A-Za-z0-9]+)\s*\))?\s*(?:[-–—]\s*([^()\-–—]+?))?\s*(?:[-–—]\s*\(\s*([^)]+?)\s*\))?\s*$/

export function parseClassTitle(summary: string) {
  const m = summary.match(SESSION_RE)
  if (!m) return null
  const sessionNo = Number(m[1])
  const rest = m[2]
  const d = rest.match(DETAIL_RE)
  if (!d) {
    const code = rest.match(/^[A-Za-z][A-Za-z0-9&]*/)?.[0] ?? null
    return { sessionNo, code: code?.toUpperCase() ?? null, section: null, faculty: null, room: null }
  }
  return {
    sessionNo,
    code: d[1].toUpperCase(),
    section: d[2]?.toUpperCase() ?? null,
    faculty: d[3]?.trim() || null,
    room: d[4]?.trim() || null,
  }
}

const DAY = 24 * 60 * 60 * 1000

// Keeps only class sessions for this section, from a week ago to six months ahead.
// section '' = a programme with a single section: every "Session No" event counts.
export function sectionClasses(events: CalendarEvent[], section: string, now = Date.now()): ClassSession[] {
  const want = section.trim().toUpperCase()
  const from = now - 7 * DAY
  const to = now + 180 * DAY
  const seen = new Set<string>()
  const out: ClassSession[] = []
  for (const ev of events) {
    if (ev.cancelled || seen.has(ev.uid)) continue
    const t = ev.start.getTime()
    if (t < from || t > to) continue
    const info = parseClassTitle(ev.summary)
    if (!info) continue // not a class: personal events, meetings, hearings...
    if (want && info.section !== want) continue // another section's class (or no section shown)
    seen.add(ev.uid)
    out.push({
      uid: ev.uid,
      course_code: info.code,
      session_no: info.sessionNo,
      faculty: info.faculty,
      room: info.room || ev.location || null,
      title: ev.summary,
      starts_at: ev.start.toISOString(),
      ends_at: ev.end ? ev.end.toISOString() : null,
    })
  }
  return out.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
}

// ---------------------------------------------------------------------------
// 3. The function itself
// ---------------------------------------------------------------------------

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

type Source = { id: string; programme: string; section: string; ics_url: string; last_synced_at: string | null }

const GOOGLE_ICS = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[^/?#\s]+\/[^/?#\s]+\/basic\.ics$/
const MAX_BYTES = 25 * 1024 * 1024

export async function fetchCalendar(url: string, fetcher: typeof fetch = fetch): Promise<string> {
  if (!GOOGLE_ICS.test(url)) throw new Error('This isn’t a Google Calendar iCal link.')
  let res: Response
  try {
    res = await fetcher(url, { signal: AbortSignal.timeout(20000), redirect: 'follow' })
  } catch {
    throw new Error('Couldn’t reach Google Calendar. It will try again later.')
  }
  if (res.status === 404 || res.status === 403 || res.status === 401) {
    throw new Error('Google says this link doesn’t work any more. It may have been reset: paste the new link.')
  }
  if (!res.ok) throw new Error(`Google Calendar answered with an error (${res.status}). It will try again later.`)
  const text = await res.text()
  if (text.length > MAX_BYTES) throw new Error('This calendar is too big to read.')
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('That link didn’t return a calendar.')
  return text
}

// The server key: the new-style secret key (sb_secret_...) if the project has one, else the legacy service_role key
export function serverKey(env: Env): string | undefined {
  const keys = env.get('SUPABASE_SECRET_KEYS') // JSON like {"default":"sb_secret_..."}
  if (keys) {
    try {
      const parsed = JSON.parse(keys) as Record<string, string>
      const key = parsed.default ?? Object.values(parsed)[0]
      if (key) return key
    } catch {
      // not JSON: ignore
    }
  }
  return env.get('SUPABASE_SECRET_KEY') || env.get('SUPABASE_SERVICE_ROLE_KEY')
}

function makeDb(supabaseUrl: string, serviceKey: string, fetcher: typeof fetch) {
  // New sb_secret_ keys go in the apikey header only; legacy JWT keys also go in Authorization
  const headers: Record<string, string> = serviceKey.startsWith('sb_')
    ? { apikey: serviceKey, 'Content-Type': 'application/json' }
    : { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' }
  return {
    async select<T>(path: string): Promise<T[]> {
      const res = await fetcher(`${supabaseUrl}/rest/v1/${path}`, { headers })
      if (!res.ok) throw new Error(`Database read failed (${res.status}): ${await res.text()}`)
      return res.json()
    },
    async rpc(fn: string, args: unknown) {
      const res = await fetcher(`${supabaseUrl}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      })
      if (!res.ok) throw new Error(`Database write failed (${res.status}): ${await res.text()}`)
      return res.json()
    },
    async userFromToken(token: string): Promise<{ id: string } | null> {
      const res = await fetcher(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${token}` },
      })
      return res.ok ? res.json() : null
    },
  }
}

async function syncSource(db: ReturnType<typeof makeDb>, source: Source, fetcher: typeof fetch) {
  try {
    const text = await fetchCalendar(source.ics_url, fetcher)
    const { events, skippedRepeating } = parseIcs(text)
    const sessions = sectionClasses(events, source.section)
    const saved = await db.rpc('save_timetable_sync', { p_source: source.id, p_sessions: sessions, p_error: null })
    return { programme: source.programme, section: source.section, classes: saved, skippedRepeating }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    await db.rpc('save_timetable_sync', { p_source: source.id, p_sessions: null, p_error: message }).catch(() => {})
    return { programme: source.programme, section: source.section, error: message }
  }
}

type Env = { get(name: string): string | undefined }

// Any unexpected failure comes back as a readable error (and shows in the function's logs)
export async function handler(req: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  try {
    return await handle(req, env, fetcher)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('sync-timetables failed:', message)
    return json({ error: message }, 500)
  }
}

async function handle(req: Request, env: Env, fetcher: typeof fetch): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405)

  const supabaseUrl = env.get('SUPABASE_URL')
  const serviceKey = serverKey(env)
  if (!supabaseUrl || !serviceKey) return json({ error: 'Function is missing its Supabase settings' }, 500)
  const db = makeDb(supabaseUrl, serviceKey, fetcher)

  // pg_cron: every section
  const cronSecret = env.get('CRON_SECRET')
  if (cronSecret && req.headers.get('x-cron-secret') === cronSecret) {
    const sources = await db.select<Source>('timetable_sources?select=id,programme,section,ics_url,last_synced_at')
    const results = []
    for (const s of sources) results.push(await syncSource(db, s, fetcher))
    return json({ results })
  }

  // A student: only their own section
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  const user = token ? await db.userFromToken(token) : null
  if (!user?.id) return json({ error: 'Please log in again.' }, 401)

  const [profile] = await db.select<{ programme: string | null; section: string | null }>(
    `profiles?id=eq.${encodeURIComponent(user.id)}&select=programme,section`,
  )
  if (!profile?.programme) return json({ connected: false })
  const [source] = await db.select<Source>(
    `timetable_sources?programme=eq.${encodeURIComponent(profile.programme)}` +
      `&section=eq.${encodeURIComponent(profile.section ?? '')}&select=id,programme,section,ics_url,last_synced_at`,
  )
  if (!source) return json({ connected: false })

  // Don't let repeated taps hammer Google: once a minute is plenty
  if (source.last_synced_at && Date.now() - new Date(source.last_synced_at).getTime() < 60_000) {
    return json({ connected: true, skipped: 'Synced less than a minute ago' })
  }
  return json({ connected: true, ...(await syncSource(db, source, fetcher)) })
}

// Supabase runs this file with Deno; tests import it from Node, where Deno doesn't exist
const deno = (globalThis as { Deno?: { serve(h: (r: Request) => Promise<Response>): void; env: Env } }).Deno
if (deno) deno.serve((req) => handler(req, deno.env))

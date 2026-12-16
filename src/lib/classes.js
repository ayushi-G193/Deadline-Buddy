// Class timetable helpers. Like deadline.js, everything here is worked out in the browser.
import { dayKey } from './deadline'

// Where the institute's calendar uses a different short code from the app's subject list.
// Calendar code -> app code. EE, CMA, HRM, IS, CF and LEPM already match.
export const CODE_ALIASES = {
  OS: 'OWS', // Optimisation with Spreadsheets
}

export const appCode = (code) => {
  const c = code?.trim().toUpperCase()
  return c ? (CODE_ALIASES[c] ?? c) : null
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const start = (c) => new Date(c.starts_at)
// Classes with no end time are taken as 75 minutes, the usual session length
const end = (c) => (c.ends_at ? new Date(c.ends_at) : new Date(start(c).getTime() + 75 * MINUTE))

export const isOngoing = (c, now) => start(c) <= now && end(c) > now
export const isOver = (c, now) => end(c) <= now

// The next few classes of one subject, from now on
export function nextClassesOf(classes, code, now, count = 2) {
  if (!code) return []
  const want = code.trim().toUpperCase()
  return classes.filter((c) => c.course_code?.toUpperCase() === want && start(c) > now).slice(0, count)
}

// Which day the card shows: today while today's classes aren't all over, otherwise the next day with classes
export function classDay(classes, now) {
  const todayKey = dayKey(now)
  const today = classes.filter((c) => dayKey(c.starts_at) === todayKey)
  if (today.some((c) => !isOver(c, now))) return { key: todayKey, label: 'Today', list: today, doneToday: false }
  const next = classes.find((c) => start(c) > now && dayKey(c.starts_at) !== todayKey)
  const doneToday = today.length > 0
  if (!next) return { key: null, label: '', list: [], doneToday }
  const key = dayKey(next.starts_at)
  const tomorrow = dayKey(new Date(now.getTime() + DAY)) === key
  return {
    key,
    label: tomorrow
      ? 'Tomorrow'
      : start(next).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }),
    list: classes.filter((c) => dayKey(c.starts_at) === key),
    doneToday,
  }
}

// "12:25 pm", or "12:25" without am/pm
export function clock(d, withPeriod = true) {
  const s = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()
  return withPeriod ? s : s.replace(/\s*[ap]\.?m\.?$/, '')
}

// "12:25 – 1:40 pm"
export function classTime(c) {
  const s = start(c)
  const e = end(c)
  const samePeriod = s.getHours() < 12 === e.getHours() < 12
  return `${clock(s, !samePeriod)} – ${clock(e)}`
}

// "Wed 16 Dec, 12:25 pm"
export const classWhen = (c) =>
  `${start(c).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, ${clock(start(c))}`

// "in 25m", "in 2h 5m"
export function startsIn(c, now) {
  const ms = start(c) - now
  const h = Math.floor(ms / HOUR)
  const m = Math.max(1, Math.round((ms % HOUR) / MINUTE))
  return h > 0 ? `in ${h}h ${m}m` : `in ${m}m`
}

// "just now", "25 min ago", "3 hours ago", "2 days ago"
export function timeAgo(iso, now) {
  if (!iso) return 'never'
  const ms = now - new Date(iso)
  if (ms < 2 * MINUTE) return 'just now'
  if (ms < HOUR) return `${Math.round(ms / MINUTE)} min ago`
  if (ms < DAY) {
    const h = Math.round(ms / HOUR)
    return `${h} hour${h === 1 ? '' : 's'} ago`
  }
  const d = Math.round(ms / DAY)
  return `${d} day${d === 1 ? '' : 's'} ago`
}

// "today", "tomorrow", "yesterday" or "Sat, 19 Dec" for a day key (YYYY-MM-DD)
export function dayLabel(key, now) {
  const offset = Math.round((new Date(`${key}T12:00`) - new Date(`${dayKey(now)}T12:00`)) / DAY)
  if (offset === 0) return 'today'
  if (offset === 1) return 'tomorrow'
  if (offset === -1) return 'yesterday'
  return new Date(`${key}T12:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

// The days that have classes, in order (YYYY-MM-DD)
export const classDays = (classes) => [...new Set(classes.map((c) => dayKey(c.starts_at)))].sort()

// The gap between two classes in a row, if it's long enough for a chai: "20 min", "1h 10m"
export function breakBetween(prev, next) {
  const ms = start(next) - end(prev)
  if (ms < 10 * MINUTE) return null
  const h = Math.floor(ms / HOUR)
  const m = Math.round((ms % HOUR) / MINUTE)
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m} min`
}

// "4 classes · 9:15 am to 3:55 pm"
export function daySpan(list) {
  if (!list.length) return ''
  const first = start(list[0])
  const last = list.reduce((a, c) => (end(c) > a ? end(c) : a), end(list[0]))
  return `${list.length} ${list.length === 1 ? 'class' : 'classes'} · ${clock(first)} to ${clock(last)}`
}

export const sectionName = (status) =>
  status?.section ? `${status.programme} Section ${status.section}` : (status?.programme ?? 'your section')

// All the "smart" dashboard logic. The database only stores raw due dates;
// everything below is worked out in the browser.

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export const isDone = (task) => task.status === 'completed'
const due = (task) => new Date(task.due_at)

function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

// Monday 00:00 of the current week
export function startOfWeek(date) {
  const d = startOfDay(date)
  const daysSinceMonday = (d.getDay() + 6) % 7
  return addDays(d, -daysSinceMonday)
}

export const isOverdue = (task, now) => !isDone(task) && due(task) < now

export const isDueToday = (task, now) =>
  !isDone(task) && due(task) >= now && due(task) < addDays(startOfDay(now), 1)

export const isDueNext7Days = (task, now) =>
  !isDone(task) && due(task) >= now && due(task) - now < 7 * DAY

// overdue | urgent (<24 hrs) | soon (<3 days) | later | done
export function urgency(task, now) {
  if (isDone(task)) return 'done'
  const msLeft = due(task) - now
  if (msLeft < 0) return 'overdue'
  if (msLeft < DAY) return 'urgent'
  if (msLeft < 3 * DAY) return 'soon'
  return 'later'
}

function formatSpan(ms) {
  const days = Math.floor(ms / DAY)
  const hours = Math.floor((ms % DAY) / HOUR)
  const minutes = Math.floor((ms % HOUR) / MINUTE)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${Math.max(minutes, 1)}m`
}

// The big clock on the dashboard: days, hours and minutes, or hours, minutes and seconds in the last 24 hours
export function spanParts(ms) {
  const two = (n) => String(Math.floor(n)).padStart(2, '0')
  const days = Math.floor(ms / DAY)
  const h = (ms % DAY) / HOUR
  const m = (ms % HOUR) / MINUTE
  if (days > 0)
    return [
      { value: String(days), unit: 'd' },
      { value: two(h), unit: 'h' },
      { value: two(m), unit: 'm' },
    ]
  return [
    { value: two(h), unit: 'h' },
    { value: two(m), unit: 'm' },
    { value: two((ms % MINUTE) / 1000), unit: 's' },
  ]
}

// Local calendar day as YYYY-MM-DD, to match tasks to a day on the week strip
export const dayKey = (date) => toDateInput(new Date(date))
export const nextDays = (now, count) => Array.from({ length: count }, (_, i) => addDays(startOfDay(now), i))

export function countdown(task, now) {
  if (isDone(task)) return 'Done'
  const msLeft = due(task) - now
  return msLeft < 0 ? `Overdue by ${formatSpan(-msLeft)}` : `Due in ${formatSpan(msLeft)}`
}

// Which heading a task is listed under on the dashboard
export function sectionOf(task, now) {
  if (isDone(task)) return 'Completed'
  const d = due(task)
  if (d < now) return 'Overdue'
  const today = startOfDay(now)
  if (d < addDays(today, 1)) return 'Today'
  if (d < addDays(today, 2)) return 'Tomorrow'
  if (d < addDays(today, 7)) return 'Next 7 days'
  return 'Later'
}

export const SECTION_ORDER = ['Overdue', 'Today', 'Tomorrow', 'Next 7 days', 'Later', 'Completed']

// Tasks due Monday to Sunday of this week: how many are done
export function weekProgress(tasks, now) {
  const start = startOfWeek(now)
  const end = addDays(start, 7)
  const inWeek = tasks.filter((t) => due(t) >= start && due(t) < end)
  return { done: inWeek.filter(isDone).length, total: inWeek.length }
}

export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => new Date(a.due_at) - new Date(b.due_at))
}

export function formatDue(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const pad = (n) => String(n).padStart(2, '0')
export const toDateInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const toTimeInput = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
export const fromInputs = (date, time) => new Date(`${date}T${time || '23:59'}`).toISOString()

import { useEffect, useState } from 'react'
import { Plus, PartyPopper } from 'lucide-react'
import { useNow } from '../hooks/useNow'
import { useCountUp } from '../hooks/useCountUp'
import { isDone } from '../lib/deadline'
import { TASK_TYPES, labelOf } from '../lib/constants'
import Countdown, { ClockFace } from './Countdown'

const DAY = 24 * 60 * 60 * 1000

function greeting(now) {
  const h = now.getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

// Weekly progress ring. It draws itself in on first load.
function ProgressRing({ done, total }) {
  const pct = total ? done / total : 0
  const r = 30
  const circ = 2 * Math.PI * r
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct))
    return () => cancelAnimationFrame(id)
  }, [pct])

  return (
    <div className="flex items-center gap-3">
      <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90" aria-hidden="true">
        <circle cx="36" cy="36" r={r} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth="7" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke="var(--color-signal)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - shown)}
          style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.2, 0.7, 0.2, 1)' }}
        />
      </svg>
      <div className="text-sm leading-snug">
        <p className="font-display text-2xl font-bold leading-none">{Math.round(pct * 100)}%</p>
        <p className="mt-1 text-white/60">
          {total === 0 ? 'Nothing due this week' : `${done} of ${total} done this week`}
        </p>
      </div>
    </div>
  )
}

function Stat({ value, label, onClick, alert }) {
  const shown = useCountUp(value)
  return (
    <button
      onClick={onClick}
      className="group flex flex-col items-start rounded-xl px-3 py-2.5 text-left transition hover:bg-white/10"
    >
      <span className="flex items-center gap-2 font-display text-3xl font-bold leading-none">
        {shown}
        {alert && value > 0 && <span className="live-dot h-2 w-2 rounded-full bg-coral" />}
      </span>
      <span className="mt-1 text-xs font-medium text-white/60 group-hover:text-white/85">{label}</span>
    </button>
  )
}

export default function Hero({ name, tasks, courseById, stats, progress, loading, onAdd, onView }) {
  const now = useNow(1000)

  // The soonest task that isn't done and isn't overdue
  let next = null
  for (const t of tasks) {
    if (isDone(t) || new Date(t.due_at) < now) continue
    if (!next || new Date(t.due_at) < new Date(next.due_at)) next = t
  }

  const msLeft = next ? new Date(next.due_at) - now : 0
  const course = next && courseById[next.course_id]
  const close = next && msLeft < DAY

  return (
    <section className="relative overflow-hidden rounded-3xl bg-ink text-white shadow-xl shadow-indigo-900/20">
      <ClockFace className="absolute -right-28 -top-24 w-[360px] opacity-50 sm:-right-20 sm:-top-40 sm:w-[470px] sm:opacity-100" />

      <div className="relative p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-white/60">
              {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting(now)}
              {name ? `, ${name}` : ''}
            </h1>
          </div>
          <button className="btn-signal hidden shrink-0 sm:inline-flex" onClick={onAdd}>
            <Plus size={18} /> Add task
          </button>
        </div>

        <div className="mt-7 sm:mt-9">
          {loading ? (
            <div className="h-[118px] animate-pulse rounded-2xl bg-white/5" />
          ) : next ? (
            <>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/70">
                Next up
                {course && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-white">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: course.color }} />
                    {course.code || course.name}
                  </span>
                )}
                <span className="text-xs text-white/50">{labelOf(TASK_TYPES, next.type)}</span>
              </p>
              <h2 key={next.id} className="digit mt-1.5 max-w-xl font-display text-xl font-semibold leading-snug sm:text-2xl">
                {next.title}
              </h2>
              <div className={`mt-4 ${close ? 'text-signal' : 'text-white'}`}>
                <Countdown msLeft={msLeft} />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 py-6">
              <PartyPopper className="text-signal" size={28} />
              <div>
                <p className="font-display text-xl font-semibold">Nothing coming up</p>
                <p className="text-sm text-white/60">Add a task and its countdown starts here.</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-4 border-t border-white/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <ProgressRing done={progress.done} total={progress.total} />
          <div className="-mx-3 grid grid-cols-4 gap-1">
            <Stat value={loading ? 0 : stats.today} label="Due today" onClick={() => onView('upcoming')} />
            <Stat value={loading ? 0 : stats.week} label="Next 7 days" onClick={() => onView('upcoming')} />
            <Stat value={loading ? 0 : stats.overdue} label="Overdue" alert onClick={() => onView('overdue')} />
            <Stat value={loading ? 0 : stats.done} label="Completed" onClick={() => onView('completed')} />
          </div>
        </div>
      </div>
    </section>
  )
}

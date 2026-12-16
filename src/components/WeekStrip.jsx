import { BookOpen } from 'lucide-react'
import { dayKey, isDone, nextDays } from '../lib/deadline'
import { useTimetable } from '../context/TimetableContext'

const MAX_MARKS = 4

// The next 7 days at a glance. One coloured bar per task, in its subject's colour, and the number of
// classes that day if the section timetable is connected. Tap a day to see only that day.
export default function WeekStrip({ tasks, courseById, now, selected, onSelect, progress }) {
  const open = tasks.filter((t) => !isDone(t))
  const { classes = [] } = useTimetable() ?? {}
  const classCount = {}
  for (const c of classes) {
    const k = dayKey(c.starts_at)
    classCount[k] = (classCount[k] ?? 0) + 1
  }
  return (
    <section aria-label="Next 7 days" className="card p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1.5">
        <h2 className="title text-xl">Next 7 days</h2>
        {progress.total > 0 && (
          <p className="text-[15px] text-ink-soft">
            {progress.done} of {progress.total} done this week
          </p>
        )}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 sm:gap-2">
        {nextDays(now, 7).map((d, i) => {
          const key = dayKey(d)
          const due = open.filter((t) => dayKey(t.due_at) === key)
          const nClasses = classCount[key] ?? 0
          const active = selected === key
          return (
            <button
              key={key}
              aria-pressed={active}
              aria-label={`${d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}: ${due.length} due${
                nClasses ? `, ${nClasses} class${nClasses === 1 ? '' : 'es'}` : ''
              }`}
              onClick={() => onSelect(active ? '' : key)}
              className={`flex min-h-28 flex-col rounded-xl px-1.5 pt-2 pb-2 text-left transition-colors sm:min-h-32 sm:px-3 ${
                active ? 'bg-ink text-white' : due.length ? 'bg-wall hover:bg-wall-deep' : 'hover:bg-wall'
              }`}
            >
              <span className={`text-sm sm:text-[15px] ${active ? '' : 'text-ink-soft'}`}>
                {i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' })}
              </span>
              <span className="font-display text-2xl leading-8 font-bold sm:text-3xl sm:leading-9">{d.getDate()}</span>
              {nClasses > 0 && (
                <span
                  className={`mt-0.5 flex items-center gap-1 text-sm ${active ? '' : 'text-ink-soft'}`}
                  title={`${nClasses} class${nClasses === 1 ? '' : 'es'}`}
                >
                  <BookOpen size={14} aria-hidden="true" />
                  {nClasses}
                  <span className="hidden sm:inline">{nClasses === 1 ? 'class' : 'classes'}</span>
                </span>
              )}
              <span className="mt-auto flex w-full flex-col gap-1 pt-1">
                {due.length === 0 && nClasses === 0 && (
                  <span className={`text-sm ${active ? '' : 'text-ink-faint'}`}>Free</span>
                )}
                {due.slice(0, MAX_MARKS).map((t) => (
                  <span
                    key={t.id}
                    className="h-2 w-full rounded-full"
                    style={{ backgroundColor: courseById[t.course_id]?.color ?? '#5d736b' }}
                  />
                ))}
                {due.length > MAX_MARKS && <span className="text-sm">+{due.length - MAX_MARKS}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

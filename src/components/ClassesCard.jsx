import { useMemo, useState } from 'react'
import { AlertTriangle, CalendarClock, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react'
import { useTimetable } from '../context/TimetableContext'
import { useToast } from '../context/ToastContext'
import { dayKey, isDone } from '../lib/deadline'
import { classDay, classDays, classTime, dayLabel, isOngoing, isOver, sectionName, startsIn, timeAgo } from '../lib/classes'
import Modal from './Modal'
import TimetableForm from './TimetableForm'

// The classes of one day from the section timetable, with any task due before each class.
// Shows `day` (YYYY-MM-DD, picked on the week strip or with the arrows here) if set,
// otherwise today, or the next day with classes once today's are over.
export default function ClassesCard({ tasks, now, day: pickedDay, onSelectDay }) {
  const { available, status, classes, syncing, courseByCode, refresh } = useTimetable()
  const toast = useToast()
  const [managing, setManaging] = useState(false)

  const day = useMemo(() => {
    if (!pickedDay) return classDay(classes, now)
    return { key: pickedDay, list: classes.filter((c) => dayKey(c.starts_at) === pickedDay), doneToday: false }
  }, [classes, now, pickedDay])
  const days = useMemo(() => classDays(classes), [classes])
  const shownKey = day.key ?? dayKey(now)
  const prevDay = [...days].reverse().find((k) => k < shownKey)
  const nextDay = days.find((k) => k > shownKey)

  if (!available || !status?.programme) return null
  const name = sectionName(status)

  async function handleRefresh() {
    try {
      const result = await refresh()
      if (result?.error) toast(result.error, 'error')
      else if (result?.skipped) toast('Already up to date')
      else toast(`Timetable updated: ${result?.classes ?? 0} classes`)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const modal = (
    <Modal open={managing} onClose={() => setManaging(false)} title={`${name} timetable`}>
      {managing && <TimetableForm onDone={() => setManaging(false)} />}
    </Modal>
  )

  // Nobody in the section has connected a calendar yet
  if (!status.connected) {
    return (
      <section className="card p-5">
        <div className="flex items-start gap-3">
          <CalendarClock size={26} className="mt-0.5 shrink-0 text-leaf" />
          <div>
            <h2 className="title text-xl">See your classes here</h2>
            <p className="mt-1 text-[15px] text-ink-soft">
              One person from {name} connects their Google Calendar once, and the whole section sees its classes next
              to the deadlines.
            </p>
            <button className="btn-secondary mt-4" onClick={() => setManaging(true)}>
              Connect timetable
            </button>
          </div>
        </div>
        {modal}
      </section>
    )
  }

  const label = day.key ? dayLabel(day.key, now) : ''
  const heading = !label
    ? 'Classes'
    : ['today', 'tomorrow', 'yesterday'].includes(label)
      ? `Classes ${label}`
      : `Classes on ${label}`
  const stepButton = 'grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-wall hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <section className="card p-4 sm:p-5" aria-label="Classes">
      <div className="flex items-center justify-between gap-1">
        <h2 className="title min-w-0 text-xl">{heading}</h2>
        <div className="-mr-2 flex shrink-0 items-center">
          <button
            onClick={() => onSelectDay?.(prevDay)}
            disabled={!prevDay || !onSelectDay}
            aria-label="Previous day with classes"
            title="Previous day with classes"
            className={stepButton}
          >
            <ChevronLeft size={19} />
          </button>
          <button
            onClick={() => onSelectDay?.(nextDay)}
            disabled={!nextDay || !onSelectDay}
            aria-label="Next day with classes"
            title="Next day with classes"
            className={stepButton}
          >
            <ChevronRight size={19} />
          </button>
          <button
            onClick={handleRefresh}
            disabled={syncing}
            aria-label="Refresh timetable"
            title="Refresh timetable"
            className={stepButton}
          >
            <RotateCw size={17} className={syncing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>
      {pickedDay && onSelectDay && (
        <button className="text-link text-sm" onClick={() => onSelectDay('')}>
          Back to today
        </button>
      )}

      {status.last_error && (
        <div className="mt-3 rounded-lg bg-marigold-soft px-3.5 py-2.5 text-[15px] text-marigold-ink">
          <p className="flex gap-2">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>
              The timetable couldn&apos;t update. {status.last_error}
            </span>
          </p>
          <button className="text-link mt-1.5 ml-7 text-marigold-ink" onClick={() => setManaging(true)}>
            Fix the link
          </button>
        </div>
      )}

      {day.doneToday && day.list.length > 0 && (
        <p className="mt-1 text-[15px] text-ink-soft">Today&apos;s classes are over. Chai time.</p>
      )}

      {day.list.length === 0 ? (
        <p className="mt-2 text-[15px] text-ink-soft">
          {pickedDay
            ? `No ${status.section ? `Section ${status.section} ` : ''}classes ${['today', 'tomorrow', 'yesterday'].includes(label) ? label : `on ${label}`}.`
            : status.class_count > 0 || !status.last_synced_at
            ? 'No more classes coming up.'
            : `No ${name} classes found in the calendar yet. Classes show up when they're titled like “Session No: 20 - IS${status.section ? `(${status.section})` : ''}-…”.`}
        </p>
      ) : (
        <ul className="mt-2 space-y-1">
          {day.list.map((c) => {
            const course = courseByCode[c.course_code?.toUpperCase()]
            const over = isOver(c, now)
            const live = isOngoing(c, now)
            const soon = !live && !over && new Date(c.starts_at) - now < 2 * 60 * 60 * 1000
            // Open tasks of this subject due later today but before this class starts
            const dueBefore = course
              ? tasks.filter(
                  (t) =>
                    t.course_id === course.id &&
                    !isDone(t) &&
                    new Date(t.due_at) >= now &&
                    new Date(t.due_at) <= new Date(c.starts_at) &&
                    dayKey(t.due_at) === dayKey(c.starts_at),
                ).length
              : 0
            return (
              <li
                key={c.id}
                className={`flex items-stretch gap-3 rounded-xl px-2.5 py-2 ${live ? 'bg-leaf-soft' : ''} ${over ? 'opacity-55' : ''}`}
              >
                <span
                  className="w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: course?.color ?? '#5d736b' }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-semibold" title={c.title}>
                      {course?.name ?? c.course_code ?? c.title}
                    </p>
                    {live ? (
                      <span className="shrink-0 rounded-full bg-leaf px-2 py-0.5 text-sm font-semibold text-white">
                        Now
                      </span>
                    ) : (
                      soon && <span className="shrink-0 text-sm font-semibold text-leaf">{startsIn(c, now)}</span>
                    )}
                  </div>
                  <p className="text-[15px] text-ink-soft">
                    {classTime(c)}
                    {c.room ? ` · ${c.room}` : ''}
                  </p>
                  <p className="text-sm text-ink-faint">
                    {[c.session_no && `Session ${c.session_no}`, c.faculty].filter(Boolean).join(' · ')}
                  </p>
                  {dueBefore > 0 && !over && (
                    <p className="mt-1 inline-block rounded-full bg-marigold-soft px-2.5 py-0.5 text-sm font-semibold text-marigold-ink">
                      {dueBefore === 1 ? '1 task' : `${dueBefore} tasks`} due before this class
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-3 border-t-2 border-wall pt-2.5 text-sm text-ink-faint">
        {name} timetable from {status.is_mine ? 'your' : `${status.connected_by_name ?? 'a classmate'}’s`} calendar ·
        updated {timeAgo(status.last_synced_at, now)}
        {status.is_mine && (
          <>
            {' · '}
            <button className="text-link text-sm" onClick={() => setManaging(true)}>
              Manage
            </button>
          </>
        )}
      </p>
      {modal}
    </section>
  )
}

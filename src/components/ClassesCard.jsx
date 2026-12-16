import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react'
import { useTimetable } from '../context/TimetableContext'
import { useToast } from '../context/ToastContext'
import { dayKey, isDone } from '../lib/deadline'
import {
  breakBetween,
  classDay,
  classDays,
  classTime,
  dayLabel,
  daySpan,
  isOngoing,
  isOver,
  sectionName,
  startsIn,
  timeAgo,
} from '../lib/classes'
import ClassGlass from './ClassGlass'
import Modal from './Modal'
import TimetableForm from './TimetableForm'

// The chai counter: one day's classes as a row of chai glasses on a shelf.
// A glass is full before its class, half-drunk and steaming during it, and empty once it's over.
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

  // On a narrow screen the counter scrolls sideways: bring the class that's on (or next) into view
  const counterRef = useRef(null)
  useEffect(() => {
    const el = counterRef.current?.querySelector('[data-focus="true"]')
    if (el && counterRef.current) counterRef.current.scrollLeft = Math.max(0, el.offsetLeft - 16)
  }, [day.key, day.list.length])

  if (!available || !status?.programme) return null
  const name = sectionName(status)

  async function handleRefresh() {
    try {
      const result = await refresh()
      if (result?.error) toast(result.error, 'error')
      else if (result?.skipped) toast('Already fresh. Brewed less than a minute ago.')
      else toast(`Fresh batch: ${result?.classes ?? 0} classes`)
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
      <section className="card flex items-center gap-4 p-5" aria-label="Classes">
        <div className="hidden shrink-0 items-end gap-1 sm:flex" aria-hidden="true">
          <ClassGlass state="empty" className="h-12 w-auto" />
          <ClassGlass state="empty" className="h-14 w-auto" />
          <ClassGlass state="empty" className="h-12 w-auto" />
        </div>
        <div className="min-w-0">
          <h2 className="title text-xl">Put your classes on the counter</h2>
          <p className="mt-1 text-[15px] text-ink-soft">
            One person from {name} connects their Google Calendar once, and the whole section sees its classes next
            to the deadlines.
          </p>
          <button className="btn-secondary mt-3" onClick={() => setManaging(true)}>
            Connect timetable
          </button>
        </div>
        {modal}
      </section>
    )
  }

  const label = day.key ? dayLabel(day.key, now) : ''
  const relative = ['today', 'tomorrow', 'yesterday'].includes(label)
  const heading = !label ? 'Classes' : relative ? `Classes ${label}` : `Classes on ${label}`
  const iconButton =
    'grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-wall hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <section className="card p-4 sm:p-5" aria-label="Classes">
      {/* Which day, how long it runs, and the day arrows */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="title text-xl">{heading}</h2>
          <p className="text-[15px] text-ink-soft">
            {day.doneToday && !pickedDay && <>Today&apos;s classes are over. Chai time. · </>}
            {daySpan(day.list)}
            {pickedDay && onSelectDay && (
              <>
                {day.list.length > 0 && ' · '}
                <button className="text-link text-[15px]" onClick={() => onSelectDay('')}>
                  Back to today
                </button>
              </>
            )}
          </p>
        </div>
        <div className="-mr-2 flex shrink-0 items-center">
          <button
            onClick={() => onSelectDay?.(prevDay)}
            disabled={!prevDay || !onSelectDay}
            aria-label="Previous day with classes"
            title="Previous day with classes"
            className={iconButton}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => onSelectDay?.(nextDay)}
            disabled={!nextDay || !onSelectDay}
            aria-label="Next day with classes"
            title="Next day with classes"
            className={iconButton}
          >
            <ChevronRight size={20} />
          </button>
          <button
            onClick={handleRefresh}
            disabled={syncing}
            aria-label="Refresh timetable"
            title="Refresh timetable"
            className={iconButton}
          >
            <RotateCw size={17} className={syncing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {status.last_error && (
        <div className="mt-3 rounded-lg bg-marigold-soft px-3.5 py-2.5 text-[15px] text-marigold-ink">
          <p className="flex gap-2">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>The timetable couldn&apos;t update. {status.last_error}</span>
          </p>
          <button className="text-link mt-1.5 ml-7 text-marigold-ink" onClick={() => setManaging(true)}>
            Fix the link
          </button>
        </div>
      )}

      {day.list.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-wall/60 px-4 py-3">
          <ClassGlass state="full" className="h-12 w-auto shrink-0" />
          <p className="text-[15px] text-ink-soft">
            {pickedDay
              ? `No ${status.section ? `Section ${status.section} ` : ''}classes ${relative ? label : `on ${label}`}. A free day, so an extra chai.`
              : status.class_count > 0 || !status.last_synced_at
                ? 'No more classes coming up.'
                : `No ${name} classes found in the calendar yet. Classes show up when they're titled like “Session No: 20 - IS${status.section ? `(${status.section})` : ''}-…”.`}
          </p>
        </div>
      ) : (
        // The counter: glasses in a row on a shelf, with chai breaks between classes
        <ol ref={counterRef} className="relative -mx-4 mt-3 flex snap-x overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {day.list.map((c, i) => {
            const course = courseByCode[c.course_code?.toUpperCase()]
            const over = isOver(c, now)
            const live = isOngoing(c, now)
            const soon = !live && !over && new Date(c.starts_at) - now < 2 * 60 * 60 * 1000
            const gap = i > 0 ? breakBetween(day.list[i - 1], c) : null
            const first = i === 0
            const last = i === day.list.length - 1
            const focus = !over && (i === 0 || isOver(day.list[i - 1], now))
            // Open tasks of this subject due later that day but before this class starts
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
              <li key={c.id} className="flex shrink-0" data-focus={focus}>
                {!first && (
                  <div className="flex w-14 shrink-0 flex-col items-center sm:w-16">
                    <div className="flex h-24 items-center text-center text-xs leading-tight font-semibold text-chai">
                      {gap && (
                        <span>
                          chai
                          <br />
                          break
                          <br />
                          <span className="text-ink-faint">{gap}</span>
                        </span>
                      )}
                    </div>
                    <div className="h-2 w-full bg-chai/35" />
                  </div>
                )}
                <div
                  className={`flex w-40 shrink-0 snap-start flex-col items-center text-center ${over ? 'opacity-60' : ''}`}
                >
                  <div className="relative flex h-24 w-full items-end justify-center">
                    <ClassGlass state={over ? 'empty' : live ? 'live' : 'full'} band={course?.color} className="h-[88px] w-auto" />
                    {live && (
                      <span className="absolute top-1 right-2 rounded-full bg-leaf px-2 py-0.5 text-sm font-semibold text-white">
                        Now
                      </span>
                    )}
                    {soon && (
                      <span className="absolute top-1 right-0 rounded-full bg-leaf-soft px-2 py-0.5 text-sm font-semibold text-leaf">
                        {startsIn(c, now)}
                      </span>
                    )}
                  </div>
                  <div className={`h-2 w-full bg-chai/35 ${first ? 'rounded-l-full' : ''} ${last ? 'rounded-r-full' : ''}`} />
                  <div className={`mt-2 w-full rounded-xl px-2 py-1.5 ${live ? 'bg-leaf-soft' : ''}`}>
                    <p className="font-display text-[17px] leading-tight font-bold whitespace-nowrap">{classTime(c)}</p>
                    <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug font-semibold" title={c.title}>
                      {course?.name ?? c.course_code ?? c.title}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-faint">
                      {[c.room, c.session_no && `Session ${c.session_no}`, c.faculty].filter(Boolean).join(' · ')}
                    </p>
                    {dueBefore > 0 && !over && (
                      <p className="mt-1.5 inline-block rounded-full bg-marigold-soft px-2.5 py-0.5 text-sm font-semibold text-marigold-ink">
                        {dueBefore === 1 ? '1 task' : `${dueBefore} tasks`} due before
                      </p>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      <p className="mt-3 border-t-2 border-wall pt-2.5 text-sm text-ink-faint">
        {name} timetable, brewed from {status.is_mine ? 'your' : `${status.connected_by_name ?? 'a classmate'}’s`}{' '}
        calendar · updated {timeAgo(status.last_synced_at, now)}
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

import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useNow } from '../hooks/useNow'
import { formatDue, spanParts, urgency } from '../lib/deadline'
import { TASK_TYPES, labelOf } from '../lib/constants'
import Buddy, { chaiLevel } from './Buddy'

// The other moods have no steam, so Buddy moves up into that space
const STEAMING = ['later', 'clear', 'empty']

const LINES = {
  later: 'Plenty of time. The chai’s still hot.',
  soon: 'It’s going lukewarm. Start today.',
  urgent: 'Last sip. Go, go, go!',
  overdue: 'Spilled it. Submit anyway, then tick it off.',
  clear: 'All done. Go get a real chai.',
  empty: 'Nothing here yet. Tell me what’s due.',
}

// Only this panel changes colour: green = time left, marigold = under 3 days, pink = under 24 hours
const TONES = {
  later: { panel: 'bg-leaf text-white on-dark', solid: 'bg-white text-ink hover:bg-wall', line: 'border-white/60 hover:border-white' },
  soon: { panel: 'bg-marigold text-ink', solid: 'bg-ink text-white hover:bg-leaf', line: 'border-ink/50 hover:border-ink' },
  urgent: { panel: 'bg-rani text-white on-dark', solid: 'bg-white text-ink hover:bg-rani-soft', line: 'border-white/70 hover:border-white' },
  overdue: { panel: 'bg-rani-deep text-white on-dark', solid: 'bg-white text-ink hover:bg-rani-soft', line: 'border-white/60 hover:border-white' },
}
TONES.clear = TONES.later
TONES.empty = TONES.later

function Clock({ ms }) {
  return (
    <p className="font-display flex flex-wrap gap-x-[0.22em] text-[clamp(3.1rem,15vw,4.5rem)] leading-[0.95] font-extrabold sm:text-[3.75rem] md:text-[4.5rem] lg:text-[7rem]">
      {spanParts(ms).map(({ value, unit }) => (
        <span key={unit} className="whitespace-nowrap">
          {/* each digit sits in its own box so the clock doesn't jiggle as it ticks */}
          {value.split('').map((d, i) => (
            <span key={i} className="inline-block w-[0.6em] text-center">
              {d}
            </span>
          ))}
          <span className="text-[0.45em] font-bold">{unit}</span>
        </span>
      ))}
    </p>
  )
}

export default function NextUp({ task, overdueCount, hasTasks, onShowOverdue, onAdd }) {
  const { courseById, toggleDone, friendlyError } = useData()
  const toast = useToast()
  const now = useNow(1000)
  const [busy, setBusy] = useState(false)

  const mood = task ? urgency(task, now) : hasTasks ? 'clear' : 'empty'
  const tone = TONES[mood] ?? TONES.later
  const msLeft = task ? new Date(task.due_at) - now : 0
  const course = task && courseById[task.course_id]
  const otherOverdue = overdueCount - (mood === 'overdue' ? 1 : 0)

  async function handleDone() {
    setBusy(true)
    try {
      await toggleDone(task)
      toast('Done. That one earned a chai.')
    } catch (err) {
      toast(friendlyError(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      aria-label="Next deadline"
      className={`relative overflow-hidden rounded-[28px] px-5 pt-6 pb-6 transition-colors duration-500 sm:px-9 sm:pt-8 sm:pb-9 ${tone.panel}`}
    >
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0 flex-1">
          {task ? (
            <>
              <h2 className="font-display text-2xl leading-tight font-bold text-balance sm:text-[2rem]">{task.title}</h2>
              <p className="mt-2 text-base font-medium sm:text-lg">{msLeft < 0 ? 'is overdue by' : 'is due in'}</p>
              <div className="mt-2">
                <Clock ms={Math.abs(msLeft)} />
              </div>
              <p className="mt-2 text-base sm:text-lg">
                {course ? `${course.name} ` : ''}
                {course ? labelOf(TASK_TYPES, task.type).toLowerCase() : labelOf(TASK_TYPES, task.type)},{' '}
                {formatDue(task.due_at)}
              </p>
            </>
          ) : (
            <h2 className="font-display max-w-[12ch] text-[2.75rem] leading-[1.02] font-extrabold sm:text-6xl">
              {mood === 'clear' ? 'You’re all caught up' : 'Add your first deadline'}
            </h2>
          )}

          <div className="mt-5 flex flex-wrap gap-2.5">
            {task ? (
              <button onClick={handleDone} disabled={busy} className={`btn ${tone.solid}`}>
                <Check size={18} strokeWidth={3} /> Mark done
              </button>
            ) : (
              <button onClick={onAdd} className={`btn ${tone.solid}`}>
                <Plus size={18} strokeWidth={3} /> Add task
              </button>
            )}
            {otherOverdue > 0 && (
              <button onClick={onShowOverdue} className={`btn border-2 ${tone.line}`}>
                {otherOverdue} {mood === 'overdue' ? 'more ' : ''}overdue
              </button>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4 sm:w-52 sm:flex-col sm:gap-3 lg:w-60">
          <p className="order-2 rounded-2xl rounded-bl-none bg-white px-4 py-2.5 text-base leading-snug font-medium text-balance text-ink sm:order-1 sm:rounded-bl-2xl sm:rounded-br-none sm:text-lg">
            {LINES[mood]}
          </p>
          <Buddy
            mood={mood === 'empty' ? 'later' : mood}
            level={task ? chaiLevel(msLeft) : 1}
            className={`order-1 h-28 w-auto shrink-0 sm:order-2 sm:h-56 lg:h-64 ${STEAMING.includes(mood) ? '' : 'sm:-mt-12'}`}
          />
        </div>
      </div>
    </section>
  )
}

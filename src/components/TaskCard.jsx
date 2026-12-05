import { useRef, useState } from 'react'
import { Check, Pencil, Trash2, Users, Clock, Flag } from 'lucide-react'
import { countdown, formatDue, urgency } from '../lib/deadline'
import { TASK_TYPES, PRIORITIES, TYPE_STYLES, PRIORITY_STYLES, labelOf } from '../lib/constants'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { burst } from '../lib/confetti'

// Red under 24 hrs (or overdue), amber under 3 days, green otherwise
const URGENCY_STYLES = {
  overdue: { stripe: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-200', live: 'bg-red-500' },
  urgent: { stripe: 'bg-red-400', pill: 'bg-red-50 text-red-700 ring-red-200', live: 'bg-red-400' },
  soon: { stripe: 'bg-amber-400', pill: 'bg-amber-50 text-amber-800 ring-amber-200' },
  later: { stripe: 'bg-emerald-400', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  done: { stripe: 'bg-slate-200', pill: 'bg-slate-100 text-slate-500 ring-slate-200' },
}

export default function TaskCard({ task, now, onEdit, index = 0 }) {
  const { courseById, toggleDone, deleteTask, friendlyError } = useData()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const checkRef = useRef(null)

  const course = courseById[task.course_id]
  const level = urgency(task, now)
  const styles = URGENCY_STYLES[level]
  const done = level === 'done'

  async function handleToggle() {
    setBusy(true)
    // Celebrate straight away, from where the tick is, rather than after the save
    if (!done && checkRef.current) {
      const r = checkRef.current.getBoundingClientRect()
      burst(r.left + r.width / 2, r.top + r.height / 2)
    }
    try {
      await toggleDone(task)
      toast(done ? 'Marked as not done' : 'Nice! Task completed')
    } catch (err) {
      toast(friendlyError(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${task.title}"? This can't be undone.`)) return
    setBusy(true)
    try {
      await deleteTask(task.id)
      toast('Task deleted')
    } catch (err) {
      toast(friendlyError(err), 'error')
      setBusy(false)
    }
  }

  return (
    <article
      className={`card rise group relative flex gap-3 overflow-hidden p-4 pl-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/70 ${
        busy ? 'opacity-60' : ''
      }`}
      style={{ '--i': index }}
    >
      <span className={`absolute inset-y-0 left-0 w-1.5 ${styles.stripe}`} aria-hidden="true" />

      <button
        ref={checkRef}
        onClick={handleToggle}
        disabled={busy}
        aria-label={done ? 'Mark as not done' : 'Mark as done'}
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition ${
          done
            ? 'pop border-mint bg-mint text-white'
            : 'border-slate-300 text-transparent hover:scale-110 hover:border-mint hover:text-mint'
        }`}
      >
        <Check size={14} strokeWidth={3} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h3
              className={`font-semibold leading-snug ${done ? 'text-slate-400 line-through' : 'text-slate-900'}`}
            >
              {task.title}
            </h3>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              {course && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: course.color }} />
                  {course.code || course.name}
                </span>
              )}
              <span className={`rounded-md px-2 py-0.5 font-medium ${TYPE_STYLES[task.type]}`}>
                {labelOf(TASK_TYPES, task.type)}
              </span>
              {task.priority === 'high' && !done && (
                <span className={`inline-flex items-center gap-1 font-semibold ${PRIORITY_STYLES.high}`}>
                  <Flag size={12} /> {labelOf(PRIORITIES, task.priority)}
                </span>
              )}
              {task.is_group && (
                <span
                  className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 font-medium text-violet-700"
                  title={task.group_members || undefined}
                >
                  <Users size={12} /> {task.group_name || 'Group'}
                </span>
              )}
              {task.status === 'in_progress' && (
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700">In progress</span>
              )}
              {task.weightage != null && (
                <span className="text-slate-400">{Number(task.weightage)}% of grade</span>
              )}
              {task.submission_mode && <span className="text-slate-400">· {task.submission_mode}</span>}
            </div>

            {task.notes && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{task.notes}</p>}
          </div>

          <div className="flex shrink-0 flex-row flex-wrap items-center gap-x-2 gap-y-1 sm:flex-col sm:items-end sm:gap-1">
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles.pill}`}
            >
              {styles.live ? <span className={`live-dot h-1.5 w-1.5 rounded-full ${styles.live}`} /> : <Clock size={12} />}
              {countdown(task, now)}
            </span>
            <span className="text-xs text-slate-400">{formatDue(task.due_at)}</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        <button
          onClick={() => onEdit(task)}
          aria-label="Edit task"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <Pencil size={15} />
        </button>
        <button
          onClick={handleDelete}
          disabled={busy}
          aria-label="Delete task"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  )
}

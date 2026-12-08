import { useState } from 'react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { countdown, formatDue, urgency } from '../lib/deadline'
import { TASK_TYPES, labelOf } from '../lib/constants'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'

// Pink under 24 hrs (or overdue), marigold under 3 days, green otherwise
const URGENCY_STYLES = {
  overdue: 'bg-rani-deep text-white',
  urgent: 'bg-rani text-white',
  soon: 'bg-marigold text-ink',
  later: 'bg-leaf-soft text-leaf',
  done: 'bg-wall text-ink-soft',
}

export default function TaskCard({ task, now, onEdit }) {
  const { courseById, toggleDone, deleteTask, friendlyError } = useData()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const course = courseById[task.course_id]
  const level = urgency(task, now)
  const done = level === 'done'

  async function handleToggle() {
    setBusy(true)
    try {
      await toggleDone(task)
      toast(done ? 'Marked as not done' : 'Done. That one earned a chai.')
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

  const details = [
    task.is_group && (task.group_name || 'Group work'),
    task.status === 'in_progress' && 'In progress',
    task.weightage != null && `${Number(task.weightage)}% of grade`,
    task.submission_mode && (task.submission_mode === 'In class' ? 'In class' : `Submit: ${task.submission_mode}`),
  ].filter(Boolean)

  return (
    <li className={`group relative flex gap-3 px-3.5 py-4 sm:gap-4 sm:px-5 ${busy ? 'opacity-60' : ''}`}>
      <button
        onClick={handleToggle}
        disabled={busy}
        aria-label={done ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border-[3px] transition-colors ${
          done ? 'border-leaf bg-leaf text-white' : 'border-ink/35 text-transparent hover:border-leaf hover:text-leaf'
        }`}
      >
        <Check size={17} strokeWidth={4} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:justify-between sm:gap-5">
        <div className="min-w-0">
          <h3 className={`text-lg leading-snug font-semibold ${done ? 'text-ink-faint line-through' : 'text-ink'}`}>
            {task.title}
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[15px] text-ink-soft">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink">
              {course && <span className="h-3 w-3 rounded-full" style={{ backgroundColor: course.color }} />}
              {course ? `${course.code || course.name} ` : ''}
              {course ? labelOf(TASK_TYPES, task.type).toLowerCase() : labelOf(TASK_TYPES, task.type)}
            </span>
            {task.priority === 'high' && !done && <span className="font-semibold text-rani">High priority</span>}
            {details.map((d) => (
              <span key={d} title={task.is_group && d === task.group_name ? task.group_members || undefined : undefined}>
                {d}
              </span>
            ))}
          </p>
          {task.notes && <p className="mt-1 line-clamp-2 text-[15px] text-ink-soft">{task.notes}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-2.5 gap-y-1 sm:flex-col sm:items-end">
          <span
            className={`font-display rounded-lg px-2.5 pt-1.5 pb-1 text-base leading-none font-bold whitespace-nowrap ${URGENCY_STYLES[level]}`}
          >
            {countdown(task, now)}
          </span>
          <span className="text-[15px] text-ink-soft">{formatDue(task.due_at)}</span>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        <button
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          className="rounded-lg p-1.5 text-ink-faint hover:bg-wall hover:text-ink"
        >
          <Pencil size={17} />
        </button>
        <button
          onClick={handleDelete}
          disabled={busy}
          aria-label={`Delete ${task.title}`}
          className="rounded-lg p-1.5 text-ink-faint hover:bg-rani-soft hover:text-rani"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </li>
  )
}

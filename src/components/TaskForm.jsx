import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData, termOfCourse } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useTimetable } from '../context/TimetableContext'
import { TASK_TYPES, PRIORITIES, STATUSES, SUBMISSION_MODES } from '../lib/constants'
import { fromInputs, toDateInput, toTimeInput } from '../lib/deadline'
import { classWhen, nextClassesOf } from '../lib/classes'
import Spinner from './Spinner'

function initialForm(task, defaultCourseId) {
  const due = task ? new Date(task.due_at) : null
  return {
    title: task?.title ?? '',
    course_id: task?.course_id ?? defaultCourseId ?? '',
    type: task?.type ?? 'assignment',
    date: due ? toDateInput(due) : '',
    time: due ? toTimeInput(due) : '23:59',
    priority: task?.priority ?? 'medium',
    status: task?.status ?? 'pending',
    is_group: task?.is_group ?? false,
    group_name: task?.group_name ?? '',
    group_members: task?.group_members ?? '',
    weightage: task?.weightage ?? '',
    submission_mode: task?.submission_mode ?? '',
    notes: task?.notes ?? '',
  }
}

export default function TaskForm({ task, defaultCourseId, onDone }) {
  const { courses: myCourses, courseById, term, termOfTask, addTask, updateTask, friendlyError } = useData()
  const toast = useToast()
  const editing = Boolean(task)
  const [form, setForm] = useState(() => initialForm(task, defaultCourseId))
  // Only offer subjects from the term this task belongs to
  const formTerm = task ? termOfTask(task) : term
  const courses = myCourses.filter((c) => termOfCourse(c) === formTerm)
  // Editing a task saved under a previous programme's subject: keep that one subject selectable
  const current = task && courseById[task.course_id]
  if (current && !courses.includes(current)) courses.push(current)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  // "Submit before the next class": the subject's next two classes from the section timetable
  const { classes = [] } = useTimetable() ?? {}
  const nextClasses = nextClassesOf(classes, courseById[form.course_id]?.code, new Date(), 2)

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Give the task a title'
    if (!form.date) e.date = 'Pick a due date'
    if (form.weightage !== '' && (Number(form.weightage) < 0 || Number(form.weightage) > 100))
      e.weightage = 'Enter a number from 0 to 100'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return

    const row = {
      title: form.title.trim(),
      course_id: form.course_id || null,
      type: form.type,
      due_at: fromInputs(form.date, form.time),
      priority: form.priority,
      is_group: form.is_group,
      group_name: form.is_group ? form.group_name.trim() || null : null,
      group_members: form.is_group ? form.group_members.trim() || null : null,
      weightage: form.weightage === '' ? null : Number(form.weightage),
      submission_mode: form.submission_mode || null,
      notes: form.notes.trim() || null,
    }
    if (editing) {
      row.status = form.status
      row.completed_at = form.status === 'completed' ? (task.completed_at ?? new Date().toISOString()) : null
    }

    setSaving(true)
    try {
      if (editing) await updateTask(task.id, row)
      else await addTask(row)
      toast(editing ? 'Task updated' : 'Task added')
      onDone()
    } catch (err) {
      toast(friendlyError(err), 'error')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label className="label" htmlFor="title">
          Title <span className="text-rani">*</span>
        </label>
        <input
          id="title"
          autoFocus
          className={`input ${errors.title ? 'input-error' : ''}`}
          placeholder="e.g. Marketing case write-up"
          value={form.title}
          onChange={set('title')}
        />
        {errors.title && <p className="field-error">{errors.title}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="course">
            Subject <span className="font-normal text-ink-faint">(Term {formTerm})</span>
          </label>
          <select id="course" className="input" value={form.course_id} onChange={set('course_id')}>
            <option value="">No subject</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code ? `${c.code} · ${c.name}` : c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="type">
            Type <span className="text-rani">*</span>
          </label>
          <select id="type" className="input" value={form.type} onChange={set('type')}>
            {TASK_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {courses.length === 0 && (
        <p className="-mt-2 text-[15px] text-ink-soft">
          No subjects in Term {formTerm} yet.{' '}
          <Link to="/courses" onClick={onDone} className="text-link">
            Add this term&apos;s subjects
          </Link>{' '}
          to group tasks by subject.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="date">
            Due date <span className="text-rani">*</span>
          </label>
          <input
            id="date"
            type="date"
            className={`input ${errors.date ? 'input-error' : ''}`}
            value={form.date}
            onChange={set('date')}
          />
          {errors.date && <p className="field-error">{errors.date}</p>}
        </div>
        <div>
          <label className="label" htmlFor="time">
            Time
          </label>
          <input id="time" type="time" className="input" value={form.time} onChange={set('time')} />
        </div>
      </div>
      {nextClasses.length > 0 && (
        <div className="-mt-1 flex flex-wrap items-center gap-2" role="group" aria-label="Set the due time to a class">
          <span className="text-[15px] text-ink-soft">Due before:</span>
          {nextClasses.map((c, i) => {
            const start = new Date(c.starts_at)
            const date = toDateInput(start)
            const time = toTimeInput(start)
            const active = form.date === date && form.time === time
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setForm((f) => ({ ...f, date, time }))
                  setErrors((e) => ({ ...e, date: undefined }))
                }}
                className={`rounded-full border-2 px-3 py-1.5 text-[15px] leading-tight font-medium transition ${
                  active ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                }`}
              >
                {i === 0 ? 'Next class' : 'Class after'}, {classWhen(c)}
              </button>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="priority">
            Priority
          </label>
          <select id="priority" className="input" value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="weightage">
            Weightage (%)
          </label>
          <input
            id="weightage"
            type="number"
            min="0"
            max="100"
            inputMode="decimal"
            className={`input ${errors.weightage ? 'input-error' : ''}`}
            placeholder="e.g. 20"
            value={form.weightage}
            onChange={set('weightage')}
          />
          {errors.weightage && <p className="field-error">{errors.weightage}</p>}
        </div>
      </div>

      <div className={`grid gap-3 ${editing ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <div>
          <label className="label" htmlFor="submission">
            Submit via
          </label>
          <select id="submission" className="input" value={form.submission_mode} onChange={set('submission_mode')}>
            <option value="">Not specified</option>
            {SUBMISSION_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        {editing && (
          <div>
            <label className="label" htmlFor="status">
              Status
            </label>
            <select id="status" className="input" value={form.status} onChange={set('status')}>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="rounded-lg bg-wall p-3.5">
        <label className="flex cursor-pointer items-center gap-3 text-base font-medium text-ink">
          <input
            type="checkbox"
            checked={form.is_group}
            onChange={set('is_group')}
            className="h-4 w-4 rounded accent-ink"
          />
          This is a group task
        </label>
        {form.is_group && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="group_name">
                Group name
              </label>
              <input
                id="group_name"
                className="input"
                placeholder="e.g. Group 4"
                value={form.group_name}
                onChange={set('group_name')}
              />
            </div>
            <div>
              <label className="label" htmlFor="group_members">
                Members
              </label>
              <input
                id="group_members"
                className="input"
                placeholder="Names, separated by commas"
                value={form.group_members}
                onChange={set('group_members')}
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea
          id="notes"
          rows={3}
          className="input resize-none"
          placeholder="Instructions, word limit, links…"
          value={form.notes}
          onChange={set('notes')}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
          {editing ? 'Save changes' : 'Add task'}
        </button>
      </div>
    </form>
  )
}

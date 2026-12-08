import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, RotateCw } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useNow } from '../hooks/useNow'
import { isDone, isOverdue } from '../lib/deadline'
import Buddy from '../components/Buddy'
import Modal from '../components/Modal'
import CourseForm from '../components/CourseForm'
import SampleDataButton from '../components/SampleDataButton'
import TermTabs from '../components/TermTabs'

export default function Courses() {
  const { termCourses: courses, tasks, term, loading, error, reload, deleteCourse, friendlyError } = useData()
  const toast = useToast()
  const now = useNow()
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new, object = edit

  const statsByCourse = useMemo(() => {
    const map = {}
    for (const t of tasks) {
      if (!t.course_id) continue
      const s = (map[t.course_id] ??= { pending: 0, overdue: 0, done: 0 })
      if (isDone(t)) s.done++
      else if (isOverdue(t, now)) s.overdue++
      else s.pending++
    }
    return map
  }, [tasks, now])

  async function handleDelete(course) {
    const ok = window.confirm(`Delete "${course.name}"? Its tasks will stay on your dashboard, just without a subject.`)
    if (!ok) return
    try {
      await deleteCourse(course.id)
      toast('Subject deleted')
    } catch (err) {
      toast(friendlyError(err), 'error')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="title pt-1 text-[1.7rem] sm:text-3xl">Subjects</h1>
          <p className="mt-1 text-base text-ink-soft">
            {courses.length === 0
              ? `Add the subjects you’re taking in Term ${term}.`
              : `${courses.length} subject${courses.length === 1 ? '' : 's'} in Term ${term}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <TermTabs showCounts={false} />
          <button className="btn-primary" onClick={() => setEditing(null)}>
            <Plus size={18} strokeWidth={3} /> Add subject
          </button>
        </div>
      </div>

      {error && (
        <div className="notice-error mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button className="btn-secondary shrink-0" onClick={reload}>
            <RotateCw size={15} /> Try again
          </button>
        </div>
      )}

      <section className="mt-6">
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-36 animate-pulse bg-wall-deep" />
            ))}
          </div>
        ) : courses.length === 0 && !error ? (
          <div className="card flex flex-col items-center px-6 py-14 text-center">
            <Buddy mood="later" level={0} className="h-28 w-auto text-transparent" />
            <h2 className="mt-4 title text-2xl">No subjects in Term {term} yet</h2>
            <p className="mt-1.5 max-w-sm text-base text-ink-soft">
              Add each subject once, then add tasks under it. Each subject gets its own colour on the dashboard.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <button className="btn-primary" onClick={() => setEditing(null)}>
                <Plus size={18} /> Add a subject
              </button>
              {term === 2 && <SampleDataButton />}
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const s = statsByCourse[c.id] ?? { pending: 0, overdue: 0, done: 0 }
              const total = s.pending + s.overdue + s.done
              return (
                <article key={c.id} className="card flex flex-col overflow-hidden">
                  <div className="h-3" style={{ backgroundColor: c.color }} />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="title text-xl">{c.name}</h2>
                      <div className="-mt-1 -mr-2 flex shrink-0">
                        <button
                          onClick={() => setEditing(c)}
                          aria-label={`Edit ${c.name}`}
                          className="rounded-lg p-2 text-ink-faint hover:bg-wall hover:text-ink"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          onClick={() => handleDelete(c)}
                          aria-label={`Delete ${c.name}`}
                          className="rounded-lg p-2 text-ink-faint hover:bg-rani-soft hover:text-rani"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                    <p className="flex flex-wrap gap-x-3 text-[15px] text-ink-soft">
                      {c.code && <span className="font-semibold text-ink">{c.code}</span>}
                      {c.faculty && <span>{c.faculty}</span>}
                      {c.credits != null && <span>{Number(c.credits)} credits</span>}
                    </p>
                    <p className="mt-auto flex flex-wrap gap-x-3 pt-5 text-base">
                      {total === 0 ? (
                        <span className="text-ink-soft">No tasks yet</span>
                      ) : (
                        <>
                          <span>
                            <strong>{s.pending}</strong> upcoming
                          </span>
                          {s.overdue > 0 && (
                            <span className="text-rani">
                              <strong>{s.overdue}</strong> overdue
                            </span>
                          )}
                          <span>
                            <strong>{s.done}</strong> done
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <Modal
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={editing ? 'Edit subject' : `Add a Term ${term} subject`}
      >
        {editing !== undefined && <CourseForm course={editing} onDone={() => setEditing(undefined)} />}
      </Modal>
    </div>
  )
}

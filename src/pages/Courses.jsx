import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, BookOpen, User, RotateCw } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useNow } from '../hooks/useNow'
import { isDone, isOverdue } from '../lib/deadline'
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
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">Subjects</h1>
          <p className="mt-1 text-sm text-slate-500">
            {courses.length === 0
              ? `Add the subjects you’re taking in Term ${term}.`
              : `${courses.length} subject${courses.length === 1 ? '' : 's'} in Term ${term}`}
          </p>
        </div>
        <button className="btn-primary" onClick={() => setEditing(null)}>
          <Plus size={18} /> <span className="hidden sm:inline">Add subject</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      <div className="mt-6">
        <TermTabs showCounts={false} />
      </div>

      {error && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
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
              <div key={i} className="card h-36 animate-pulse bg-slate-100/60" />
            ))}
          </div>
        ) : courses.length === 0 && !error ? (
          <div className="card flex flex-col items-center px-6 py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <BookOpen size={26} />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">No subjects in Term {term} yet</h2>
            <p className="mt-1.5 max-w-sm text-sm text-slate-500">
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
          <div key={term} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c, i) => {
              const s = statsByCourse[c.id] ?? { pending: 0, overdue: 0, done: 0 }
              const total = s.pending + s.overdue + s.done
              return (
                <article
                  key={c.id}
                  className="card rise group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                  style={{ '--i': i, '--tw-shadow-color': `${c.color}33` }}
                >
                  <span
                    className="absolute inset-x-0 top-0 h-1.5 transition-all duration-300 group-hover:h-2.5"
                    style={{ backgroundColor: c.color }}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {c.code && (
                        <span
                          className="inline-block rounded-md px-2 py-0.5 text-xs font-bold"
                          style={{ backgroundColor: `${c.color}1a`, color: c.color }}
                        >
                          {c.code}
                        </span>
                      )}
                      <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900">{c.name}</h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        {c.faculty && (
                          <>
                            <User size={12} /> {c.faculty}
                          </>
                        )}
                        {c.faculty && c.credits != null && <span>·</span>}
                        {c.credits != null && <span>{Number(c.credits)} credits</span>}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <button
                        onClick={() => setEditing(c)}
                        aria-label={`Edit ${c.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        aria-label={`Delete ${c.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-4 text-xs">
                    <span>
                      <strong className="block font-display text-2xl text-slate-900">{s.pending}</strong>
                      <span className="text-slate-500">upcoming</span>
                    </span>
                    <span>
                      <strong className={`block font-display text-2xl ${s.overdue ? 'text-red-600' : 'text-slate-900'}`}>
                        {s.overdue}
                      </strong>
                      <span className="text-slate-500">overdue</span>
                    </span>
                    <span>
                      <strong className="block font-display text-2xl text-slate-900">{s.done}</strong>
                      <span className="text-slate-500">done</span>
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="bar-grow h-full rounded-full"
                      style={{
                        width: total ? `${(s.done / total) * 100}%` : '0%',
                        backgroundColor: c.color,
                        animationDelay: `${Math.min(i, 10) * 45 + 200}ms`,
                      }}
                    />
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

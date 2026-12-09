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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c, i) => {
              const s = statsByCourse[c.id] ?? { pending: 0, overdue: 0, done: 0 }
              const total = s.pending + s.overdue + s.done
              return (
                <article key={c.id} className="card relative flex gap-4 p-5">
                  <SubjectBadge course={c} tilt={i % 2 ? 4 : -5} />
                  <div className="min-w-0 flex-1">
                    <h2 className="title pr-16 text-xl">{c.name}</h2>
                    {(c.faculty || c.credits != null) && (
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-[15px] text-ink-soft">
                        {c.faculty && <span>{c.faculty}</span>}
                        {c.credits != null && <span>{Number(c.credits)} credits</span>}
                      </p>
                    )}
                    {total > 0 && <Glasses {...s} />}
                    <p className="mt-1.5 text-[15px] text-ink-soft">
                      {total === 0 ? (
                        'No tasks yet'
                      ) : (
                        <>
                          <strong className="font-semibold text-ink">{s.done}</strong> of {total} done
                          {s.overdue > 0 && <span className="ml-2 font-semibold text-rani">{s.overdue} late</span>}
                        </>
                      )}
                    </p>
                  </div>
                  <div className="absolute top-3 right-3 flex">
                    <button
                      onClick={() => setEditing(c)}
                      aria-label={`Edit ${c.name}`}
                      title="Edit"
                      className="rounded-lg p-2 text-ink-faint hover:bg-wall hover:text-ink"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      onClick={() => handleDelete(c)}
                      aria-label={`Delete ${c.name}`}
                      title="Delete"
                      className="rounded-lg p-2 text-ink-faint hover:bg-rani-soft hover:text-rani"
                    >
                      <Trash2 size={17} />
                    </button>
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

// Dark or white lettering, whichever reads better on the subject's colour
function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex?.slice(i, i + 2) || '88', 16) / 255)
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  return (L + 0.05) / 0.0687 > 1.05 / (L + 0.05) ? '#14332b' : '#fff'
}

// The subject's short code, painted on a round sign in its colour
function SubjectBadge({ course, tilt }) {
  const label = course.code || course.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 4)
  return (
    <span
      aria-hidden="true"
      className={`font-display grid h-16 w-16 shrink-0 place-items-center rounded-full pt-1 leading-none font-extrabold ${
        label.length > 3 ? 'text-lg' : 'text-[22px]'
      }`}
      style={{ backgroundColor: course.color, color: textOn(course.color), transform: `rotate(${tilt}deg)` }}
    >
      {label.toUpperCase()}
    </span>
  )
}

// One little chai glass per task: full when it's done, empty while it's open, pink rim when it's late
const MAX_GLASSES = 12
function Glasses({ done, pending, overdue }) {
  const list = [...Array(done).fill('done'), ...Array(overdue).fill('late'), ...Array(pending).fill('open')]
  const shown = list.slice(0, MAX_GLASSES)
  return (
    <div aria-hidden="true" className="mt-3 flex flex-wrap items-end gap-1">
      {shown.map((kind, i) => (
        <svg key={i} viewBox="0 0 14 18" className="h-[18px] w-[14px]">
          {kind === 'done' && <path d="M2.4 6h9.2l-1.1 10H3.5z" fill="#c98646" />}
          <path
            d="M1 1.5h12L11.4 16.5H2.6z"
            fill="none"
            stroke={kind === 'late' ? '#d81b5b' : '#14332b'}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      ))}
      {list.length > MAX_GLASSES && (
        <span className="ml-0.5 text-sm font-semibold text-ink-soft">+{list.length - MAX_GLASSES}</span>
      )}
    </div>
  )
}

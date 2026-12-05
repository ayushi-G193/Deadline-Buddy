import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  CalendarClock,
  RotateCw,
  PartyPopper,
  BookOpen,
  X,
  GraduationCap,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useNow } from '../hooks/useNow'
import { isDone, isDueNext7Days, isDueToday, isOverdue, sectionOf, SECTION_ORDER, weekProgress } from '../lib/deadline'
import { TASK_TYPES, PRIORITIES } from '../lib/constants'
import TaskCard from '../components/TaskCard'
import TaskForm from '../components/TaskForm'
import Modal from '../components/Modal'
import SampleDataButton from '../components/SampleDataButton'
import TermTabs from '../components/TermTabs'
import Hero from '../components/Hero'
import { useSlider } from '../hooks/useSlider'
import CourseForm from '../components/CourseForm'
import ProgrammeForm from '../components/ProgrammeForm'

const VIEWS = [
  { key: 'upcoming', label: 'Upcoming', short: 'Upcoming' },
  { key: 'overdue', label: 'Overdue', short: 'Overdue' },
  { key: 'completed', label: 'Completed', short: 'Done' },
  { key: 'all', label: 'All', short: 'All' },
]

const EMPTY_FILTERS = { q: '', course: '', type: '', priority: '' }

function matchesView(task, view, now) {
  if (view === 'upcoming') return !isDone(task) && !isOverdue(task, now)
  if (view === 'overdue') return isOverdue(task, now)
  if (view === 'completed') return isDone(task)
  return true
}

export default function Dashboard() {
  const { profile } = useAuth()
  const {
    tasks: allTasks,
    termTasks: tasks,
    termCourses: courses,
    courseById,
    term,
    loading,
    error,
    reload,
  } = useData()
  const now = useNow()
  const [view, setView] = useState('upcoming')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new task, object = edit
  const [presetCourse, setPresetCourse] = useState('') // subject picked when adding from a subject card
  const [addingSubject, setAddingSubject] = useState(false)

  // A new term starts with no subject filter
  useEffect(() => setFilters((f) => ({ ...f, course: '' })), [term])

  const newTask = (courseId = '') => {
    setPresetCourse(courseId)
    setEditing(null)
  }

  const subjectStats = useMemo(() => {
    const map = {}
    for (const t of tasks) {
      if (!t.course_id) continue
      const s = (map[t.course_id] ??= { open: 0, overdue: 0 })
      if (isOverdue(t, now)) s.overdue++
      else if (!isDone(t)) s.open++
    }
    return map
  }, [tasks, now])

  const stats = useMemo(
    () => ({
      today: tasks.filter((t) => isDueToday(t, now)).length,
      week: tasks.filter((t) => isDueNext7Days(t, now)).length,
      overdue: tasks.filter((t) => isOverdue(t, now)).length,
      done: tasks.filter(isDone).length,
    }),
    [tasks, now],
  )

  const progress = useMemo(() => weekProgress(tasks, now), [tasks, now])

  const viewCounts = useMemo(
    () => Object.fromEntries(VIEWS.map((v) => [v.key, tasks.filter((t) => matchesView(t, v.key, now)).length])),
    [tasks, now],
  )

  const sections = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    const visible = tasks.filter((t) => {
      if (!matchesView(t, view, now)) return false
      if (filters.course && t.course_id !== filters.course) return false
      if (filters.type && t.type !== filters.type) return false
      if (filters.priority && t.priority !== filters.priority) return false
      if (q) {
        const c = courseById[t.course_id]
        const haystack = [t.title, t.notes, t.group_name, c?.name, c?.code]
        if (!haystack.some((s) => s?.toLowerCase().includes(q))) return false
      }
      return true
    })
    const groups = {}
    for (const t of visible) (groups[sectionOf(t, now)] ??= []).push(t)
    if (groups.Completed) {
      groups.Completed.sort((a, b) => new Date(b.completed_at || b.due_at) - new Date(a.completed_at || a.due_at))
    }
    return SECTION_ORDER.filter((name) => groups[name]).map((name) => ({ name, tasks: groups[name] }))
  }, [tasks, view, filters, now, courseById])

  const filtersActive = Object.values(filters).some(Boolean)
  const firstName = profile?.name?.split(' ')[0]
  const [viewRowRef, viewSlider] = useSlider(VIEWS.findIndex((v) => v.key === view))
  // Changing what's shown replays the card cascade
  const listKey = `${term}-${view}-${filters.course}-${filters.type}-${filters.priority}`

  return (
    <div>
      <Hero
        name={firstName}
        tasks={tasks}
        courseById={courseById}
        stats={stats}
        progress={progress}
        loading={loading}
        onAdd={() => newTask()}
        onView={(v) => {
          setView(v)
          document.getElementById('task-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
      />

      {/* Terms */}
      <section className="mt-5">
        <TermTabs />
      </section>

      {/* Students who signed up before programmes existed pick theirs once */}
      {profile && !profile.programme && (
        <section className="card mt-5 border-indigo-200 bg-indigo-50/40 p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
              <GraduationCap size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Which programme are you in?</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                We&apos;ll add your programme&apos;s subjects, so you can start adding tasks straight away.
              </p>
            </div>
          </div>
          <div className="mt-4 max-w-md">
            <ProgrammeForm submitLabel="Add my subjects" />
          </div>
        </section>
      )}

      {/* Subjects in this term */}
      {(!profile || profile.programme) && (
        <section className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">
              Term {term} subjects
              {courses.length > 0 && (
                <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-sans text-xs font-semibold text-slate-600">
                  {courses.length}
                </span>
              )}
            </h2>
            {courses.length > 0 && (
              <button
                className="text-sm font-semibold text-indigo-600 hover:underline"
                onClick={() => setAddingSubject(true)}
              >
                + Add subject
              </button>
            )}
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="card h-[88px] animate-pulse bg-slate-100/60" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <div className="card flex flex-col items-center gap-3 px-6 py-8 text-center sm:flex-row sm:text-left">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <BookOpen size={20} />
              </span>
              <div className="flex-1">
                <p className="font-semibold text-slate-800">No subjects in Term {term} yet</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  Add this term&apos;s subjects, then add tasks under each one.
                </p>
              </div>
              <button className="btn-secondary shrink-0" onClick={() => setAddingSubject(true)}>
                <Plus size={16} /> Add subject
              </button>
            </div>
          ) : (
            <div key={term} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {courses.map((c, i) => {
                const st = subjectStats[c.id] ?? { open: 0, overdue: 0 }
                const selected = filters.course === c.id
                return (
                  <div
                    key={c.id}
                    className={`card rise group/subject relative flex flex-col overflow-hidden transition duration-200 ${
                      selected ? 'ring-2 ring-offset-2 ring-offset-paper' : 'hover:-translate-y-1 hover:shadow-lg'
                    }`}
                    style={{
                      '--i': i,
                      ...(selected
                        ? { '--tw-ring-color': c.color, backgroundColor: `${c.color}0f` }
                        : { '--tw-shadow-color': `${c.color}33` }),
                    }}
                  >
                    <span
                      className="absolute inset-y-0 left-0 w-1.5 transition-all duration-300 group-hover/subject:w-2.5"
                      style={{ backgroundColor: c.color }}
                    />
                    <button
                      onClick={() => setFilters((f) => ({ ...f, course: selected ? '' : c.id }))}
                      className="flex-1 py-3 pl-4 pr-10 text-left"
                      aria-pressed={selected}
                      title={selected ? 'Show all subjects' : `Show only ${c.name}`}
                    >
                      <span className="block text-xs font-bold" style={{ color: c.color }}>
                        {c.code || 'Subject'}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[13px] font-semibold leading-snug text-slate-800">
                        {c.name}
                      </span>
                      <span className="mt-1.5 block text-xs text-slate-500">
                        {st.open} open
                        {st.overdue > 0 && <span className="font-semibold text-red-600"> · {st.overdue} overdue</span>}
                      </span>
                    </button>
                    <button
                      onClick={() => newTask(c.id)}
                      aria-label={`Add a task for ${c.name}`}
                      title={`Add a task for ${c.name}`}
                      className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg bg-slate-50 text-slate-500 transition hover:bg-indigo-600 hover:text-white"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Error */}
      {error && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button className="btn-secondary shrink-0" onClick={reload}>
            <RotateCw size={15} /> Try again
          </button>
        </div>
      )}

      {/* View tabs + filters */}
      <section id="task-list" className="mt-8 scroll-mt-20">
        <div ref={viewRowRef} className="relative flex gap-1 overflow-x-auto rounded-xl bg-slate-200/60 p-1">
          <span className="slider rounded-lg bg-white shadow-sm" style={viewSlider} aria-hidden="true" />
          {VIEWS.map((v) => (
            <button
              key={v.key}
              data-slide
              onClick={() => setView(v.key)}
              className={`relative z-10 flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-[13px] font-semibold transition-colors duration-300 sm:gap-1.5 sm:px-3 sm:text-sm ${
                view === v.key ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="sm:hidden">{v.short}</span>
              <span className="hidden sm:inline">{v.label}</span>
              <span
                className={`rounded-full px-1.5 text-xs ${
                  v.key === 'overdue' && viewCounts.overdue > 0
                    ? 'bg-red-100 text-red-700'
                    : 'bg-slate-200/70 text-slate-500'
                }`}
              >
                {viewCounts[v.key]}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
          <label className="relative col-span-2 sm:col-span-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search tasks, courses, groups…"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              aria-label="Search"
            />
          </label>
          <select
            className="input col-span-2 sm:col-span-1 sm:w-40"
            value={filters.course}
            onChange={(e) => setFilters((f) => ({ ...f, course: e.target.value }))}
            aria-label="Filter by course"
          >
            <option value="">All subjects</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code || c.name}
              </option>
            ))}
          </select>
          <select
            className="input sm:w-36"
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
            aria-label="Filter by type"
          >
            <option value="">All types</option>
            {TASK_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select
            className="input sm:w-36"
            value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
            aria-label="Filter by priority"
          >
            <option value="">Any priority</option>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {filters.course && courseById[filters.course] && (
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          Showing <strong className="text-slate-900">{courseById[filters.course].name}</strong>
          <button
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            onClick={() => setFilters((f) => ({ ...f, course: '' }))}
          >
            <X size={12} /> All subjects
          </button>
        </div>
      )}

      {/* Task list */}
      <section className="mt-6 space-y-8">
        {loading ? (
          <div className="space-y-3" aria-label="Loading tasks">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-24 animate-pulse bg-slate-100/60" />
            ))}
          </div>
        ) : tasks.length === 0 && !error ? (
          <div className="card flex flex-col items-center px-6 py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <CalendarClock size={26} />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">No deadlines in Term {term} yet</h2>
            <p className="mt-1.5 max-w-sm text-sm text-slate-500">
              {courses.length > 0
                ? 'Tap + on a subject above to add its first assignment, quiz, presentation or exam.'
                : 'Add your first assignment, quiz, presentation or exam.'}
              {allTasks.length === 0 && ' Or load sample data to see how DeadlineBuddy works.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <button className="btn-primary" onClick={() => newTask()}>
                <Plus size={18} /> Add your first task
              </button>
              {allTasks.length === 0 && <SampleDataButton />}
            </div>
          </div>
        ) : sections.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-12 text-center">
            {filtersActive ? (
              <>
                <Search size={24} className="text-slate-300" />
                <p className="mt-3 font-semibold text-slate-700">No tasks match these filters</p>
                <button
                  className="mt-3 text-sm font-semibold text-indigo-600 hover:underline"
                  onClick={() => setFilters(EMPTY_FILTERS)}
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <PartyPopper size={26} className="text-emerald-500" />
                <p className="mt-3 font-semibold text-slate-700">
                  {view === 'overdue'
                    ? 'Nothing overdue. Well done!'
                    : view === 'completed'
                      ? 'Nothing completed yet'
                      : 'You’re all caught up'}
                </p>
              </>
            )}
          </div>
        ) : (
          sections.map((s, si) => {
            // Number cards across sections so the cascade runs top to bottom
            const offset = sections.slice(0, si).reduce((n, x) => n + x.tasks.length, 0)
            return (
              <div key={`${listKey}-${s.name}`}>
                <h2
                  className={`mb-3 flex items-center gap-2 font-display text-lg font-semibold ${
                    s.name === 'Overdue' ? 'text-red-600' : 'text-slate-900'
                  }`}
                >
                  {s.name === 'Overdue' && <span className="live-dot h-2 w-2 rounded-full bg-red-500" />}
                  {s.name}
                  <span
                    className={`rounded-full px-2 py-0.5 font-sans text-xs font-semibold ${
                      s.name === 'Overdue' ? 'bg-red-100 text-red-700' : 'bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {s.tasks.length}
                  </span>
                </h2>
                <div className="space-y-3">
                  {s.tasks.map((t, i) => (
                    <TaskCard key={t.id} task={t} now={now} onEdit={setEditing} index={offset + i} />
                  ))}
                </div>
              </div>
            )
          })
        )}
      </section>

      {/* Floating add button on phones */}
      <button
        onClick={() => newTask()}
        aria-label="Add task"
        className="fixed bottom-6 right-5 z-40 grid h-14 w-14 place-items-center rounded-2xl bg-signal text-ink shadow-lg shadow-indigo-900/30 transition active:scale-90 sm:hidden"
      >
        <Plus size={26} />
      </button>

      <Modal
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={editing ? 'Edit task' : 'Add a task'}
      >
        {editing !== undefined && (
          <TaskForm task={editing} defaultCourseId={presetCourse} onDone={() => setEditing(undefined)} />
        )}
      </Modal>

      <Modal open={addingSubject} onClose={() => setAddingSubject(false)} title={`Add a Term ${term} subject`}>
        {addingSubject && <CourseForm course={null} onDone={() => setAddingSubject(false)} />}
      </Modal>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Search,
  AlertTriangle,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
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
import CourseForm from '../components/CourseForm'
import ProgrammeForm from '../components/ProgrammeForm'

const VIEWS = [
  { key: 'upcoming', label: 'Upcoming', short: 'Upcoming' },
  { key: 'overdue', label: 'Overdue', short: 'Overdue' },
  { key: 'completed', label: 'Completed', short: 'Done' },
  { key: 'all', label: 'All', short: 'All' },
]

const EMPTY_FILTERS = { q: '', course: '', type: '', priority: '' }

function greeting(now) {
  const h = now.getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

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

  // A new term or programme starts with no subject filter
  useEffect(() => setFilters((f) => ({ ...f, course: '' })), [term, profile?.programme])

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
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0

  const SUMMARY = [
    {
      key: 'today',
      label: 'Due today',
      value: stats.today,
      icon: CalendarClock,
      tone: 'text-amber-600 bg-amber-50',
      goTo: 'upcoming',
    },
    {
      key: 'week',
      label: 'Next 7 days',
      value: stats.week,
      icon: CalendarRange,
      tone: 'text-indigo-600 bg-indigo-50',
      goTo: 'upcoming',
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: stats.overdue,
      icon: AlertTriangle,
      tone: 'text-red-600 bg-red-50',
      goTo: 'overdue',
    },
    {
      key: 'done',
      label: 'Completed',
      value: stats.done,
      icon: CheckCircle2,
      tone: 'text-emerald-600 bg-emerald-50',
      goTo: 'completed',
    },
  ]

  return (
    <div>
      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {greeting(now)}
            {firstName ? `, ${firstName}` : ''}
          </h1>
        </div>
        <button className="btn-primary hidden sm:inline-flex" onClick={() => newTask()}>
          <Plus size={18} /> Add task
        </button>
      </div>

      {/* Terms */}
      <section className="mt-6">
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
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Term {term} subjects{courses.length > 0 && <span className="font-semibold"> · {courses.length}</span>}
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
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {courses.map((c) => {
                const st = subjectStats[c.id] ?? { open: 0, overdue: 0 }
                const selected = filters.course === c.id
                return (
                  <div
                    key={c.id}
                    className={`card relative flex flex-col overflow-hidden transition ${
                      selected ? 'ring-2 ring-offset-1' : 'hover:-translate-y-0.5 hover:shadow-md'
                    }`}
                    style={selected ? { '--tw-ring-color': c.color } : undefined}
                  >
                    <span className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: c.color }} />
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

      {/* Summary cards */}
      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {SUMMARY.map(({ key, label, value, icon: Icon, tone, goTo }) => (
          <button
            key={key}
            onClick={() => setView(goTo)}
            className="card flex items-center gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
              <Icon size={20} />
            </span>
            <span>
              <span className="block text-2xl font-bold leading-none text-slate-900">{loading ? '–' : value}</span>
              <span className="mt-1 block text-xs font-medium text-slate-500">{label}</span>
            </span>
          </button>
        ))}
      </section>

      {/* Weekly progress */}
      <section className="card mt-3 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-800">This week&apos;s progress</span>
          <span className="text-slate-500">
            {progress.total === 0 ? 'Nothing due this week' : `${progress.done} of ${progress.total} done · ${pct}%`}
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {/* View tabs + filters */}
      <section className="mt-8">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-[13px] font-semibold transition sm:gap-1.5 sm:px-3 sm:text-sm ${
                view === v.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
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
                ? 'Tap + on a subject above to add its first assignment, quiz, presentation, project or exam.'
                : 'Add your first assignment, quiz, presentation, project or exam.'}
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
          sections.map((s) => (
            <div key={s.name}>
              <h2
                className={`mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                  s.name === 'Overdue' ? 'text-red-600' : 'text-slate-400'
                }`}
              >
                {s.name}
                <span className="font-semibold">· {s.tasks.length}</span>
              </h2>
              <div className="space-y-3">
                {s.tasks.map((t) => (
                  <TaskCard key={t.id} task={t} now={now} onEdit={setEditing} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Floating add button on phones */}
      <button
        onClick={() => newTask()}
        aria-label="Add task"
        className="fixed bottom-6 right-5 z-40 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-300 transition active:scale-95 sm:hidden"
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

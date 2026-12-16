import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, RotateCw, SlidersHorizontal, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useNow } from '../hooks/useNow'
import { dayKey, isDone, isOverdue, sectionOf, SECTION_ORDER, weekProgress } from '../lib/deadline'
import { TASK_TYPES, PRIORITIES } from '../lib/constants'
import Buddy from '../components/Buddy'
import NextUp from '../components/NextUp'
import WeekStrip from '../components/WeekStrip'
import SubjectBoard from '../components/SubjectBoard'
import TaskCard from '../components/TaskCard'
import TaskForm from '../components/TaskForm'
import Modal from '../components/Modal'
import SampleDataButton from '../components/SampleDataButton'
import TermTabs from '../components/TermTabs'
import CourseForm from '../components/CourseForm'
import ClassesCard from '../components/ClassesCard'
import { useTimetable } from '../context/TimetableContext'
import ProgrammeForm from '../components/ProgrammeForm'

const VIEWS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'completed', label: 'Done' },
  { key: 'all', label: 'All' },
]

const EMPTY_FILTERS = { q: '', course: '', type: '', priority: '', day: '' }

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
  const { classes = [] } = useTimetable() ?? {}
  const listRef = useRef(null)
  const [view, setView] = useState('upcoming')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new task, object = edit
  const [presetCourse, setPresetCourse] = useState('') // subject picked when adding from a subject card
  const [addingSubject, setAddingSubject] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  // A new term or programme starts with no subject or day filter
  useEffect(() => setFilters((f) => ({ ...f, course: '', day: '' })), [term, profile?.programme])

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

  // The panel at the top: the next thing due. If only overdue work is left, the most recent of those.
  const overdue = useMemo(() => tasks.filter((t) => isOverdue(t, now)), [tasks, now])
  const nextTask = useMemo(
    () => tasks.find((t) => !isDone(t) && !isOverdue(t, now)) ?? overdue[overdue.length - 1],
    [tasks, overdue, now],
  )

  const progress = useMemo(() => weekProgress(tasks, now), [tasks, now])

  const viewCounts = useMemo(
    () => Object.fromEntries(VIEWS.map((v) => [v.key, tasks.filter((t) => matchesView(t, v.key, now)).length])),
    [tasks, now],
  )

  const sections = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    const visible = tasks.filter((t) => {
      // A day picked on the week strip wins over the Upcoming / Overdue / Done tabs
      if (filters.day ? isDone(t) || dayKey(t.due_at) !== filters.day : !matchesView(t, view, now)) return false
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
  const searchActive = Boolean(filters.q || filters.type || filters.priority)
  const firstName = profile?.name?.split(' ')[0]
  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }))

  function showView(key) {
    setView(key)
    setFilter('day', '')
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="title pt-1 text-[1.7rem] sm:text-3xl">
          {greeting(now)}
          {firstName ? `, ${firstName}` : ''}
        </h1>
        <div className="flex items-center gap-4">
          <TermTabs />
          <button className="btn-primary hidden sm:inline-flex" onClick={() => newTask()}>
            <Plus size={18} strokeWidth={3} /> Add task
          </button>
        </div>
      </div>

      {error && (
        <div className="notice-error mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button className="btn-secondary shrink-0" onClick={reload}>
            <RotateCw size={16} /> Try again
          </button>
        </div>
      )}

      {/* Students who signed up before programmes existed pick theirs once */}
      {profile && !profile.programme && (
        <section className="card mt-5 p-5 sm:p-6">
          <h2 className="title text-2xl">Which programme are you in?</h2>
          <p className="mt-1 text-ink-soft">
            Your programme&apos;s subjects get added, so you can start adding tasks straight away.
          </p>
          <div className="mt-4 max-w-md">
            <ProgrammeForm submitLabel="Add my subjects" />
          </div>
        </section>
      )}

      <div className="mt-5">
        {loading ? (
          <div className="h-80 animate-pulse rounded-[28px] bg-wall-deep" aria-label="Loading tasks" />
        ) : (
          !error && (
            <NextUp
              task={nextTask}
              overdueCount={overdue.length}
              hasTasks={tasks.length > 0}
              onShowOverdue={() => {
                showView('overdue')
                listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              onAdd={() => newTask()}
            />
          )
        )}
      </div>

      {!loading && (tasks.length > 0 || classes.length > 0) && (
        <div className="mt-4">
          <WeekStrip
            tasks={tasks}
            courseById={courseById}
            now={now}
            selected={filters.day}
            onSelect={(day) => setFilter('day', day)}
            progress={progress}
          />
        </div>
      )}

      {/* The chai counter: the picked day's classes, right under the week strip */}
      {!loading && (
        <div className="mt-4 empty:hidden">
          <ClassesCard tasks={allTasks} now={now} day={filters.day} onSelectDay={(day) => setFilter('day', day)} />
        </div>
      )}

      <div
        ref={listRef}
        className="mt-6 grid scroll-mt-20 grid-cols-1 gap-5 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-7"
      >
        {!loading && (
          <div className="flex min-w-0 flex-col gap-5 lg:order-2">
            {courses.length > 0 && (
              <SubjectBoard
                courses={courses}
                stats={subjectStats}
                term={term}
                selected={filters.course}
                onSelect={(id) => setFilter('course', id)}
                onAddTask={newTask}
                onAddSubject={() => setAddingSubject(true)}
              />
            )}
            {!error && courses.length === 0 && profile?.programme && (
              <div className="card p-5">
                <h2 className="title text-xl">No subjects in Term {term} yet</h2>
                <p className="mt-1 text-ink-soft">Add this term&apos;s subjects, then add tasks under each one.</p>
                <button className="btn-secondary mt-4" onClick={() => setAddingSubject(true)}>
                  <Plus size={17} /> Add subject
                </button>
              </div>
            )}
          </div>
        )}

        <div className="min-w-0">
          {tasks.length > 0 && (
            <>
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex gap-3.5 max-[374px]:gap-1.5 sm:gap-6" role="group" aria-label="Show">
                  {VIEWS.map((v) => {
                    const active = view === v.key && !filters.day
                    return (
                      <button
                        key={v.key}
                        aria-pressed={active}
                        onClick={() => showView(v.key)}
                        className={`font-display border-b-4 pt-1 text-lg leading-7 max-[374px]:text-base font-bold whitespace-nowrap sm:text-xl ${
                          active ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                        }`}
                      >
                        {v.label}
                        <span
                          className={`ml-1 font-sans text-base font-medium ${v.key === 'all' ? 'hidden sm:inline' : ''} ${
                            v.key === 'overdue' && viewCounts.overdue > 0 ? 'text-rani' : ''
                          }`}
                        >
                          {viewCounts[v.key]}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <button
                  onClick={() => setFiltersOpen((o) => !o)}
                  aria-expanded={filtersOpen || searchActive}
                  aria-label="Search and filter"
                  title="Search and filter"
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                    filtersOpen || searchActive ? 'bg-ink text-white' : 'bg-white hover:bg-wall-deep'
                  }`}
                >
                  <SlidersHorizontal size={18} />
                </button>
              </div>

              {(filtersOpen || searchActive) && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_150px_150px]">
                  <input
                    className="input col-span-2 sm:col-span-1"
                    placeholder="Search tasks, subjects, groups"
                    value={filters.q}
                    onChange={(e) => setFilter('q', e.target.value)}
                    aria-label="Search"
                  />
                  <select
                    className="input"
                    value={filters.type}
                    onChange={(e) => setFilter('type', e.target.value)}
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
                    className="input"
                    value={filters.priority}
                    onChange={(e) => setFilter('priority', e.target.value)}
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
              )}

              {filtersActive && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {filters.day && (
                    <FilterChip onClear={() => setFilter('day', '')}>
                      {new Date(`${filters.day}T12:00`).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </FilterChip>
                  )}
                  {filters.course && courseById[filters.course] && (
                    <FilterChip onClear={() => setFilter('course', '')}>{courseById[filters.course].name}</FilterChip>
                  )}
                  <button className="text-link text-[15px]" onClick={() => setFilters(EMPTY_FILTERS)}>
                    Clear filters
                  </button>
                </div>
              )}
            </>
          )}

          <div className="mt-5 space-y-7">
            {loading ? (
              <div className="h-72 animate-pulse rounded-2xl bg-wall-deep" />
            ) : tasks.length === 0 ? (
              !error && (
                <div className="card p-6">
                  <h2 className="title text-2xl">No deadlines in Term {term} yet</h2>
                  <p className="mt-1 max-w-md text-ink-soft">
                    Add an assignment, quiz, presentation, project or exam and the clock starts.
                    {allTasks.length === 0 && ' Or load sample data to see how it works.'}
                  </p>
                  {allTasks.length === 0 && (
                    <div className="mt-5">
                      <SampleDataButton />
                    </div>
                  )}
                </div>
              )
            ) : sections.length === 0 ? (
              <div className="card flex items-center gap-5 p-6">
                <Buddy mood="clear" level={1} className="h-24 w-auto shrink-0 text-ink-faint" />
                <p className="title text-xl">
                  {filters.day && !searchActive && !filters.course
                    ? 'Nothing due that day.'
                    : filtersActive
                      ? 'No tasks match these filters.'
                      : view === 'overdue'
                        ? 'Nothing overdue.'
                        : view === 'completed'
                          ? 'Nothing done yet. Tick off a task and it lands here.'
                          : 'Nothing coming up.'}
                </p>
              </div>
            ) : (
              sections.map((s) => (
                <section key={s.name}>
                  <h2 className={`title mb-2 text-xl ${s.name === 'Overdue' ? 'text-rani-deep' : ''}`}>
                    {s.name === 'Completed' ? 'Done' : s.name}
                  </h2>
                  <ul className="card divide-y-2 divide-wall">
                    {s.tasks.map((t) => (
                      <TaskCard key={t.id} task={t} now={now} onEdit={setEditing} />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Floating add button on phones */}
      <button
        onClick={() => newTask()}
        aria-label="Add task"
        className="fixed right-5 bottom-6 z-40 grid h-16 w-16 place-items-center rounded-full border-4 border-wall bg-ink text-white transition active:scale-95 sm:hidden"
      >
        <Plus size={28} strokeWidth={3} />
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

function FilterChip({ children, onClear }) {
  return (
    <button
      onClick={onClear}
      className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[15px] leading-tight font-medium text-white hover:bg-leaf"
    >
      {children} <X size={15} aria-label="Remove filter" />
    </button>
  )
}

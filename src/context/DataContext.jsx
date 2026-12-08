import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { db } from '../lib/api'
import { sortTasks } from '../lib/deadline'
import { CURRENT_TERM, TERMS } from '../lib/constants'
import { SAMPLE_COURSES, buildSampleTasks } from '../lib/sampleData'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

const byName = (a, b) => a.name.localeCompare(b.name)

// Courses saved before terms existed have no term; treat them as the current term
export const termOfCourse = (course) => course?.term ?? CURRENT_TERM

const TERM_KEY = 'deadlinebuddy.term'
function savedTerm() {
  try {
    const t = Number(window.localStorage.getItem(TERM_KEY))
    return TERMS.includes(t) ? t : CURRENT_TERM
  } catch {
    return CURRENT_TERM
  }
}

const missingTermsSetup = (msg) =>
  /term|course_catalog|seed_term_subjects/i.test(msg) && /column|find|exist|schema cache/i.test(msg)

function friendlyError(err) {
  const msg = err?.message || 'Something went wrong'
  if (missingTermsSetup(msg) || /tasks_type_check/i.test(msg)) {
    return 'The database needs an update. Run supabase/terms_update.sql in the Supabase SQL Editor.'
  }
  if (/does not exist|could not find the table|schema cache/i.test(msg)) {
    return `${msg}. If this is a new setup, run supabase/schema.sql in the Supabase SQL Editor.`
  }
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the server. Check your internet connection.'
  return msg
}

export function DataProvider({ children }) {
  const { user, profile } = useAuth()
  const [allCourses, setCourses] = useState([]) // includes subjects from a programme the student has left
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [term, setTermState] = useState(savedTerm)
  const seeded = useRef(new Set()) // terms already checked this session

  const setTerm = (t) => {
    setTermState(t)
    try {
      window.localStorage.setItem(TERM_KEY, String(t))
    } catch {
      // Private browsing: the choice just isn't remembered
    }
  }

  // Add the term's subjects from the master list the first time a student opens it.
  // If the database hasn't had the Terms update yet, this quietly does nothing.
  const seedTerm = useCallback(async (t) => {
    if (seeded.current.has(t)) return 0
    seeded.current.add(t)
    try {
      return await db.seedTerm(t)
    } catch (err) {
      console.warn('Could not add this term’s subjects', err)
      return 0
    }
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      await seedTerm(term)
      const [c, t] = await Promise.all([db.listCourses(), db.listTasks()])
      setCourses(c)
      setTasks(t)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setLoading(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    seeded.current = new Set()
    if (user) reload()
    else {
      setCourses([])
      setTasks([])
    }
  }, [user?.id, reload]) // eslint-disable-line react-hooks/exhaustive-deps

  const programme = profile ? (profile.programme ?? null) : undefined

  // Only the current programme's subjects are offered. Subjects from a previous programme
  // stay in the database, so their tasks keep their labels and switching back restores them.
  const courses = useMemo(
    () => allCourses.filter((c) => !c.programme || !programme || c.programme === programme),
    [allCourses, programme],
  )

  // Once a student picks (or changes) their programme, add that programme's subjects
  // (not when the profile first loads: undefined -> value)
  const prevProgramme = useRef(programme)
  useEffect(() => {
    const prev = prevProgramme.current
    prevProgramme.current = programme
    if (prev === undefined || prev === programme || !user || !programme) return
    seeded.current = new Set()
    let active = true
    seedTerm(term).then(async () => {
      if (!active) return
      const c = await db.listCourses().catch(() => null)
      if (c && active) setCourses(c)
    })
    return () => {
      active = false
    }
  }, [programme]) // eslint-disable-line react-hooks/exhaustive-deps

  // Switching to a term for the first time: add its subjects, then refresh the course list
  useEffect(() => {
    if (!user || loading) return
    let active = true
    seedTerm(term).then(async (added) => {
      if (!added || !active) return
      const c = await db.listCourses().catch(() => null)
      if (c && active) setCourses(c)
    })
    return () => {
      active = false
    }
  }, [term, user?.id, loading]) // eslint-disable-line react-hooks/exhaustive-deps

  // ----- Tasks -----
  const addTask = async (row) => {
    const saved = await db.insert('tasks', row)
    setTasks((list) => sortTasks([...list, saved]))
    return saved
  }

  const updateTask = async (id, patch) => {
    const saved = await db.update('tasks', id, patch)
    setTasks((list) => sortTasks(list.map((t) => (t.id === id ? saved : t))))
    return saved
  }

  const deleteTask = async (id) => {
    await db.remove('tasks', id)
    setTasks((list) => list.filter((t) => t.id !== id))
  }

  const toggleDone = (task) =>
    updateTask(
      task.id,
      task.status === 'completed'
        ? { status: 'pending', completed_at: null }
        : { status: 'completed', completed_at: new Date().toISOString() },
    )

  // ----- Courses -----
  const addCourse = async (row) => {
    const saved = await db.insert('courses', { term, ...row })
    setCourses((list) => [...list, saved].sort(byName))
    return saved
  }

  const updateCourse = async (id, patch) => {
    const saved = await db.update('courses', id, patch)
    setCourses((list) => list.map((c) => (c.id === id ? saved : c)).sort(byName))
    return saved
  }

  const deleteCourse = async (id) => {
    await db.remove('courses', id)
    setCourses((list) => list.filter((c) => c.id !== id))
    // The database keeps the tasks but clears their course (on delete set null)
    setTasks((list) => list.map((t) => (t.course_id === id ? { ...t, course_id: null } : t)))
  }

  // ----- Demo data -----
  // Adds sample tasks to the student's own Term 2 subjects
  // (or adds the PGP Term 2 subjects first if they have none).
  const loadSampleData = async () => {
    const sampleTerm = SAMPLE_COURSES[0].term
    const existing = courses.filter((c) => termOfCourse(c) === sampleTerm)
    const newCourses = existing.length ? [] : await db.insertMany('courses', SAMPLE_COURSES)
    const newTasks = await db.insertMany('tasks', buildSampleTasks([...existing, ...newCourses]))
    setCourses((list) => [...list, ...newCourses].sort(byName))
    setTasks((list) => sortTasks([...list, ...newTasks]))
    setTerm(SAMPLE_COURSES[0].term)
  }

  const courseById = useMemo(() => Object.fromEntries(allCourses.map((c) => [c.id, c])), [allCourses])

  // A task's term is its subject's term. Tasks with no subject show in the current term.
  const termOfTask = useCallback(
    (task) => (task.course_id && courseById[task.course_id] ? termOfCourse(courseById[task.course_id]) : CURRENT_TERM),
    [courseById],
  )
  const termCourses = useMemo(() => courses.filter((c) => termOfCourse(c) === term), [courses, term])
  const termTasks = useMemo(() => tasks.filter((t) => termOfTask(t) === term), [tasks, term, termOfTask])
  const countsByTerm = useMemo(() => {
    const counts = Object.fromEntries(TERMS.map((t) => [t, 0]))
    for (const t of tasks) if (t.status !== 'completed') counts[termOfTask(t)]++
    return counts
  }, [tasks, termOfTask])

  const value = {
    courses,
    tasks,
    courseById,
    term,
    setTerm,
    termCourses,
    termTasks,
    termOfTask,
    countsByTerm,
    loading,
    error,
    reload,
    addTask,
    updateTask,
    deleteTask,
    toggleDone,
    addCourse,
    updateCourse,
    deleteCourse,
    loadSampleData,
    friendlyError,
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export const useData = () => useContext(DataContext)

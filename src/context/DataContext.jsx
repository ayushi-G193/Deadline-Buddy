import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { db } from '../lib/api'
import { sortTasks } from '../lib/deadline'
import { SAMPLE_COURSES, buildSampleTasks } from '../lib/sampleData'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

const byName = (a, b) => a.name.localeCompare(b.name)

function friendlyError(err) {
  const msg = err?.message || 'Something went wrong'
  if (/does not exist|could not find the table|schema cache/i.test(msg)) {
    return `${msg}. If this is a new setup, run supabase/schema.sql in the Supabase SQL Editor.`
  }
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the server. Check your internet connection.'
  return msg
}

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [c, t] = await Promise.all([db.listCourses(), db.listTasks()])
      setCourses(c)
      setTasks(t)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user) reload()
    else {
      setCourses([])
      setTasks([])
    }
  }, [user?.id, reload]) // eslint-disable-line react-hooks/exhaustive-deps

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
    const saved = await db.insert('courses', row)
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
  const loadSampleData = async () => {
    const newCourses = await db.insertMany('courses', SAMPLE_COURSES)
    const newTasks = await db.insertMany('tasks', buildSampleTasks(newCourses))
    setCourses((list) => [...list, ...newCourses].sort(byName))
    setTasks((list) => sortTasks([...list, ...newTasks]))
  }

  const courseById = useMemo(() => Object.fromEntries(courses.map((c) => [c.id, c])), [courses])

  const value = {
    courses,
    tasks,
    courseById,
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

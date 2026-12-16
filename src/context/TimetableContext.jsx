import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { timetable } from '../lib/api'
import { appCode } from '../lib/classes'
import { useAuth } from './AuthContext'
import { useData } from './DataContext'

// The section's class timetable. One student per section connects their Google Calendar link;
// the sync-timetables Edge Function keeps only that section's classes, and everyone in the
// section sees them here. If the database hasn't had supabase/timetable_update.sql yet,
// this stays switched off and the rest of the app works as before.

const TimetableContext = createContext(null)

const DAY = 24 * 60 * 60 * 1000
const STALE_AFTER = 6 * 60 * 60 * 1000 // refresh in the background if older than this

const notSetUp = (msg) => /my_timetable|class_sessions|timetable_sources|schema cache|does not exist|find the function/i.test(msg)

function syncError(err) {
  const msg = err?.message || ''
  if (/failed to send|not found|404|non-2xx/i.test(msg)) {
    return 'The sync-timetables function isn’t set up in Supabase yet. See the README, step 7.'
  }
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the server. Check your internet connection.'
  return msg || 'Could not refresh the timetable.'
}

export function TimetableProvider({ children }) {
  const { user, profile } = useAuth()
  const { courses, termCourses } = useData()
  const [available, setAvailable] = useState(undefined) // undefined = checking, false = database not set up
  const [status, setStatus] = useState(null)
  const [classes, setClasses] = useState([])
  const [syncing, setSyncing] = useState(false)
  const autoSynced = useRef(false)

  const load = useCallback(async () => {
    try {
      const s = await timetable.status()
      setStatus(s)
      setAvailable(true)
      if (s?.connected) {
        const now = Date.now()
        const list = await timetable.listClasses(
          new Date(now - DAY).toISOString(),
          new Date(now + 60 * DAY).toISOString(),
        )
        // Use the app's subject codes (e.g. the calendar's OS is the app's OWS)
        setClasses(list.map((c) => ({ ...c, course_code: appCode(c.course_code) })))
      } else {
        setClasses([])
      }
      return s
    } catch (err) {
      if (notSetUp(err?.message || '')) setAvailable(false)
      else console.warn('Could not load the timetable', err)
      return null
    }
  }, [])

  // Load when the student logs in or changes programme / section
  useEffect(() => {
    autoSynced.current = false
    if (user && profile?.programme) load()
    else {
      setStatus(null)
      setClasses([])
    }
  }, [user?.id, profile?.programme, profile?.section, load]) // eslint-disable-line react-hooks/exhaustive-deps

  // Read the calendar again now. Returns the sync result (classes found, or an error message).
  const refresh = useCallback(async () => {
    setSyncing(true)
    try {
      const result = await timetable.sync()
      await load()
      return result
    } catch (err) {
      throw new Error(syncError(err))
    } finally {
      setSyncing(false)
    }
  }, [load])

  // If nobody has refreshed in a while, do it quietly in the background
  // (the scheduled job does this too; this just means a missing schedule isn't noticed)
  useEffect(() => {
    if (!status?.connected || autoSynced.current) return
    const last = status.last_synced_at ? new Date(status.last_synced_at).getTime() : 0
    if (Date.now() - last < STALE_AFTER) return
    autoSynced.current = true
    refresh().catch(() => {})
  }, [status, refresh])

  // Saves the link. Call refresh() afterwards to read the calendar for the first time.
  const connect = useCallback(async (url) => {
    const s = await timetable.connect(url)
    autoSynced.current = true // the form refreshes straight away; no background refresh on top
    setStatus(s)
    return s
  }, [])

  const disconnect = useCallback(async () => {
    const s = await timetable.disconnect()
    setStatus(s)
    setClasses([])
  }, [])

  // Match a class's course code (IS, LEPM...) to the student's own subject, for its name and colour.
  // The current term's subjects win over other terms'.
  const courseByCode = useMemo(() => {
    const map = {}
    for (const c of [...courses, ...termCourses]) if (c.code) map[c.code.trim().toUpperCase()] = c
    return map
  }, [courses, termCourses])

  const value = {
    available,
    status,
    classes,
    syncing,
    courseByCode,
    refresh,
    connect,
    disconnect,
  }
  return <TimetableContext.Provider value={value}>{children}</TimetableContext.Provider>
}

export const useTimetable = () => useContext(TimetableContext)

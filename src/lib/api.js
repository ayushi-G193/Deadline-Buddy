// Every call to Supabase lives in this one file.
// The rest of the app only uses `auth`, `getOrCreateProfile` and `db`.
import { supabase, isConfigured } from './supabase'

export { isConfigured }

function check({ data, error }) {
  if (error) throw error
  return data
}

// ---------- Login ----------
export const auth = {
  async getSession() {
    const { data } = await supabase.auth.getSession()
    return data.session
  },
  onChange(callback) {
    const { data } = supabase.auth.onAuthStateChange((event, session) => callback(session, event))
    return () => data.subscription.unsubscribe()
  },
  signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }).then(check),
  signUp: (email, password, meta) =>
    supabase.auth
      .signUp({ email, password, options: { data: meta, emailRedirectTo: window.location.origin } })
      .then(check),
  signOut: () => supabase.auth.signOut(),
  // Emails a link that opens /reset-password, where the student picks a new password
  sendPasswordReset: (email) =>
    supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }).then(check),
  updatePassword: (password) => supabase.auth.updateUser({ password }).then(check),
}

// ---------- Profile ----------
// A database trigger creates the profile on signup. This is a safety net in case it didn't.
export async function getOrCreateProfile(user) {
  const existing = check(await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle())
  if (existing) return existing
  const row = {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.name || user.email.split('@')[0],
    roll_no: user.user_metadata?.roll_no || null,
  }
  if (user.user_metadata?.programme) {
    row.programme = user.user_metadata.programme
    row.section = user.user_metadata.section || null
  }
  return check(await supabase.from('profiles').upsert(row).select().single())
}

export const updateProfile = async (id, patch) =>
  check(await supabase.from('profiles').update(patch).eq('id', id).select().single())

// ---------- Courses and tasks ----------
// Row-level security in Supabase makes sure these only ever return the logged-in student's rows.
export const db = {
  listCourses: async () => check(await supabase.from('courses').select('*').order('name')),
  listTasks: async () => check(await supabase.from('tasks').select('*').order('due_at')),
  insert: async (table, row) => check(await supabase.from(table).insert(row).select().single()),
  // defaultToNull: false lets the database fill its own defaults (status, is_group...) for fields a row leaves out
  insertMany: async (table, rows) => check(await supabase.from(table).insert(rows, { defaultToNull: false }).select()),
  update: async (table, id, patch) => check(await supabase.from(table).update(patch).eq('id', id).select().single()),
  remove: async (table, id) => {
    check(await supabase.from(table).delete().eq('id', id))
  },
  // Adds the term's subjects from the master list (course_catalog) the first time a student opens it.
  // Returns how many subjects were added.
  seedTerm: async (term) => check(await supabase.rpc('seed_term_subjects', { p_term: term })) ?? 0,
  listCatalog: async (term) => check(await supabase.from('course_catalog').select('*').eq('term', term).order('sort')),
}

// ---------- Section timetable (classes from Google Calendar) ----------
// One student per section connects their calendar link; everyone in the section sees the classes.
// The link itself never comes back to the browser: my_timetable() only returns a summary.
export const timetable = {
  status: async () => check(await supabase.rpc('my_timetable')),
  listClasses: async (fromIso, toIso) =>
    check(
      await supabase
        .from('class_sessions')
        .select('id, course_code, session_no, faculty, room, title, starts_at, ends_at')
        .gte('starts_at', fromIso)
        .lte('starts_at', toIso)
        .order('starts_at'),
    ),
  connect: async (url) => check(await supabase.rpc('connect_timetable', { p_url: url })),
  disconnect: async () => check(await supabase.rpc('disconnect_timetable')),
  // Asks the sync-timetables Edge Function to read the section's calendar now
  sync: async () => {
    const { data, error } = await supabase.functions.invoke('sync-timetables', { body: {} })
    if (error) {
      let detail = ''
      try {
        detail = (await error.context?.json())?.error ?? ''
      } catch {
        // no JSON body
      }
      throw new Error(detail || error.message)
    }
    return data
  },
}

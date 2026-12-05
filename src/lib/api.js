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
    const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session))
    return () => data.subscription.unsubscribe()
  },
  signIn: (email, password) =>
    supabase.auth.signInWithPassword({ email, password }).then(check),
  signUp: (email, password, meta) =>
    supabase.auth
      .signUp({ email, password, options: { data: meta, emailRedirectTo: window.location.origin } })
      .then(check),
  signOut: () => supabase.auth.signOut(),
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
  return check(await supabase.from('profiles').upsert(row).select().single())
}

// ---------- Courses and tasks ----------
// Row-level security in Supabase makes sure these only ever return the logged-in student's rows.
export const db = {
  listCourses: async () => check(await supabase.from('courses').select('*').order('name')),
  listTasks: async () => check(await supabase.from('tasks').select('*').order('due_at')),
  insert: async (table, row) => check(await supabase.from(table).insert(row).select().single()),
  // defaultToNull: false lets the database fill its own defaults (status, is_group...) for fields a row leaves out
  insertMany: async (table, rows) =>
    check(await supabase.from(table).insert(rows, { defaultToNull: false }).select()),
  update: async (table, id, patch) =>
    check(await supabase.from(table).update(patch).eq('id', id).select().single()),
  remove: async (table, id) => {
    check(await supabase.from(table).delete().eq('id', id))
  },
}

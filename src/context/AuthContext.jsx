import { createContext, useContext, useEffect, useState } from 'react'
import { auth, getOrCreateProfile, updateProfile } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  // True after a student opens a password-reset link, until they set a new password
  const [recovering, setRecovering] = useState(false)

  // Restore the session when the app opens, then listen for login / logout
  useEffect(() => {
    let active = true
    auth
      .getSession()
      .then((s) => active && setSession(s))
      .finally(() => active && setLoading(false))
    const unsubscribe = auth.onChange((s, event) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_OUT') setRecovering(false)
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const user = session?.user ?? null

  useEffect(() => {
    if (!user) {
      setProfile(null)
      return
    }
    let active = true
    getOrCreateProfile(user)
      .then((p) => active && setProfile(p))
      .catch((err) => console.error('Could not load profile', err))
    return () => {
      active = false
    }
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    session,
    user,
    profile,
    loading,
    signIn: auth.signIn,
    signUp: auth.signUp,
    signOut: auth.signOut,
    sendPasswordReset: auth.sendPasswordReset,
    updatePassword: async (password) => {
      await auth.updatePassword(password)
      setRecovering(false)
    },
    recovering,
    updateProfile: async (patch) => {
      const saved = await updateProfile(user.id, patch)
      setProfile(saved)
      return saved
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Buddy from '../components/Buddy'
import Logo from '../components/Logo'
import Spinner, { FullPageSpinner } from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

// Supabase puts an error in the link's #hash when it has expired or was already used
function linkError() {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search.slice(1))
  return params.get('error_description') || params.get('error') || ''
}

export default function ResetPassword() {
  const { session, loading, updatePassword, signOut } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Give Supabase a moment to read the token from the link before deciding it's invalid
  const [waited, setWaited] = useState(false)
  const [badLink] = useState(linkError)

  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 2500)
    return () => clearTimeout(t)
  }, [])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleSubmit(ev) {
    ev.preventDefault()
    setError('')
    if (form.password.length < 6) return setError('Use a password with at least 6 characters.')
    if (form.password !== form.confirm) return setError('The two passwords don’t match.')
    setBusy(true)
    try {
      await updatePassword(form.password)
      toast('Password updated. You’re logged in.')
      navigate('/', { replace: true })
    } catch (err) {
      const msg = err?.message || ''
      setError(
        /different from the old/i.test(msg)
          ? 'Choose a password that’s different from your old one.'
          : msg || 'Could not update the password. Please try again.',
      )
      setBusy(false)
    }
  }

  if (!session && !badLink && (loading || !waited)) return <FullPageSpinner />

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <Logo />
        </div>

        {!session ? (
          <div className="card p-6 text-center">
            <Buddy mood="overdue" className="mx-auto h-28 w-auto" />
            <h1 className="mt-4 title text-2xl">This link has expired</h1>
            <p className="mt-2 text-base text-ink-soft">
              Password reset links work once and only for a short time. Ask for a new one and use the latest email.
            </p>
            <Link to="/login?forgot=1" className="btn-primary mt-6 w-full">
              Send a new link
            </Link>
          </div>
        ) : (
          <>
            <h1 className="title text-3xl">Set a new password</h1>
            <p className="mt-1.5 text-base text-ink-soft">
              For <strong>{session.user.email}</strong>
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
              <div>
                <label className="label" htmlFor="new-password">
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoFocus
                  className="input"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="At least 6 characters"
                />
              </div>
              <div>
                <label className="label" htmlFor="confirm-password">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  className="input"
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={set('confirm')}
                  placeholder="Type it again"
                />
              </div>

              {error && <p className="notice-error">{error}</p>}

              <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
                {busy && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
                Save new password
              </button>
            </form>

            <p className="mt-6 text-center text-base text-ink-soft">
              Changed your mind?{' '}
              <button
                className="text-link"
                onClick={async () => {
                  await signOut()
                  navigate('/login', { replace: true })
                }}
              >
                Cancel and log out
              </button>
            </p>
          </>
        )}
      </div>
    </main>
  )
}

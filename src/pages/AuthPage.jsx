import { useState } from 'react'
import Countdown, { ClockFace } from '../components/Countdown'
import { useNow } from '../hooks/useNow'
import { useSearchParams } from 'react-router-dom'
import { BellRing, LayoutDashboard, Users, MailCheck } from 'lucide-react'
import Logo from '../components/Logo'
import Spinner from '../components/Spinner'
import { ProgrammeFields, programmeError } from '../components/ProgrammeForm'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: LayoutDashboard, text: 'Every assignment, quiz, presentation and exam in one place' },
  { icon: BellRing, text: 'Live countdowns and colour-coded urgency, so nothing slips' },
  { icon: Users, text: 'Track group work alongside your individual tasks' },
]

function friendlyAuthError(err) {
  const msg = err?.message || ''
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password.'
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first. Check your inbox.'
  if (/already registered|already exists/i.test(msg))
    return 'An account with this email already exists. Log in instead.'
  if (/password/i.test(msg) && /6|short|weak/i.test(msg)) return 'Use a password with at least 6 characters.'
  if (/not authorized|not allowed/i.test(msg) && /email/i.test(msg))
    return 'We couldn’t send an email to this address yet. Ask your DeadlineBuddy admin to set up email sending.'
  if (/rate limit|too many|security purposes/i.test(msg))
    return 'Too many emails were sent just now. Please wait a few minutes and try again.'
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the server. Check your internet connection.'
  return msg || 'Something went wrong. Please try again.'
}

// A live example on the login page: the same countdown students get on their dashboard
function DemoCountdown() {
  const [due] = useState(() => Date.now() + ((1 * 24 + 4) * 60 + 12) * 60 * 1000 + 9000)
  const now = useNow(1000)
  return (
    <div className="rounded-2xl bg-white/[0.07] p-5 ring-1 ring-white/15 backdrop-blur-sm">
      <p className="flex items-center gap-2 text-xs text-white/70">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white">
          <span className="h-2 w-2 rounded-full bg-[#ec4899]" />
          CF
        </span>
        Assignment
      </p>
      <p className="mt-2 font-display text-lg font-semibold">Capital budgeting case write-up</p>
      <div className="mt-4">
        <Countdown msLeft={due - now} size="sm" />
      </div>
    </div>
  )
}

export default function AuthPage() {
  const { signIn, signUp, sendPasswordReset } = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('forgot') ? 'forgot' : 'login') // 'login' | 'signup' | 'forgot'
  const [form, setForm] = useState({ name: '', roll_no: '', programme: '', section: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [checkEmail, setCheckEmail] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const isSignup = mode === 'signup'
  const isForgot = mode === 'forgot'
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function switchMode(next) {
    setMode(next)
    setError('')
    setCheckEmail(false)
    setResetSent(false)
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    setError('')
    if (isSignup && !form.name.trim()) return setError('Enter your name.')
    if (isSignup && programmeError(form)) return setError(programmeError(form))
    if (!form.email.trim()) return setError('Enter your email.')
    if (isForgot) {
      setBusy(true)
      try {
        await sendPasswordReset(form.email.trim())
        setResetSent(true)
      } catch (err) {
        setError(friendlyAuthError(err))
      } finally {
        setBusy(false)
      }
      return
    }
    if (form.password.length < 6) return setError('Use a password with at least 6 characters.')

    setBusy(true)
    try {
      if (isSignup) {
        const data = await signUp(form.email.trim(), form.password, {
          name: form.name.trim(),
          roll_no: form.roll_no.trim(),
          programme: form.programme,
          section: form.section || null,
        })
        // If email confirmation is switched on in Supabase, there is no session yet
        if (!data.session) setCheckEmail(true)
      } else {
        await signIn(form.email.trim(), form.password)
      }
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
        <ClockFace className="absolute -right-32 -top-48 w-[420px]" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative mt-auto max-w-md">
          <h1 className="text-5xl font-bold leading-[1.05] tracking-tight">
            Every deadline.
            <br />
            One dashboard.
          </h1>
          <div className="mt-8 max-w-sm">
            <DemoCountdown />
          </div>
          <p className="mt-8 text-indigo-100">
            Stop digging through WhatsApp groups, emails and notes to find out what&apos;s due. DeadlineBuddy keeps your
            whole term in one view.
          </p>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-indigo-50">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-signal">
                  <Icon size={16} />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-auto pt-10 text-xs text-indigo-200">Built for MBA students.</p>
      </aside>

      {/* Form */}
      <main className="flex items-center justify-center px-5 py-10">
        <div key={mode} className="page-in w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
            <p className="mt-3 text-sm text-slate-500">Every deadline. One dashboard.</p>
          </div>

          {resetSent ? (
            <div className="card p-6 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-indigo-50 text-indigo-600">
                <MailCheck size={22} />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">Check your inbox</h2>
              <p className="mt-2 text-sm text-slate-500">
                If <strong>{form.email}</strong> has a DeadlineBuddy account, we&apos;ve sent it a link to reset the
                password. It can take a minute, so check your spam folder too.
              </p>
              <button className="btn-secondary mt-6 w-full" onClick={() => switchMode('login')}>
                Back to log in
              </button>
            </div>
          ) : checkEmail ? (
            <div className="card p-6 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-indigo-50 text-indigo-600">
                <MailCheck size={22} />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">Check your inbox</h2>
              <p className="mt-2 text-sm text-slate-500">
                We sent a confirmation link to <strong>{form.email}</strong>. Click it, then come back and log in.
              </p>
              <button className="btn-secondary mt-6 w-full" onClick={() => switchMode('login')}>
                Back to log in
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-3xl font-bold tracking-tight text-ink">
                {isForgot ? 'Forgot your password?' : isSignup ? 'Create your account' : 'Welcome back'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {isForgot
                  ? 'Enter your email and we’ll send you a link to set a new one.'
                  : isSignup
                    ? 'Takes 30 seconds. Your subjects are added for you.'
                    : 'Log in to see what’s due.'}
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
                {isSignup && (
                  <>
                    <div>
                      <label className="label" htmlFor="name">
                        Full name
                      </label>
                      <input
                        id="name"
                        className="input"
                        autoComplete="name"
                        value={form.name}
                        onChange={set('name')}
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="roll">
                        Roll number <span className="font-normal text-slate-400">(optional)</span>
                      </label>
                      <input
                        id="roll"
                        className="input"
                        value={form.roll_no}
                        onChange={set('roll_no')}
                        placeholder="e.g. PGP26/123"
                      />
                    </div>
                    <ProgrammeFields
                      programme={form.programme}
                      section={form.section}
                      onChange={(v) => setForm((f) => ({ ...f, ...v }))}
                    />
                  </>
                )}
                <div>
                  <label className="label" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="input"
                    autoComplete="email"
                    value={form.email}
                    onChange={set('email')}
                    placeholder="you@college.edu"
                  />
                </div>
                {!isForgot && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="label mb-0" htmlFor="password">
                        Password
                      </label>
                      {!isSignup && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                          onClick={() => switchMode('forgot')}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      id="password"
                      type="password"
                      className="input"
                      autoComplete={isSignup ? 'new-password' : 'current-password'}
                      value={form.password}
                      onChange={set('password')}
                      placeholder="At least 6 characters"
                    />
                  </div>
                )}

                {error && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">{error}</p>
                )}

                <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
                  {busy && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
                  {isForgot ? 'Send reset link' : isSignup ? 'Create account' : 'Log in'}
                </button>
              </form>

              {isForgot ? (
                <p className="mt-6 text-center text-sm text-slate-500">
                  Remembered it?{' '}
                  <button className="font-semibold text-indigo-600 hover:underline" onClick={() => switchMode('login')}>
                    Back to log in
                  </button>
                </p>
              ) : (
                <p className="mt-6 text-center text-sm text-slate-500">
                  {isSignup ? 'Already have an account?' : 'New to DeadlineBuddy?'}{' '}
                  <button
                    className="font-semibold text-indigo-600 hover:underline"
                    onClick={() => switchMode(isSignup ? 'login' : 'signup')}
                  >
                    {isSignup ? 'Log in' : 'Create an account'}
                  </button>
                </p>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

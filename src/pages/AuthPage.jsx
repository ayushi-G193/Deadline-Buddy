import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Buddy from '../components/Buddy'
import Logo from '../components/Logo'
import PeekingBuddy, { BuddyHands } from '../components/PeekingBuddy'
import Spinner from '../components/Spinner'
import { ProgrammeFields, programmeError } from '../components/ProgrammeForm'
import { useAuth } from '../context/AuthContext'

// Buddy's four moods double as the guide to the colours in the app
const MOODS = [
  { mood: 'later', level: 1, text: 'Days to go' },
  { mood: 'soon', level: 0.45, text: 'Under 3 days' },
  { mood: 'urgent', level: 0.14, text: 'Under 24 hours' },
  { mood: 'overdue', level: 0, text: 'Overdue' },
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

export default function AuthPage() {
  const { signIn, signUp, sendPasswordReset } = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('forgot') ? 'forgot' : 'login') // 'login' | 'signup' | 'forgot'
  const [form, setForm] = useState({ name: '', roll_no: '', programme: '', section: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [checkEmail, setCheckEmail] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [focus, setFocus] = useState('') // which field Buddy is watching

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

  // Buddy follows the email as it's typed, covers his eyes for the password and looks worried after an error
  const face = focus === 'password' ? 'shy' : error ? 'worried' : 'awake'
  const look = focus === 'email' ? Math.min(form.email.length, 30) / 15 - 1 : 0
  const watch = (name) => ({ onFocus: () => setFocus(name), onBlur: () => setFocus('') })

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="hidden flex-col justify-between bg-leaf p-10 text-white lg:flex xl:p-14">
        <Logo light />
        <div>
          <h1 className="font-display max-w-[11ch] text-6xl leading-[0.98] font-extrabold xl:text-[5.25rem]">
            Know what’s due before the chai goes cold
          </h1>
          <p className="mt-5 max-w-md text-xl leading-snug">
            Every assignment, quiz, presentation, project and exam in one place, instead of five WhatsApp groups.
          </p>
        </div>
        <ul className="grid grid-cols-4 gap-4">
          {MOODS.map(({ mood, level, text }) => (
            <li key={mood}>
              <Buddy mood={mood} level={level} className="h-28 w-auto xl:h-36" />
              <p className="mt-2 text-base font-medium">{text}</p>
            </li>
          ))}
        </ul>
      </aside>

      {/* Form */}
      <main className="flex items-center justify-center bg-wall px-4 py-10 sm:px-5">
        <div className="w-full max-w-[26rem]">
          <div className="mb-8 lg:hidden">
            <Logo />
            <p className="title mt-4 text-3xl">Know what’s due before the chai goes cold</p>
          </div>

          <div className="relative mt-[84px]">
            <PeekingBuddy face={resetSent || checkEmail ? 'awake' : face} look={look} />
            <div className="relative rounded-[20px] bg-white px-5 pt-7 pb-6 sm:px-8 sm:pt-8 sm:pb-7">

              {resetSent ? (
                <div className="text-center">
                  <h2 className="title text-2xl">Check your inbox</h2>
                  <p className="mt-2 text-base text-ink-soft">
                    If <strong>{form.email}</strong> has a DeadlineBuddy account, we&apos;ve sent it a link to reset the
                    password. It can take a minute, so check your spam folder too.
                  </p>
                  <button className="btn-secondary mt-6 w-full" onClick={() => switchMode('login')}>
                    Back to log in
                  </button>
                </div>
              ) : checkEmail ? (
                <div className="text-center">
                  <h2 className="title text-2xl">Check your inbox</h2>
                  <p className="mt-2 text-base text-ink-soft">
                    We sent a confirmation link to <strong>{form.email}</strong>. Click it, then come back and log in.
                  </p>
                  <button className="btn-secondary mt-6 w-full" onClick={() => switchMode('login')}>
                    Back to log in
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="title text-3xl">
                    {isForgot ? 'Forgot your password?' : isSignup ? 'Create your account' : 'Welcome back'}
                  </h2>
                  <p className="mt-1.5 text-base text-ink-soft">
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
                            Roll number <span className="font-normal text-ink-faint">(optional)</span>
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
                        {...watch('email')}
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
                              className="text-[15px] text-link"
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
                          {...watch('password')}
                          placeholder="At least 6 characters"
                        />
                      </div>
                    )}

                    {error && (
                      <p className="notice-error">{error}</p>
                    )}

                    <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
                      {busy && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
                      {isForgot ? 'Send reset link' : isSignup ? 'Create account' : 'Log in'}
                    </button>
                  </form>

                  {isForgot ? (
                    <p className="mt-6 text-center text-base text-ink-soft">
                      Remembered it?{' '}
                      <button className="text-link" onClick={() => switchMode('login')}>
                        Back to log in
                      </button>
                    </p>
                  ) : (
                    <p className="mt-6 text-center text-base text-ink-soft">
                      {isSignup ? 'Already have an account?' : 'New to DeadlineBuddy?'}{' '}
                      <button
                        className="text-link"
                        onClick={() => switchMode(isSignup ? 'login' : 'signup')}
                      >
                        {isSignup ? 'Log in' : 'Create an account'}
                      </button>
                    </p>
                  )}
                </>
              )}
            </div>
            <BuddyHands shy={face === 'shy' && !resetSent && !checkEmail} />
          </div>
        </div>
      </main>
    </div>
  )
}

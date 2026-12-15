import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { useTimetable } from '../context/TimetableContext'
import { useToast } from '../context/ToastContext'
import { sectionName } from '../lib/classes'
import Spinner from './Spinner'

const GOOGLE_ICS = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[^/?#\s]+\/[^/?#\s]+\/basic\.ics$/

// Connect (or fix, or remove) the section's Google Calendar link
export default function TimetableForm({ onDone }) {
  const { status, connect, refresh, disconnect } = useTimetable()
  const toast = useToast()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const name = sectionName(status)
  const mine = status?.connected && status.is_mine
  const sectionLetter = status?.section ? `(${status.section})` : ''

  async function handleSubmit(ev) {
    ev.preventDefault()
    const link = url.trim()
    if (!GOOGLE_ICS.test(link)) {
      setError(
        'That doesn’t look like the secret iCal address. It starts with https://calendar.google.com/calendar/ical/ and ends with basic.ics.',
      )
      return
    }
    setError('')
    setSaving(true)
    try {
      await connect(link)
    } catch (err) {
      // e.g. a classmate already connected it, or the link is wrong
      setError(err.message || 'Could not connect. Please try again.')
      setSaving(false)
      return
    }
    // Saved. Now read the calendar for the first time.
    try {
      const result = await refresh()
      if (result?.error) toast(result.error, 'error')
      else if (result?.classes > 0) toast(`Connected. ${result.classes} ${name} classes found.`)
      else toast(`Connected, but no ${name} classes found yet.`)
    } catch (err) {
      toast(err.message, 'error') // the card on the dashboard shows what went wrong too
    }
    onDone()
  }

  async function handleRemove() {
    setSaving(true)
    try {
      await disconnect()
      toast('Timetable removed')
      onDone()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {mine ? (
        <p className="text-ink-soft">
          You connected {name}&apos;s timetable. Paste a new link if you reset it in Google Calendar, or remove it.
        </p>
      ) : (
        <>
          <p className="text-ink-soft">
            One person connects it once and everyone in {name} sees their classes. Takes a minute, on a laptop:
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-[15px] marker:font-semibold">
            <li>
              Open <span className="font-semibold">calendar.google.com</span> with your IIMK account.
            </li>
            <li>
              Click the gear icon, then <span className="font-semibold">Settings</span>. Under &ldquo;Settings for my
              calendars&rdquo;, click your name.
            </li>
            <li>
              Scroll to <span className="font-semibold">Integrate calendar</span> and copy the{' '}
              <span className="font-semibold">Secret address in iCal format</span>.
            </li>
            <li>Paste it here.</li>
          </ol>
        </>
      )}

      <div className="flex gap-3 rounded-lg bg-leaf-soft p-3.5 text-[15px] text-ink">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-leaf" />
        <p>
          Only {name} class sessions are kept (titles like &ldquo;Session No: 20 - IS{sectionLetter}-…&rdquo;). Your
          other events are never saved, and nobody, classmates included, can see your link.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="label" htmlFor="ics-url">
            Secret address in iCal format
          </label>
          <input
            id="ics-url"
            type="url"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            className={`input ${error ? 'input-error' : ''}`}
            placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setError('')
            }}
          />
          {error && <p className="field-error">{error}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {mine ? (
            confirmRemove ? (
              <span className="flex items-center gap-2 text-[15px]">
                Remove it for the whole section?
                <button type="button" className="text-link text-rani" onClick={handleRemove} disabled={saving}>
                  Yes, remove
                </button>
                <button type="button" className="text-link" onClick={() => setConfirmRemove(false)}>
                  No
                </button>
              </span>
            ) : (
              <button type="button" className="text-link text-[15px]" onClick={() => setConfirmRemove(true)}>
                Remove timetable
              </button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onDone}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
              {mine ? 'Save link' : 'Connect'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PROGRAMMES, sectionsOf } from '../lib/constants'
import Spinner from './Spinner'

// Programme + section dropdowns. Used on its own (existing students) and inside the signup form.
export function ProgrammeFields({ programme, section, onChange, error }) {
  const sections = sectionsOf(programme)
  return (
    <div className={`grid gap-3 ${sections.length ? 'grid-cols-2' : 'grid-cols-1'}`}>
      <div>
        <label className="label" htmlFor="programme">
          Programme
        </label>
        <select
          id="programme"
          className={`input ${error && !programme ? 'input-error' : ''}`}
          value={programme}
          onChange={(e) => onChange({ programme: e.target.value, section: '' })}
        >
          <option value="">Choose…</option>
          {PROGRAMMES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      {sections.length > 0 && (
        <div>
          <label className="label" htmlFor="section">
            Section
          </label>
          <select
            id="section"
            className={`input ${error && !section ? 'input-error' : ''}`}
            value={section}
            onChange={(e) => onChange({ programme, section: e.target.value })}
          >
            <option value="">Choose…</option>
            {sections.map((s) => (
              <option key={s} value={s}>
                Section {s}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}

export const programmeError = ({ programme, section }) => {
  if (!programme) return 'Choose your programme.'
  if (sectionsOf(programme).length && !section) return 'Choose your section.'
  return ''
}

// Saves the student's programme and section. Their programme's subjects are then added automatically.
export default function ProgrammeForm({ onDone, submitLabel = 'Save' }) {
  const { profile, updateProfile } = useAuth()
  const toast = useToast()
  const [value, setValue] = useState({ programme: profile?.programme ?? '', section: profile?.section ?? '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const changing = Boolean(profile?.programme) && value.programme !== profile.programme

  async function handleSubmit(ev) {
    ev.preventDefault()
    const found = programmeError(value)
    setError(found)
    if (found) return
    setSaving(true)
    try {
      const patch = { programme: value.programme, section: sectionsOf(value.programme).length ? value.section : null }
      // A new programme means new subjects: let each term pick them up again
      if (value.programme !== profile?.programme) patch.seeded_terms = []
      await updateProfile(patch)
      toast('Saved')
      onDone?.()
    } catch (err) {
      const msg = err?.message || ''
      setError(
        /programme|section|column|schema cache/i.test(msg)
          ? 'The database needs the Terms update. Run supabase/terms_update.sql in the Supabase SQL Editor.'
          : msg || 'Could not save. Please try again.',
      )
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <ProgrammeFields
        programme={value.programme}
        section={value.section}
        error={error}
        onChange={(v) => {
          setError('')
          setValue(v)
        }}
      />
      {changing && (
        <p className="rounded-lg bg-marigold-soft px-3.5 py-2.5 text-[15px] text-marigold-ink">
          You&apos;ll see only {value.programme || 'your new programme'}&apos;s subjects. Tasks you&apos;ve already
          added stay on your dashboard.
        </p>
      )}
      {error && <p className="field-error">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

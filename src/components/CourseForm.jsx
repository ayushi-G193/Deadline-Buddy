import { useState } from 'react'
import { Check } from 'lucide-react'
import { useData, termOfCourse } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { COURSE_COLORS, TERMS } from '../lib/constants'
import Spinner from './Spinner'

export default function CourseForm({ course, onDone }) {
  const { courses, term, addCourse, updateCourse, friendlyError } = useData()
  const toast = useToast()
  const editing = Boolean(course)
  const [form, setForm] = useState({
    name: course?.name ?? '',
    term: course ? termOfCourse(course) : term,
    code: course?.code ?? '',
    faculty: course?.faculty ?? '',
    credits: course?.credits ?? '',
    color: course?.color ?? COURSE_COLORS[courses.length % COURSE_COLORS.length],
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleSubmit(ev) {
    ev.preventDefault()
    if (!form.name.trim()) {
      setError('Enter the subject name')
      return
    }
    const row = {
      name: form.name.trim(),
      code: form.code.trim() || null,
      faculty: form.faculty.trim() || null,
      credits: form.credits === '' ? null : Number(form.credits),
      color: form.color,
      term: Number(form.term),
    }
    setSaving(true)
    try {
      if (editing) await updateCourse(course.id, row)
      else await addCourse(row)
      toast(editing ? 'Subject updated' : 'Subject added')
      onDone()
    } catch (err) {
      toast(friendlyError(err), 'error')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label className="label" htmlFor="cname">
          Subject name <span className="text-red-500">*</span>
        </label>
        <input
          id="cname"
          autoFocus
          className={`input ${error ? 'input-error' : ''}`}
          placeholder="e.g. Information Systems"
          value={form.name}
          onChange={(e) => {
            setError('')
            set('name')(e)
          }}
        />
        {error && <p className="field-error">{error}</p>}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label" htmlFor="cterm">
            Term
          </label>
          <select id="cterm" className="input" value={form.term} onChange={set('term')}>
            {TERMS.map((t) => (
              <option key={t} value={t}>
                Term {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ccode">
            Short code
          </label>
          <input id="ccode" className="input" placeholder="e.g. MM" value={form.code} onChange={set('code')} />
        </div>
        <div>
          <label className="label" htmlFor="ccredits">
            Credits
          </label>
          <input
            id="ccredits"
            type="number"
            min="0"
            step="0.5"
            className="input"
            placeholder="e.g. 3"
            value={form.credits}
            onChange={set('credits')}
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="cfaculty">
          Faculty
        </label>
        <input
          id="cfaculty"
          className="input"
          placeholder="e.g. Prof. Sharma"
          value={form.faculty}
          onChange={set('faculty')}
        />
      </div>

      <div>
        <span className="label">Colour</span>
        <div className="flex flex-wrap gap-2">
          {COURSE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setForm((f) => ({ ...f, color: c }))}
              aria-label={`Colour ${c}`}
              className={`grid h-8 w-8 place-items-center rounded-full text-white ring-offset-2 transition ${
                form.color === c ? 'ring-2 ring-slate-400' : 'hover:scale-110'
              }`}
              style={{ backgroundColor: c }}
            >
              {form.color === c && <Check size={14} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
          {editing ? 'Save changes' : 'Add subject'}
        </button>
      </div>
    </form>
  )
}

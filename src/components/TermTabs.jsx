import { useData } from '../context/DataContext'
import { TERMS } from '../lib/constants'

// Term 1 to 6. A dot means that term still has open tasks.
export default function TermTabs({ showCounts = true }) {
  const { term, setTerm, countsByTerm } = useData()

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-base font-medium text-ink-soft">Term</span>
      <div role="group" aria-label="Terms" className="flex rounded-full bg-white p-1">
        {TERMS.map((t) => {
          const active = t === term
          const open = countsByTerm[t] ?? 0
          return (
            <button
              key={t}
              aria-pressed={active}
              aria-label={`Term ${t}${open ? `, ${open} open` : ''}`}
              title={open ? `${open} open in Term ${t}` : `Term ${t}`}
              onClick={() => setTerm(t)}
              className={`font-display relative grid h-9 w-9 place-items-center rounded-full pt-0.5 text-lg leading-none font-bold transition-colors sm:w-10 ${
                active ? 'bg-ink text-white' : 'text-ink-soft hover:bg-wall'
              }`}
            >
              {t}
              {showCounts && open > 0 && !active && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-leaf" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

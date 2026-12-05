import { useData } from '../context/DataContext'
import { TERMS, CURRENT_TERM } from '../lib/constants'

// Term 1 … Term 6. The number badge shows how many tasks are still open in that term.
export default function TermTabs({ showCounts = true }) {
  const { term, setTerm, countsByTerm } = useData()

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div role="tablist" aria-label="Terms" className="flex min-w-max gap-1.5 sm:min-w-0">
        {TERMS.map((t) => {
          const active = t === term
          const open = countsByTerm[t] ?? 0
          return (
            <button
              key={t}
              role="tab"
              aria-selected={active}
              onClick={() => setTerm(t)}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-sm font-semibold transition sm:px-4 ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
              }`}
            >
              Term {t}
              {showCounts && open > 0 && (
                <span
                  className={`rounded-full px-1.5 text-xs ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}
                >
                  {open}
                </span>
              )}
              {t === CURRENT_TERM && !active && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Current term" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

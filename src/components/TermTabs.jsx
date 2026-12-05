import { useData } from '../context/DataContext'
import { TERMS, CURRENT_TERM } from '../lib/constants'
import { useSlider } from '../hooks/useSlider'

// Term 1 … Term 6. The number badge shows how many tasks are still open in that term.
export default function TermTabs({ showCounts = true }) {
  const { term, setTerm, countsByTerm } = useData()
  const [rowRef, sliderStyle] = useSlider(TERMS.indexOf(term))

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div
        ref={rowRef}
        role="tablist"
        aria-label="Terms"
        className="relative flex min-w-max gap-1 rounded-2xl border border-slate-200/80 bg-white p-1 shadow-sm sm:min-w-0"
      >
        <span className="slider rounded-xl bg-ink shadow-md shadow-indigo-900/25" style={sliderStyle} aria-hidden="true" />
        {TERMS.map((t) => {
          const active = t === term
          const open = countsByTerm[t] ?? 0
          return (
            <button
              key={t}
              data-slide
              role="tab"
              aria-selected={active}
              onClick={() => setTerm(t)}
              className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors duration-300 sm:px-4 ${
                active ? 'text-white' : 'text-slate-500 hover:text-ink'
              }`}
            >
              Term {t}
              {showCounts && open > 0 && (
                <span
                  className={`rounded-full px-1.5 text-xs transition-colors duration-300 ${
                    active ? 'bg-signal text-ink' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {open}
                </span>
              )}
              {t === CURRENT_TERM && !active && (
                <span className="h-1.5 w-1.5 rounded-full bg-mint" title="Current term" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

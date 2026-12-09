import { Plus } from 'lucide-react'

const INK = '#14332b'

// Buddy hangs over the top of the subjects card: awake with steam while there's work, asleep when there's none
function PeekingBuddy({ awake }) {
  return (
    <>
      <svg
        viewBox="0 0 150 104"
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none absolute -top-[76px] right-4 h-[104px] w-[150px] overflow-visible"
      >
        {awake && (
          <g className="buddy-steam" fill="none" stroke="#0e6b52" strokeWidth="4" strokeLinecap="round">
            <path d="M62 2q-7-6 0-13t0-13" />
            <path d="M84 2q-7-6 0-13t0-13" />
          </g>
        )}
        <path d="M28 10h90l-10 94H38z" fill="#f7fffa" />
        <path d="M30.5 32h85l-8 72H38z" fill="#c98646" />
        <path d="M30 28h86l-.8 8H30.8z" fill="#eec08d" />
        <path d="M28 10h90l-10 94H38z" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <g fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round">
          {awake ? (
            <>
              <circle cx="59" cy="54" r="4.3" fill={INK} stroke="none" />
              <circle cx="93" cy="54" r="4.3" fill={INK} stroke="none" />
              <path d="M69 64q8 8 15 0" />
            </>
          ) : (
            <path d="M49 52q7 6 13 0M84 52q7 6 13 0M70 65h7" />
          )}
        </g>
      </svg>
      {!awake && (
        <span aria-hidden="true" className="font-display absolute -top-[104px] right-5 text-[22px] font-bold text-leaf">
          z<span className="text-base">z</span>
        </span>
      )}
    </>
  )
}

// Laptop: Buddy peeking over the term's subjects. Phone: the same subjects as a row of chips above the list.
export default function SubjectBoard({ courses, stats, term, selected, onSelect, onAddTask, onAddSubject }) {
  const of = (c) => stats[c.id] ?? { open: 0, overdue: 0 }
  const awake = courses.some((c) => of(c).open + of(c).overdue > 0)
  return (
    <>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:hidden" aria-label={`Term ${term} subjects`}>
        {courses.map((c) => {
          const active = selected === c.id
          return (
            <button
              key={c.id}
              aria-pressed={active}
              title={c.name}
              onClick={() => onSelect(active ? '' : c.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-[15px] leading-none font-semibold ${
                active ? 'bg-ink text-white' : 'bg-white text-ink'
              }`}
            >
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} />
              {c.code || c.name}
              <span className="font-medium">{of(c).open + of(c).overdue}</span>
            </button>
          )
        })}
      </div>

      <div className="relative mt-[84px] hidden lg:block">
        <PeekingBuddy awake={awake} />
        <aside className="on-dark relative rounded-[20px] bg-ink px-5 pt-6 pb-3 text-white">
          <h2 className="font-display text-2xl leading-8 font-bold">Term {term} subjects</h2>
          <ul className="mt-2.5">
            {courses.map((c) => {
              const active = selected === c.id
              const { open, overdue } = of(c)
              const total = open + overdue
              return (
                <li
                  key={c.id}
                  className={`group relative -mx-2.5 rounded-lg ${active ? 'bg-white text-ink' : 'hover:bg-white/10'}`}
                >
                  <button
                    aria-pressed={active}
                    title={active ? 'Show all subjects' : c.name}
                    onClick={() => onSelect(active ? '' : c.id)}
                    className="flex w-full items-center gap-2.5 py-2 pr-2 pl-2.5 text-left"
                  >
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="min-w-0 flex-1 truncate text-[15px] leading-6 font-medium">{c.name}</span>
                    <span
                      className={`font-display grid h-7 min-w-7 place-items-center rounded-full px-1 pt-0.5 text-lg leading-none font-bold transition-opacity group-hover:opacity-0 group-has-[:focus-visible]:opacity-0 ${
                        overdue ? 'bg-rani text-white' : total ? '' : 'opacity-55'
                      }`}
                    >
                      {total}
                    </span>
                    <span className="sr-only">{`open tasks${overdue ? `, ${overdue} overdue` : ''}`}</span>
                  </button>
                  <button
                    onClick={() => onAddTask(c.id)}
                    aria-label={`Add a task for ${c.name}`}
                    title={`Add a task for ${c.name}`}
                    className={`absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full opacity-0 transition-opacity group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 ${
                      active ? 'hover:bg-wall-deep' : 'hover:bg-white hover:text-ink'
                    }`}
                  >
                    <Plus size={18} strokeWidth={2.5} />
                  </button>
                </li>
              )
            })}
          </ul>
          <button
            onClick={onAddSubject}
            className="mt-2 min-h-11 text-[15px] font-semibold underline decoration-2 underline-offset-4 hover:no-underline"
          >
            Add subject
          </button>
        </aside>
        {/* Buddy's hands, over the card's top edge */}
        <svg
          viewBox="0 0 150 24"
          aria-hidden="true"
          className="pointer-events-none absolute -top-[9px] right-4 h-6 w-[150px]"
        >
          <g fill="#f7fffa" stroke={INK} strokeWidth="4">
            <rect x="18" y="3" width="24" height="16" rx="8" />
            <rect x="104" y="3" width="24" height="16" rx="8" />
          </g>
        </svg>
      </div>
    </>
  )
}

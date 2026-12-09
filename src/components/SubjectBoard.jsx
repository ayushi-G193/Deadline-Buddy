import { Plus } from 'lucide-react'
import PeekingBuddy, { BuddyHands } from './PeekingBuddy'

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
        <PeekingBuddy face={awake ? 'awake' : 'asleep'} />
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
        <BuddyHands />
      </div>
    </>
  )
}

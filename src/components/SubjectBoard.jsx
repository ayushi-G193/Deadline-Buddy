import { Plus } from 'lucide-react'

// Laptop: the tea-stall menu board, with open tasks where the prices would be.
// Phone: the same subjects as a row of chips above the list.
export default function SubjectBoard({ courses, stats, term, selected, onSelect, onAddTask, onAddSubject }) {
  const of = (c) => stats[c.id] ?? { open: 0, overdue: 0 }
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

      <aside className="on-dark hidden rounded-2xl bg-ink px-5 pt-5 pb-4 text-white lg:block">
        <h2 className="font-display text-2xl leading-tight font-bold">Term {term} subjects</h2>
        <ul className="mt-2">
          {courses.map((c) => {
            const active = selected === c.id
            const { open, overdue } = of(c)
            return (
              <li key={c.id} className={`group -mx-2.5 flex items-center rounded-lg ${active ? 'bg-white text-ink' : 'hover:bg-white/10'}`}>
                <button
                  aria-pressed={active}
                  title={active ? 'Show all subjects' : `Show only ${c.name}`}
                  onClick={() => onSelect(active ? '' : c.id)}
                  className="flex min-w-0 flex-1 items-end gap-2 py-2 pl-2.5 text-left text-base leading-tight"
                >
                  <span className="mb-1 h-3 w-3 shrink-0 self-start rounded-full mt-1" style={{ backgroundColor: c.color }} />
                  <span className="font-medium">{c.name}</span>
                  <span aria-hidden="true" className="mb-1 min-w-3 flex-1 border-b-2 border-dotted border-current opacity-40" />
                  <span className="font-display text-xl leading-5 font-bold">{open + overdue}</span>
                  <span className="sr-only">{`open tasks, ${overdue} overdue`}</span>
                </button>
                <button
                  onClick={() => onAddTask(c.id)}
                  aria-label={`Add a task for ${c.name}`}
                  title={`Add a task for ${c.name}`}
                  className={`mx-1.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${active ? 'hover:bg-wall-deep' : 'hover:bg-white hover:text-ink'}`}
                >
                  <Plus size={17} />
                </button>
              </li>
            )
          })}
        </ul>
        <button
          onClick={onAddSubject}
          className="mt-3 text-[15px] font-semibold underline decoration-2 underline-offset-4 hover:no-underline"
        >
          Add subject
        </button>
      </aside>
    </>
  )
}

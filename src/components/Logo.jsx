import { CalendarCheck2 } from 'lucide-react'

export default function Logo({ showText = true, light = false }) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={`grid h-8 w-8 place-items-center rounded-lg transition-transform duration-300 hover:-rotate-6 ${
          light ? 'bg-white/15 text-signal ring-1 ring-white/25' : 'bg-ink text-signal'
        }`}
      >
        <CalendarCheck2 size={18} />
      </span>
      {showText && (
        <span className={`font-display text-[17px] font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
          DeadlineBuddy
        </span>
      )}
    </span>
  )
}

import { CalendarCheck2 } from 'lucide-react'

export default function Logo({ showText = true, light = false }) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={`grid h-8 w-8 place-items-center rounded-lg ${
          light ? 'bg-white/15 text-white ring-1 ring-white/25' : 'bg-indigo-600 text-white'
        }`}
      >
        <CalendarCheck2 size={18} />
      </span>
      {showText && (
        <span className={`text-[15px] font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
          DeadlineBuddy
        </span>
      )}
    </span>
  )
}

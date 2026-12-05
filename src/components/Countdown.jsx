import { useState } from 'react'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// Each digit is keyed by its value, so only the digits that change replay the slide-in
function Unit({ value, label, size }) {
  const text = String(value).padStart(2, '0')
  return (
    <div>
      <div
        className={`flex font-display font-bold leading-none tracking-tight ${
          size === 'lg' ? 'text-[2.6rem] sm:text-6xl lg:text-7xl' : 'text-3xl'
        }`}
      >
        {text.split('').map((ch, i) => (
          <span key={`${i}-${ch}`} className="digit inline-block w-[0.6em] text-center">
            {ch}
          </span>
        ))}
      </div>
      <span className="mt-1.5 block text-xs font-medium text-white/55">{label}</span>
    </div>
  )
}

// Live days : hours : minutes : seconds until `msLeft` runs out
export default function Countdown({ msLeft, size = 'lg' }) {
  const ms = Math.max(0, msLeft)
  const units = [
    { label: 'days', value: Math.floor(ms / DAY) },
    { label: 'hours', value: Math.floor((ms % DAY) / HOUR) },
    { label: 'minutes', value: Math.floor((ms % HOUR) / MINUTE) },
    { label: 'seconds', value: Math.floor((ms % MINUTE) / SECOND) },
  ]
  return (
    <div className="flex items-start gap-2 sm:gap-3" role="timer" aria-live="off">
      {units.map((u, i) => (
        <div key={u.label} className="flex items-start gap-2 sm:gap-3">
          {i > 0 && (
            <span
              className={`font-display font-bold leading-none text-white/30 ${
                size === 'lg' ? 'text-[2.6rem] sm:text-6xl lg:text-7xl' : 'text-3xl'
              }`}
            >
              :
            </span>
          )}
          <Unit {...u} size={size} />
        </div>
      ))}
    </div>
  )
}

// A clock face with a second hand that sweeps in time with the real clock
export function ClockFace({ className = '' }) {
  // Start the sweep at the current second so it lines up with the countdown
  const [delay] = useState(() => {
    const d = new Date()
    return -(d.getSeconds() + d.getMilliseconds() / 1000)
  })
  return (
    <div aria-hidden="true" className={`pointer-events-none aspect-square rounded-full ${className}`}>
      <div className="clock-ticks absolute inset-0 rounded-full" />
      <div className="clock-sweep absolute inset-0 rounded-full" style={{ animationDelay: `${delay}s` }} />
      <div className="absolute inset-[30%] rounded-full border border-white/10" />
    </div>
  )
}

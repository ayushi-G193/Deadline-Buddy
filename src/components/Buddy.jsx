import { useEffect, useId, useState } from 'react'

const INK = '#14332b'

// How full the glass is. 7+ days left = full, 3 days = about half, 24 hours = a quarter, then the last sips.
export function chaiLevel(msLeft) {
  const days = msLeft / 86400000
  if (days <= 0) return 0
  if (days < 1) return 0.06 + 0.2 * days
  if (days < 3) return 0.26 + 0.29 * ((days - 1) / 2)
  return Math.min(1, 0.55 + 0.45 * ((days - 3) / 4))
}

function Face({ mood }) {
  const line = { fill: 'none', stroke: INK, strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round' }
  if (mood === 'clear')
    return (
      <g {...line}>
        <path d="M66 128q9-11 18 0M116 128q9-11 18 0" />
        <path d="M84 146q16 18 32 0" />
      </g>
    )
  if (mood === 'overdue')
    return (
      <g {...line}>
        <path d="M68 122l14 12M82 122l-14 12M118 122l14 12M132 122l-14 12" />
        <path d="M88 154q12-10 24 0" />
      </g>
    )
  if (mood === 'urgent')
    return (
      <g>
        <circle cx="75" cy="128" r="13" fill="#fff" stroke={INK} strokeWidth="5" />
        <circle cx="125" cy="128" r="13" fill="#fff" stroke={INK} strokeWidth="5" />
        <circle cx="75" cy="130" r="4.5" fill={INK} />
        <circle cx="125" cy="130" r="4.5" fill={INK} />
        <path d="M84 158l8-6 8 6 8-6 8 6" {...line} strokeWidth="5" />
      </g>
    )
  if (mood === 'soon')
    return (
      <g>
        <circle cx="76" cy="128" r="6.5" fill={INK} />
        <circle cx="124" cy="128" r="6.5" fill={INK} />
        <path d="M64 114l17-6M136 114l-17-6M88 152q12-5 24 0" {...line} strokeWidth="5" />
      </g>
    )
  return (
    <g>
      <circle cx="76" cy="128" r="6.5" fill={INK} />
      <circle cx="124" cy="128" r="6.5" fill={INK} />
      <path d="M86 146q14 14 28 0" {...line} />
    </g>
  )
}

// Buddy is a cutting-chai glass. mood: clear | later | soon | urgent | overdue
export default function Buddy({ mood = 'later', level = 1, className = '' }) {
  const id = useId()
  const [poured, setPoured] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setPoured(true), 80)
    return () => clearTimeout(t)
  }, [])

  const tipped = mood === 'overdue'
  const shown = poured && !tipped ? level : 0
  const GLASS = 'M36 62h128l-17 158q-1 10-11 10H64q-10 0-11-10z'

  return (
    <svg viewBox="0 0 200 244" className={className} aria-hidden="true" focusable="false">
      {tipped && (
        <path
          d="M3 228q-4-13 12-15 6-9 24-7 22-6 40 3 24 2 24 12 0 12-20 12H16q-11 1-13-5z"
          fill="#c98646"
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />
      )}
      {(mood === 'later' || mood === 'clear') && (
        <g className="buddy-steam" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round">
          <path d="M82 50q-12-11 0-22t0-22" />
          <path d="M118 50q-12-11 0-22t0-22" />
        </g>
      )}
      <g transform={tipped ? 'translate(54 80) rotate(-82 76 112) scale(.76)' : undefined}>
        <clipPath id={id}>
          <path d={GLASS} />
        </clipPath>
        <path d={GLASS} fill="#f7fffa" />
        <g clipPath={`url(#${id})`}>
          <g className="buddy-chai" style={{ transform: `translateY(${(1 - shown) * 152}px)` }}>
            <rect x="20" y="76" width="160" height="170" fill="#c98646" />
            <rect x="20" y="76" width="160" height="11" fill="#eec08d" />
          </g>
          {/* the fluted base every chai glass has */}
          <path
            d="M66 184l4 50M83 184l2 50M100 184v50M117 184l-2 50M134 184l-4 50"
            stroke={INK}
            strokeOpacity=".28"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
        <path d={GLASS} fill="none" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
        <Face mood={mood} />
      </g>
      {mood === 'urgent' && (
        <path d="M176 84q13 19 0 26-13-7 0-26z" fill="#a9e1f5" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      )}
    </svg>
  )
}

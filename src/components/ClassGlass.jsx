import { useId } from 'react'

const INK = '#14332b'
const GLASS = 'M16 24h68l-9 80q-.6 6-6.6 6H31.6q-6 0-6.6-6z'

// A small cutting-chai glass, Buddy's cousin without the face.
// state: full (class still to come) | live (class on now: half drunk, steaming) | empty (class over)
// band: the subject's colour, painted round the glass like a sticker
export default function ClassGlass({ state = 'full', band, className = '' }) {
  const id = useId()
  const top = state === 'full' ? 34 : state === 'live' ? 62 : 200
  return (
    <svg viewBox="0 0 100 116" className={className} overflow="visible" aria-hidden="true" focusable="false">
      {state === 'live' && (
        <g className="buddy-steam" fill="none" stroke={INK} strokeOpacity=".55" strokeWidth="4" strokeLinecap="round">
          <path d="M40 20q-7-6 0-12t0-12" />
          <path d="M60 20q-7-6 0-12t0-12" />
        </g>
      )}
      <clipPath id={id}>
        <path d={GLASS} />
      </clipPath>
      <path d={GLASS} fill="#f7fffa" />
      <g clipPath={`url(#${id})`}>
        <rect x="0" y={top} width="100" height="120" fill="#c98646" />
        <rect x="0" y={top} width="100" height="6" fill="#eec08d" />
        {/* the ring of chai left at the bottom of a finished glass */}
        {state === 'empty' && <rect x="0" y="99" width="100" height="12" fill="#c98646" fillOpacity=".35" />}
        {band && <rect x="0" y="44" width="100" height="9" fill={band} fillOpacity={state === 'empty' ? 0.45 : 0.9} />}
        <path
          d="M34 84l2 22M44 84l1 22M56 84l-1 22M66 84l-2 22"
          stroke={INK}
          strokeOpacity=".25"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      <path d={GLASS} fill="none" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    </svg>
  )
}

const INK = '#14332b'

// Buddy hanging over the top edge of a card. Put <PeekingBuddy> before the card and <BuddyHands> after it,
// inside a `relative` box with about 84px of space above the card.
// face: awake | asleep | shy (hands over eyes) | worried. look: -1 (left) to 1 (right), where the eyes point.
export default function PeekingBuddy({ face = 'awake', look = 0 }) {
  const steam = face === 'awake'
  const dx = Math.max(-1, Math.min(1, look)) * 6
  const dy = look === 0 ? 0 : 3
  return (
    <>
      <svg
        viewBox="0 0 150 104"
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none absolute -top-[76px] right-4 h-[104px] w-[150px] overflow-visible"
      >
        {steam && (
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
          {face === 'asleep' ? (
            <path d="M49 52q7 6 13 0M84 52q7 6 13 0M70 65h7" />
          ) : face === 'worried' ? (
            <>
              <circle cx="57" cy="55" r="4.3" fill={INK} stroke="none" />
              <circle cx="91" cy="55" r="4.3" fill={INK} stroke="none" />
              <path d="M48 47l13-5M100 47l-13-5M67 69q7-6 14 0" />
            </>
          ) : (
            <>
              <g style={{ transform: `translate(${dx}px, ${dy}px)`, transition: 'transform 180ms ease-out' }}>
                <circle cx="56" cy="53" r="4.3" fill={INK} stroke="none" />
                <circle cx="90" cy="53" r="4.3" fill={INK} stroke="none" />
              </g>
              <path d="M66 64q8 8 15 0" />
            </>
          )}
        </g>
      </svg>
      {face === 'asleep' && (
        <span aria-hidden="true" className="font-display absolute -top-[104px] right-5 text-[22px] font-bold text-leaf">
          z<span className="text-base">z</span>
        </span>
      )}
    </>
  )
}

// The hands sit on the card's top edge. When shy, they slide up over Buddy's eyes.
export function BuddyHands({ shy = false }) {
  const hand = (x, to) => ({
    transform: shy ? `translate(${to}px, -24px)` : 'none',
    transition: 'transform 260ms cubic-bezier(0.3, 1.4, 0.5, 1)',
  })
  return (
    <svg
      viewBox="0 0 150 24"
      aria-hidden="true"
      className="pointer-events-none absolute -top-[9px] right-4 h-6 w-[150px] overflow-visible"
    >
      <g fill="#f7fffa" stroke={INK} strokeWidth="4">
        <rect x="18" y="3" width="24" height="16" rx="8" style={hand(18, 26)} />
        <rect x="104" y="3" width="24" height="16" rx="8" style={hand(104, -23)} />
      </g>
    </svg>
  )
}

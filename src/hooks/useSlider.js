import { useLayoutEffect, useRef, useState } from 'react'

// Moves a highlight behind the active tab. Put `ref` on the (position: relative) tab row,
// `data-slide` on each tab, and render <span className="slider" style={style} /> inside the row.
export function useSlider(activeIndex) {
  const ref = useRef(null)
  const first = useRef(true)
  const [style, setStyle] = useState({ opacity: 0 })

  useLayoutEffect(() => {
    const row = ref.current
    if (!row) return
    const measure = () => {
      const tab = row.querySelectorAll('[data-slide]')[activeIndex]
      if (!tab) return setStyle({ opacity: 0 })
      setStyle({
        width: tab.offsetWidth,
        height: tab.offsetHeight,
        transform: `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`,
        opacity: 1,
        // Jump straight to the first tab instead of sliding in from the corner
        ...(first.current ? { transition: 'none' } : null),
      })
      first.current = false
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    return () => observer.disconnect()
  }, [activeIndex])

  return [ref, style]
}

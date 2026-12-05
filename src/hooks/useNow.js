import { useEffect, useState } from 'react'

// Re-renders every 30 seconds so countdowns and "overdue" stay live without a page refresh
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

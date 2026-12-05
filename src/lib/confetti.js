// A small confetti burst at a point on the screen, played when a task is completed.
const COLORS = ['#ffd23f', '#f0524f', '#2bb673', '#4e5dbd', '#7dd3fc']

export function burst(x, y, pieces = 26) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const root = document.createElement('div')
  root.className = 'confetti'
  root.style.left = `${x}px`
  root.style.top = `${y}px`
  for (let i = 0; i < pieces; i++) {
    const piece = document.createElement('i')
    const angle = Math.random() * Math.PI * 2
    const distance = 40 + Math.random() * 80
    piece.style.setProperty('--dx', `${Math.cos(angle) * distance}px`)
    piece.style.setProperty('--dy', `${Math.sin(angle) * distance - 40}px`)
    piece.style.setProperty('--r', `${Math.random() * 720 - 360}deg`)
    piece.style.background = COLORS[i % COLORS.length]
    piece.style.animationDelay = `${Math.random() * 60}ms`
    if (i % 3 === 0) piece.style.borderRadius = '50%'
    root.appendChild(piece)
  }
  document.body.appendChild(root)
  setTimeout(() => root.remove(), 1200)
}

import { useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'

export function GlareCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [point, setPoint] = useState({ x: 50, y: 50, tiltX: 0, tiltY: 0 })
  const reduceMotion = useReducedMotion()
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    setPoint({
      x: x * 100,
      y: y * 100,
      tiltX: (0.5 - y) * 3,
      tiltY: (x - 0.5) * 3,
    })
  }
  const resetPointer = () => setPoint((current) => ({ ...current, tiltX: 0, tiltY: 0 }))
  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      style={{ '--glare-x': `${point.x}%`, '--glare-y': `${point.y}%`, '--tilt-x': `${point.tiltX}deg`, '--tilt-y': `${point.tiltY}deg` } as CSSProperties}
      className={`group/glare relative overflow-hidden transition-transform duration-300 [transform:perspective(900px)_rotateX(var(--tilt-x))_rotateY(var(--tilt-y))] motion-safe:hover:-translate-y-1 ${className}`}
    >
      {children}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/glare:opacity-100" style={{ background: 'radial-gradient(circle at var(--glare-x) var(--glare-y), rgb(255 255 255 / 0.28), transparent 38%)' }} />
    </div>
  )
}

import { Children, useRef, useState, type ReactNode, type RefObject } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'

function CarouselCard({
  children,
  container,
}: {
  children: ReactNode
  container: RefObject<HTMLDivElement | null>
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollXProgress } = useScroll({
    container,
    target: cardRef,
    axis: 'x',
    offset: ['start end', 'end start'],
  })
  const scale = useTransform(scrollXProgress, [0, 0.5, 1], [0.92, 1, 0.92])
  const rotateY = useTransform(scrollXProgress, [0, 0.5, 1], [5, 0, -5])
  const opacity = useTransform(scrollXProgress, [0, 0.15, 0.85, 1], [0.65, 1, 1, 0.65])

  return (
    <motion.div
      ref={cardRef}
      style={reduceMotion ? undefined : { scale, rotateY, opacity }}
      className="w-[min(78vw,19rem)] shrink-0 snap-start sm:w-[min(42vw,22rem)] lg:w-[calc((100%-3rem)/4)]"
    >
      {children}
    </motion.div>
  )
}

export function AppleCardsCarousel({ children, label }: { children: ReactNode; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const cards = Children.toArray(children)
  const [scrollProgress, setScrollProgress] = useState(0)
  const reduceMotion = useReducedMotion()

  const move = (direction: number) => {
    const track = trackRef.current
    if (!track) return
    track.scrollBy({ left: direction * Math.max(280, track.clientWidth * 0.72), behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const updateProgress = () => {
    const track = trackRef.current
    if (!track) return
    const maxScroll = track.scrollWidth - track.clientWidth
    setScrollProgress(maxScroll > 0 ? track.scrollLeft / maxScroll : 1)
  }

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2">
        <button type="button" aria-label={`Previous ${label}`} onClick={() => move(-1)} className="grid size-10 place-items-center rounded-full border border-sand text-brown transition-colors hover:bg-beige focus-visible:outline-offset-2 disabled:opacity-40" disabled={scrollProgress <= 0.01}>←</button>
        <button type="button" aria-label={`Next ${label}`} onClick={() => move(1)} className="grid size-10 place-items-center rounded-full border border-sand text-brown transition-colors hover:bg-beige focus-visible:outline-offset-2 disabled:opacity-40" disabled={scrollProgress >= 0.99}>→</button>
      </div>
      <div ref={trackRef} onScroll={updateProgress} role="region" aria-label={label} tabIndex={0} className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4 [perspective:1000px] focus-visible:outline-offset-4">
        {cards.map((card, index) => <CarouselCard key={index} container={trackRef}>{card}</CarouselCard>)}
      </div>
      <div aria-hidden="true" className="mt-1 h-px bg-sand/50">
        <div className="h-px bg-brown transition-[width] duration-150" style={{ width: `${Math.max(8, scrollProgress * 100)}%` }} />
      </div>
    </div>
  )
}

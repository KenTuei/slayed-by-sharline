import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef, type FocusEventHandler, type MouseEventHandler, type ReactNode } from 'react'

type HeroParallaxProps = {
  background: ReactNode
  children: ReactNode
  className?: string
  'aria-label'?: string
  'aria-roledescription'?: string
  onMouseEnter?: MouseEventHandler<HTMLElement>
  onMouseLeave?: MouseEventHandler<HTMLElement>
  onFocusCapture?: FocusEventHandler<HTMLElement>
  onBlurCapture?: FocusEventHandler<HTMLElement>
}

export function HeroParallax({ background, children, className = '', ...props }: HeroParallaxProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '12%'])
  return (
    <motion.section ref={sectionRef} className={className} {...props}>
      <motion.div aria-hidden="false" className="absolute inset-0 overflow-hidden" style={{ y: reduceMotion ? 0 : imageY, scale: reduceMotion ? 1 : 1.08 }}>
        {background}
      </motion.div>
      {children}
    </motion.section>
  )
}

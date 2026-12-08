import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

export function StickyScrollReveal({ children, className = '', sticky = false }: { children: ReactNode; className?: string; sticky?: boolean }) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      initial={{ opacity: 0, y: reduceMotion ? 0 : 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.2, 0.7, 0.2, 1] }}
      className={`${sticky ? 'lg:sticky lg:top-24 lg:self-start' : ''} ${className}`}
    >
      {children}
    </motion.div>
  )
}

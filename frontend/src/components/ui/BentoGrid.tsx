import type { ReactNode } from 'react'

export function BentoGrid({ children, className = '', featured = false }: { children: ReactNode; className?: string; featured?: boolean }) {
  return <div data-featured={featured || undefined} className={`bento-grid grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 ${className}`}>{children}</div>
}

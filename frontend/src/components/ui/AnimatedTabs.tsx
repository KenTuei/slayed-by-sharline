import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

export interface AnimatedTabItem {
  id: string
  label: string
  content: ReactNode
}

export function AnimatedTabs({ items, activeId, onChange }: {
  items: AnimatedTabItem[]
  activeId: string
  onChange: (id: string) => void
}) {
  const reduceMotion = useReducedMotion()
  return (
    <div>
      <div role="tablist" aria-label="Product information" className="flex flex-wrap gap-2 border-b border-sand/50">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={activeId === item.id}
            aria-controls={`panel-${item.id}`}
            tabIndex={activeId === item.id ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              const index = items.findIndex((tab) => tab.id === activeId)
              const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length
              onChange(items[nextIndex].id)
              document.getElementById(`tab-${items[nextIndex].id}`)?.focus()
            }}
            className="relative px-3 py-3 text-sm font-medium text-mocha focus-visible:outline-offset-2"
          >
            {item.label}
            {activeId === item.id && <motion.span layoutId="active-tab" className="absolute inset-x-2 bottom-0 h-0.5 bg-brown" transition={{ duration: reduceMotion ? 0 : 0.2 }} />}
          </button>
        ))}
      </div>
      {items.map((item) => activeId === item.id && (
        <motion.div key={item.id} role="tabpanel" id={`panel-${item.id}`} aria-labelledby={`tab-${item.id}`} tabIndex={0} initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.18 }} className="pt-5">
          {item.content}
        </motion.div>
      ))}
    </div>
  )
}

import type { ReactNode } from 'react'

interface AdminPageHeaderProps {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
}

export function AdminPageHeader({ eyebrow, title, description, action }: AdminPageHeaderProps) {
  return (
    <header className="admin-page-header flex flex-wrap items-end justify-between gap-5 border-b border-[#d8c8b6] pb-6 sm:pb-7">
      <div>
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#806b5b]">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl tracking-tight text-[#38271f] sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6f5b4d]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  )
}

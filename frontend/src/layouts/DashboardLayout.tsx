import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { NavLink, Outlet } from 'react-router-dom'
import { SignOutButton } from '../components/auth/SignOutButton'

interface DashboardLayoutProps {
  title: string
  basePath: string
  links: Array<{ label: string; to: string }>
  theme?: 'default' | 'admin'
}

export function DashboardLayout({
  title,
  basePath,
  links,
  theme = 'default',
}: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const reduceMotion = useReducedMotion()
  const isAdminTheme = theme === 'admin'
  const navClass = (isActive: boolean) =>
    `flex min-h-11 items-center gap-3 rounded-sm px-3 text-sm transition-colors ${
      isAdminTheme
        ? isActive ? 'bg-cream text-brown' : 'text-cream/90 hover:bg-white/10'
        : isActive ? 'bg-brown text-cream' : 'text-brown hover:bg-beige/70'
    }`

  return (
    <div className="min-h-screen bg-cream text-brown">
      <header className="border-b border-beige bg-white/60">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between px-[var(--spacing-page-x)] py-5">
          <NavLink
            to="/"
            className="font-display text-lg font-semibold tracking-[0.12em]"
          >
            SLAYED BY SHARLINE
          </NavLink>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm font-semibold uppercase tracking-wider sm:inline">
              {title}
            </span>
            <SignOutButton />
          </div>
        </div>
        <div className="mx-auto flex max-w-[90rem] justify-end px-[var(--spacing-page-x)] pb-3 md:hidden">
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="dashboard-navigation"
            onClick={() => setMobileOpen((open) => !open)}
            className="min-h-10 rounded-full border border-sand px-4 text-xs font-semibold text-brown"
          >
            {mobileOpen ? 'Close menu' : 'Open menu'}
          </button>
        </div>
      </header>
      <div className={`mx-auto grid max-w-[90rem] ${collapsed ? 'md:grid-cols-[88px_minmax(0,1fr)]' : 'md:grid-cols-[240px_minmax(0,1fr)]'}`}>
        <motion.nav
          id="dashboard-navigation"
          aria-label={`${title} navigation`}
          initial={false}
          animate={{ width: collapsed ? 88 : 240 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className={`${mobileOpen ? 'block' : 'hidden'} !w-full min-w-0 border-b p-3 transition-[width] md:sticky md:top-0 md:block md:h-[calc(100vh-73px)] md:overflow-y-auto md:border-r md:border-b-0 md:p-4 ${isAdminTheme ? 'border-brown bg-[#80604a] text-cream md:border-[#6f513d]' : 'border-beige bg-transparent'} ${collapsed ? 'md:!w-[88px]' : 'md:!w-[240px]'}`}
        >
          <button
            type="button"
            aria-label={collapsed ? 'Expand dashboard navigation' : 'Collapse dashboard navigation'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
            className={`mb-3 hidden min-h-10 w-full items-center justify-between rounded-sm px-3 text-xs font-semibold md:flex ${isAdminTheme ? 'text-cream/75 hover:bg-white/10' : 'text-mocha hover:bg-beige/70'}`}
          >
            <span>{collapsed ? 'Expand' : 'Navigation'}</span>
            <span aria-hidden="true">{collapsed ? '→' : '←'}</span>
          </button>
          <NavLink
            to={basePath}
            end
            title={collapsed ? 'Overview' : undefined}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => navClass(isActive)}
          >
            {collapsed ? <span aria-hidden="true">O</span> : 'Overview'}
          </NavLink>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              title={collapsed ? link.label : undefined}
              aria-label={collapsed ? link.label : undefined}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => navClass(isActive)}
            >
              {collapsed ? <span aria-hidden="true">{link.label.charAt(0)}</span> : link.label}
            </NavLink>
          ))}
        </motion.nav>
        <main id="main-content" className="min-w-0 px-2 sm:px-4">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

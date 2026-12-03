import { NavLink, Outlet } from 'react-router-dom'
import { SignOutButton } from '../components/auth/SignOutButton'

interface DashboardLayoutProps {
  title: string
  basePath: string
  links: Array<{ label: string; to: string }>
}

export function DashboardLayout({
  title,
  basePath,
  links,
}: DashboardLayoutProps) {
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
      </header>
      <div className="mx-auto grid max-w-[90rem] md:grid-cols-[14rem_1fr]">
        <nav
          className="border-b border-beige p-4 md:min-h-[calc(100vh-73px)] md:border-r md:border-b-0"
          aria-label={`${title} navigation`}
        >
          <NavLink
            to={basePath}
            end
            className={({ isActive }) =>
              `block rounded-soft px-3 py-2 text-sm ${
                isActive ? 'bg-beige font-semibold' : 'hover:bg-beige/50'
              }`
            }
          >
            Overview
          </NavLink>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `block rounded-soft px-3 py-2 text-sm ${
                  isActive ? 'bg-beige font-semibold' : 'hover:bg-beige/50'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <main id="main-content" className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

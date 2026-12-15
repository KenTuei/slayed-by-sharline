import { type FormEvent, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { SignOutButton } from '../components/auth/SignOutButton'
import { DashboardWaveBackdrop } from '../components/common/DashboardWaveBackdrop'

interface DashboardLayoutProps {
  title: string
  basePath: string
  links: Array<{ label: string; to: string }>
  theme?: 'default' | 'admin'
}

function AdminNavIcon({ label }: { label: string }) {
  const paths: Record<string, string> = {
    'Products & Inventory': 'M3 7.5 12 3l9 4.5-9 4.5-9-4.5ZM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5M12 12v9',
    'Product Management': 'M4 5h16v14H4zM8 9h8M8 13h5M16 16h.01',
    Orders: 'M4 5h16v14H4zM8 9h8M8 12h8M8 15h5',
    Customers: 'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 4.2a3.5 3.5 0 0 1 0 6.6M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35',
    'Operations staff': 'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 11l2 2 4-4',
    'Sales & reports': 'M4 19V5M4 19h17M8 15l3-4 3 2 5-7',
    'Personal Orders enquiries': 'M4 5h16v11H9l-5 4V5ZM8 9h8M8 12h5',
    'Change password': 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3',
  }
  const path = paths[label] ?? 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[1.05rem] shrink-0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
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
  if (isAdminTheme) {
    return <AdminWorkspaceShell title={title} basePath={basePath} links={links} />
  }
  const navClass = (isActive: boolean) =>
    `flex min-h-11 items-center gap-3 ${isAdminTheme ? 'rounded-lg' : 'rounded-sm'} px-3 text-sm transition-colors ${
      isAdminTheme
        ? isActive ? 'bg-[#f4eadc] text-[#38271f] shadow-sm' : 'text-[#f5efe5]/85 hover:bg-white/10 hover:text-[#f5efe5]'
        : isActive ? 'bg-brown text-cream' : 'text-brown hover:bg-beige/70'
    }`

  return (
    <div className={`min-h-screen text-brown ${isAdminTheme ? 'bg-[#f5f0e8]' : 'bg-cream'}`} data-dashboard-theme={isAdminTheme ? 'admin' : 'default'}>
      <header className={`${isAdminTheme ? 'sticky top-0 z-30 border-[#e5d8c7] bg-[#fbf8f3]/95 backdrop-blur-md' : 'border-beige bg-white/60'} border-b`}>
        <div className={`mx-auto flex items-center justify-between gap-4 px-[var(--spacing-page-x)] ${isAdminTheme ? 'max-w-[100rem] py-3.5 sm:py-4' : 'max-w-[90rem] py-5'}`}>
          <NavLink
            to="/"
            className={`flex items-center gap-3 ${isAdminTheme ? 'group' : ''}`}
          >
            {isAdminTheme && <span className="grid size-10 place-items-center rounded-full border border-[#c6a77b]/60 font-display text-sm font-semibold text-[#c6a77b]">SBS</span>}
            <span className="grid">
              <span className="font-display text-base font-semibold tracking-wide sm:text-lg">SLAYED BY SHARLINE</span>
              {isAdminTheme && <span className="mt-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-[#806b5b]">Boutique management</span>}
            </span>
          </NavLink>
          <div className="flex items-center gap-4">
            <span className={`hidden text-xs font-semibold uppercase tracking-[0.16em] sm:inline ${isAdminTheme ? 'text-[#806b5b]' : ''}`}>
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
      <div className={`mx-auto grid ${isAdminTheme ? 'max-w-[100rem]' : 'max-w-[90rem]'} ${collapsed ? (isAdminTheme ? 'md:grid-cols-[84px_minmax(0,1fr)]' : 'md:grid-cols-[88px_minmax(0,1fr)]') : (isAdminTheme ? 'md:grid-cols-[250px_minmax(0,1fr)]' : 'md:grid-cols-[240px_minmax(0,1fr)]')}`}>
        <motion.nav
          id="dashboard-navigation"
          aria-label={`${title} navigation`}
          initial={false}
          animate={{ width: collapsed ? (isAdminTheme ? 84 : 88) : (isAdminTheme ? 250 : 240) }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className={`${mobileOpen ? 'block' : 'hidden'} !w-full min-w-0 border-b p-3 transition-[width] md:sticky md:top-[73px] md:block md:h-[calc(100vh-73px)] md:overflow-y-auto md:border-r md:border-b-0 md:p-4 ${isAdminTheme ? 'border-[#38271f] bg-[#38271f] text-[#f5efe5] md:border-[#554034]' : 'border-beige bg-transparent'} ${collapsed ? 'md:!w-[84px]' : 'md:!w-[250px]'}`}
        >
          <button
            type="button"
            aria-label={collapsed ? 'Expand dashboard navigation' : 'Collapse dashboard navigation'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
            className={`mb-5 hidden min-h-10 w-full items-center justify-between rounded-lg px-3 text-xs font-semibold md:flex ${isAdminTheme ? 'text-[#d4c5b5] hover:bg-white/10' : 'text-mocha hover:bg-beige/70'}`}
          >
            <span>{collapsed ? 'Expand' : 'Navigation'}</span>
            <span aria-hidden="true">{collapsed ? '→' : '←'}</span>
          </button>
          <NavLink
            to={basePath}
            end
            title={collapsed ? 'Overview' : undefined}
            aria-label={collapsed ? 'Overview' : undefined}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => navClass(isActive)}
          >
            {collapsed ? <span aria-hidden="true">⌂</span> : <><span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-white/10"><AdminNavIcon label="Overview" /></span>Overview</>}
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
              {collapsed ? <span aria-hidden="true">{isAdminTheme ? <AdminNavIcon label={link.label} /> : link.label.charAt(0)}</span> : isAdminTheme ? <><span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-white/10"><AdminNavIcon label={link.label} /></span>{link.label}</> : link.label}
            </NavLink>
          ))}
        </motion.nav>
        <main id="main-content" className={`relative isolate min-w-0 px-2 sm:px-4 ${isAdminTheme ? 'admin-workspace' : ''}`}>
          <DashboardWaveBackdrop />
          <div className="relative z-10"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}

function AdminWorkspaceShell({
  title,
  basePath,
  links,
}: Pick<DashboardLayoutProps, 'title' | 'basePath' | 'links'>) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const preferenceKey = basePath === '/operations' ? 'sbs-operations-sidebar-collapsed' : 'sbs-admin-sidebar-collapsed'
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem(preferenceKey) === 'true' }
    catch { return false }
  })
  const navigate = useNavigate()
  const location = useLocation()
  const [productSearch, setProductSearch] = useState('')
  const isAdmin = basePath === '/admin'
  const mainLinks = isAdmin
    ? links.filter((link) => ['/admin/products', '/admin/product-management', '/admin/orders', '/admin/customers'].includes(link.to))
    : links.filter((link) => !['Issues & Follow-ups', 'Customer Communication', 'Activity History', 'Change password'].includes(link.label))
  const businessLinks = isAdmin
    ? links.filter((link) => ['/admin/staff', '/admin/reports', '/admin/personal-orders', '/admin/security'].includes(link.to))
    : links.filter((link) => ['Issues & Follow-ups', 'Customer Communication', 'Activity History', 'Change password'].includes(link.label))
  const linkIsActive = (to: string) => {
    const [path, query] = to.split('?')
    const pathMatches = location.pathname === path || location.pathname.startsWith(`${path}/`)
    if (!pathMatches) return false
    if (path === '/operations/orders') return query ? location.search === `?${query}` : location.search === ''
    return true
  }
  const activeLink = [...links].sort((left, right) => right.to.length - left.to.length).find((link) => linkIsActive(link.to))
  const activeTitle = location.pathname === basePath ? 'Overview' : activeLink?.label ?? title
  const navCollapsed = collapsed && !mobileOpen

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-10 items-center ${navCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} rounded-md text-[0.82rem] font-medium transition-colors ${isActive ? 'bg-white text-[#38271f] shadow-sm' : 'text-[#49372b] hover:bg-white/65'}`

  const renderLink = (link: { label: string; to: string }) => (
    <NavLink key={link.to} to={link.to} title={navCollapsed ? link.label : undefined} aria-label={navCollapsed ? link.label : undefined} onClick={() => setMobileOpen(false)} className={({ isActive }) => link.to.startsWith('/operations/orders') ? (isActive && linkIsActive(link.to) ? navLinkClass({ isActive: true }) : navLinkClass({ isActive: false })) : navLinkClass({ isActive })}>
      <span className="grid size-6 shrink-0 place-items-center text-[#49372b]"><AdminNavIcon label={link.label} /></span>
      {!navCollapsed && <span className="min-w-0 truncate">{link.label}</span>}
    </NavLink>
  )

  const searchProducts = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    navigate(`${basePath}/products${productSearch.trim() ? `?search=${encodeURIComponent(productSearch.trim())}` : ''}`)
  }

  const toggleCollapsed = () => setCollapsed((previous) => {
    const next = !previous
    try { window.localStorage.setItem(preferenceKey, String(next)) } catch { /* Preference remains usable for this session. */ }
    return next
  })

  return (
    <div className={`min-h-screen bg-[#f8f6f3] text-[#38271f] md:grid ${collapsed ? 'md:grid-cols-[5rem_minmax(0,1fr)]' : 'md:grid-cols-[15rem_minmax(0,1fr)]'}`}>
      <aside id="admin-mobile-menu" className={`${mobileOpen ? 'fixed inset-y-0 left-0 z-50 block w-[17rem] shadow-2xl' : 'hidden'} border-r border-[#eadfd8] bg-[#fbf2ef] px-4 py-5 md:sticky md:top-0 md:block md:h-screen md:overflow-y-auto ${collapsed ? 'md:w-20 md:px-3' : 'md:w-60 md:px-4 xl:px-5'}`}>
        <div className={`mb-7 flex items-center ${navCollapsed ? 'justify-center' : 'justify-between'} px-2`}>
          <NavLink to="/" onClick={() => setMobileOpen(false)} className="font-display text-[1.35rem] font-bold tracking-[0.06em] text-[#38271f]">
            <span className="sr-only">Slayed By Sharline home</span>
            <span aria-hidden="true">SBS</span>
          </NavLink>
          {!navCollapsed && <button type="button" onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-1 text-xs text-[#806b5b] md:hidden">Close</button>}
        </div>
        <button type="button" onClick={toggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} className="mb-4 hidden min-h-9 w-full items-center justify-center rounded-md border border-[#e3d5c8] text-sm font-semibold text-[#6f5b4d] transition-colors hover:bg-white/70 md:flex">
          {collapsed ? '→' : '←'}{!collapsed && <span className="ml-2 text-xs">Collapse</span>}
        </button>
        <nav aria-label={`${title} navigation`} className="space-y-1">
          {!navCollapsed && <p className="mb-2 px-3 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-[#8a7465]">Main</p>}
          <NavLink to={basePath} end title={navCollapsed ? 'Overview' : undefined} aria-label={navCollapsed ? 'Overview' : undefined} onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <span title={navCollapsed ? 'Overview' : undefined} aria-label={navCollapsed ? 'Overview' : undefined} className="grid size-6 shrink-0 place-items-center"><AdminNavIcon label="Overview" /></span>{!navCollapsed && 'Overview'}
          </NavLink>
          {mainLinks.map(renderLink)}
          {businessLinks.length > 0 && <>
            {!navCollapsed && <>
            <p className="mb-2 mt-7 px-3 pt-2 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-[#8a7465]">Business</p>
            </>}
            {businessLinks.map(renderLink)}
          </>}
        </nav>
        <div className="mt-8 border-t border-[#e6d9d1] pt-4 md:hidden"><SignOutButton /></div>
      </aside>
      {mobileOpen && <button type="button" aria-label="Close navigation menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-[#24170f]/35 md:hidden" />}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-[4.5rem] flex-wrap items-center justify-between gap-3 border-b border-[#e7e0da] bg-white/95 px-4 py-3 backdrop-blur sm:px-6 xl:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-expanded={mobileOpen} aria-controls="admin-mobile-menu" onClick={() => setMobileOpen((open) => !open)} className="rounded-md border border-[#e4d8ca] px-3 py-2 text-xs font-semibold text-[#49372b] md:hidden">Menu</button>
            <h1 className="truncate font-display text-xl font-semibold text-[#38271f] sm:text-2xl">{activeTitle}</h1>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-3 sm:gap-5">
            {isAdmin && <form onSubmit={searchProducts} className="hidden w-full max-w-[22rem] sm:block">
              <label className="flex min-h-10 items-center gap-2 rounded-full border border-[#d9cec5] bg-[#fffefd] px-4 text-[#806b5b] focus-within:border-[#b28e69] focus-within:ring-2 focus-within:ring-[#c6a77b]/20">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4.2 4.2"/></svg>
                <span className="sr-only">Search products</span>
                <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Search for product" className="w-full border-0 bg-transparent text-sm text-[#49372b] outline-none placeholder:text-[#99897c] focus:ring-0" />
              </label>
            </form>}
            <span className="hidden text-[0.65rem] font-medium text-[#806b5b] lg:inline">Nairobi · SBS</span>
            <SignOutButton />
          </div>
        </header>
        <main id="main-content" className="admin-workspace relative isolate min-w-0 px-2 sm:px-4 xl:px-6">
          <DashboardWaveBackdrop />
          <div className="relative z-10"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}

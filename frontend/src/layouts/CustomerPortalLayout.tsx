import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { SignOutButton } from '../components/auth/SignOutButton'
import { useAuth } from '../hooks/useAuth'
import { DashboardWaveBackdrop } from '../components/common/DashboardWaveBackdrop'

const groups = [
  { title: 'MY SHOP', items: [
    { label: 'Overview', to: '/account', icon: '⌂', end: true },
    { label: 'Shop All', to: '/shop', icon: '◇' },
    { label: 'New Arrivals', to: '/new-arrivals', icon: '✧' },
    { label: 'My Cart', to: '/cart', icon: '♧' },
    { label: 'My Wishlist', to: '/account/wishlist', icon: '♡' },
  ] },
  { title: 'MY ORDERS', items: [
    { label: 'All Orders', to: '/account/orders', icon: '▤' },
    { label: 'Track My Orders', to: '/account/orders', icon: '↗' },
  ] },
  { title: 'MY ACCOUNT', items: [
    { label: 'My Profile', to: '/account/profile', icon: '○' },
    { label: 'My Addresses', to: '/account/addresses', icon: '⌖' },
    { label: 'Change Password', to: '/account/security', icon: '⌑' },
  ] },
  { title: 'MY SERVICES', items: [
    { label: 'Personal Orders', to: '/personal-orders', icon: '✉' },
    { label: 'My Reviews', to: '/account/reviews', icon: '☆' },
    { label: 'Help & Contact', to: '/contact', icon: '?' },
  ] },
]

const preferenceKey = 'sbs-customer-sidebar-collapsed'

export function CustomerPortalLayout() {
  const { user } = useAuth()
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem(preferenceKey) === 'true' }
    catch { return false }
  })
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggleCollapsed = () => setCollapsed((value) => {
    const next = !value
    try { window.localStorage.setItem(preferenceKey, String(next)) } catch { /* storage may be unavailable */ }
    return next
  })

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-[#faf7f1] text-[#38271f]">
      <header className="border-b border-[#e8ded2] bg-[#fffdf9]">
        <div className="mx-auto flex max-w-[100rem] items-center justify-between gap-4 px-[var(--spacing-page-x)] py-4">
          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-[#806b5b]">Your private shopping space</p>
            <h1 className="mt-1 font-display text-xl text-[#38271f]">My SBS</h1>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="hidden text-sm text-[#665449] sm:block">{user?.fullName ?? user?.email}</span>
            <SignOutButton />
            <button type="button" className="rounded-full border border-[#c9b8a5] px-3 py-2 text-xs font-semibold md:hidden" aria-expanded={mobileOpen} aria-controls="customer-sidebar" onClick={() => setMobileOpen((open) => !open)}>
              {mobileOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
      </header>

      <div className={`mx-auto grid max-w-[100rem] ${collapsed ? 'md:grid-cols-[5.25rem_minmax(0,1fr)]' : 'md:grid-cols-[17rem_minmax(0,1fr)]'}`}>
        <aside id="customer-sidebar" className={`${mobileOpen ? 'block' : 'hidden'} border-b border-[#e8ded2] bg-[#f3ede4] p-3 md:sticky md:top-0 md:block md:h-[calc(100vh-4.5rem)] md:overflow-y-auto md:border-b-0 md:border-r md:p-4`}>
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-[#e5d9cb] bg-[#fffdf9]/80 p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[#c6a77b] bg-[#f8f1e7] font-display text-sm text-[#684c31]">{user?.fullName?.trim().charAt(0).toUpperCase() || 'S'}</span>
            <span className={`min-w-0 ${collapsed ? 'hidden md:block' : ''}`}><span className="block truncate text-sm font-semibold">{user?.fullName ?? 'SBS customer'}</span><span className="block truncate text-xs text-[#806b5b]">{user?.email}</span></span>
          </div>
          <button type="button" onClick={toggleCollapsed} className="mb-4 hidden w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-[#806b5b] hover:bg-white/70 md:flex" aria-label={collapsed ? 'Expand customer navigation' : 'Collapse customer navigation'} aria-expanded={!collapsed}>
            {!collapsed && <span>Navigation</span>}<span aria-hidden="true">{collapsed ? '→' : '←'}</span>
          </button>
          <nav aria-label="Customer account navigation" className="space-y-5">
            {groups.map((group) => <div key={group.title}>
              <h2 className={`mb-2 px-3 text-[0.6rem] font-bold tracking-[0.2em] text-[#9b8878] ${collapsed ? 'hidden md:block' : ''}`}>{group.title}</h2>
              <ul className="space-y-1">{group.items.map((item) => <li key={`${group.title}-${item.label}`}>
                <NavLink to={item.to} end={item.end} title={collapsed ? item.label : undefined} aria-label={collapsed ? item.label : undefined} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] ${isActive ? 'bg-[#38271f] font-semibold text-[#f8f2e9] shadow-sm' : 'text-[#665449] hover:bg-white/80 hover:text-[#38271f]'}`}>
                  <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center text-base">{item.icon}</span><span className={collapsed ? 'hidden md:inline' : ''}>{item.label}</span>
                </NavLink>
              </li>)}</ul>
            </div>)}
          </nav>
        </aside>
        <main id="customer-main" className="relative isolate min-w-0 px-2 sm:px-5 lg:px-8">
          <DashboardWaveBackdrop />
          <div className="relative z-10"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}

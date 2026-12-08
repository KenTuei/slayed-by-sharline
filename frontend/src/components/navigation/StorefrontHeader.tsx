import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCart } from '../../hooks/useCart'
import { useAuth } from '../../hooks/useAuth'
import { AnimatedTooltip } from '../ui/AnimatedTooltip'

const navigation = [
  { label: "Women's Shoes", to: '/shop/womens-shoes' },
  { label: "Men's Shoes", to: '/shop/mens-shoes' },
  { label: 'Sporty Footwear', to: '/shop/sporty-footwear' },
  { label: 'Handbags', to: '/shop/handbags' },
  { label: 'Combos', to: '/combos' },
  { label: 'New Arrivals', to: '/new-arrivals' },
]

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" strokeLinecap="round" />
    </svg>
  )
}

function AccountIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" strokeLinecap="round" />
    </svg>
  )
}

function ShoppingBagIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M5 8h14l1 13H4L5 8Z" strokeLinejoin="round" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" strokeLinecap="round" />
    </svg>
  )
}

interface StorefrontHeaderProps {
  overlay?: boolean
}

export function StorefrontHeader({ overlay = false }: StorefrontHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const mobileNavRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const { user } = useAuth()
  const { itemCount } = useCart()
  const accountPath = user ? '/account' : '/login'
  const accountLabel = user ? 'My account' : 'Sign in'

  useEffect(() => {
    if (!menuOpen) return
    const firstLink = mobileNavRef.current?.querySelector<HTMLAnchorElement>('a[href]')
    firstLink?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  return (
    <header
      className={`z-40 border-b border-beige/80 bg-cream/95 backdrop-blur ${
        overlay ? 'absolute inset-x-0 top-0 border-transparent bg-transparent' : 'sticky top-0'
      }`}
    >
      <div
        className={`mx-auto flex h-[4.5rem] max-w-[90rem] items-center justify-between gap-4 px-[var(--spacing-page-x)] ${
          overlay
            ? 'mt-3 rounded-full border border-white/70 bg-cream/90 shadow-[0_8px_30px_rgba(73,55,43,0.10)] backdrop-blur-md'
            : ''
        }`}
      >
        <NavLink
          to="/"
          className="flex shrink-0 items-center gap-2.5 text-brown"
          aria-label="Slayed By Sharline home"
          onClick={() => setMenuOpen(false)}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-sand font-display text-xs font-semibold tracking-tight text-mocha md:h-10 md:w-10 md:text-sm">
            SBS
          </span>
          <span className="flex flex-col leading-none">
            <span className="whitespace-nowrap font-display text-sm font-semibold tracking-[0.01em] sm:text-base">
              Slayed By Sharline
            </span>
            <span className="mt-1.5 hidden text-[0.55rem] font-medium uppercase tracking-[0.18em] text-mocha sm:block">
              Shoes · Handbags · Style
            </span>
          </span>
        </NavLink>

        <nav className="hidden items-center gap-4 lg:gap-5 xl:flex" aria-label="Primary navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap text-xs transition-colors hover:text-mocha xl:text-sm ${
                  isActive ? 'border-b border-brown pb-1 text-brown' : 'text-brown/75'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/personal-orders"
            className={({ isActive }) =>
              `ml-1 whitespace-nowrap border-l border-sand pl-4 text-xs font-medium transition-colors hover:text-mocha xl:text-sm ${
                isActive
                  ? 'text-brown underline decoration-sand underline-offset-4'
                  : 'text-brown/85'
              }`
            }
          >
            Personal Orders
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <AnimatedTooltip label="Search the collection">
            <NavLink
              to="/search"
              aria-label="Search"
              className="hidden items-center text-brown/75 transition-colors hover:text-mocha sm:flex"
            >
              <SearchIcon />
            </NavLink>
          </AnimatedTooltip>
          <NavLink
            to={accountPath}
            aria-label={accountLabel}
            title={accountLabel}
            className="hidden items-center text-brown/75 transition-colors hover:text-mocha sm:flex"
          >
            <AccountIcon />
          </NavLink>
          <NavLink
            to="/cart"
            aria-label={`Shopping bag, ${itemCount} items`}
            title="Shopping bag"
            className="flex h-10 items-center gap-2 rounded-full border border-brown px-3 text-sm font-semibold text-brown transition-colors hover:bg-brown hover:text-cream"
          >
            <ShoppingBagIcon />
            <span className="hidden xl:inline">Bag</span>
            {itemCount > 0 && (
              <span
                aria-hidden="true"
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cream px-1 text-[0.65rem] font-bold text-brown"
              >
                {itemCount}
              </span>
            )}
          </NavLink>
          <button
            type="button"
            ref={menuButtonRef}
            className="grid size-10 place-items-center rounded-full border border-brown xl:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true" className="text-xs font-medium">{menuOpen ? '×' : 'Menu'}</span>
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
      {menuOpen && (
        <motion.nav
          ref={mobileNavRef}
          id="mobile-navigation"
          initial={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
          transition={{ duration: reduceMotion ? 0 : 0.18 }}
          className="absolute inset-x-0 top-full max-h-[calc(100svh-5rem)] overflow-y-auto border-t border-beige bg-cream px-[var(--spacing-page-x)] py-5 shadow-soft xl:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid gap-1">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `border-b border-beige py-3 text-sm font-medium ${isActive ? 'text-brown underline decoration-sand underline-offset-4' : 'text-brown/75'}`}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-2 border-t border-beige pt-2">
              <NavLink
                to="/personal-orders"
                className={({ isActive }) => `block py-3 text-sm font-semibold ${isActive ? 'text-brown underline decoration-sand underline-offset-4' : 'text-brown/75'}`}
                onClick={() => setMenuOpen(false)}
              >
                Personal Orders
              </NavLink>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-3 border-t border-beige pt-4">
              <NavLink
                to="/search"
                className={({ isActive }) => `py-2 text-sm font-medium ${isActive ? 'text-brown underline decoration-sand underline-offset-4' : 'text-brown/75'}`}
                onClick={() => setMenuOpen(false)}
              >
                Search
              </NavLink>
              <NavLink
                to={accountPath}
                className="py-2 text-sm font-medium text-brown/75"
                onClick={() => setMenuOpen(false)}
              >
                {accountLabel}
              </NavLink>
            </div>
          </div>
        </motion.nav>
      )}
      </AnimatePresence>
    </header>
  )
}

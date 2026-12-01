import { useState } from 'react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: "Women's Shoes", to: '/shop/womens-shoes' },
  { label: "Men's Shoes", to: '/shop/mens-shoes' },
  { label: 'Sporty & Unisex', to: '/shop/sporty-unisex' },
  { label: 'Handbags', to: '/shop/handbags' },
  { label: 'Combos', to: '/combos' },
  { label: 'New Arrivals', to: '/new-arrivals' },
]

export function StorefrontHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-beige/80 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-[90rem] items-center justify-between px-[var(--spacing-page-x)]">
        <NavLink
          to="/"
          className="font-display text-xl font-semibold tracking-[0.12em] text-brown md:text-2xl"
          aria-label="Slayed By Sharline home"
          onClick={() => setMenuOpen(false)}
        >
          SLAYED BY SHARLINE
        </NavLink>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `text-sm transition-colors hover:text-mocha ${
                  isActive ? 'border-b border-brown pb-1 text-brown' : 'text-brown/75'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <NavLink
            to="/search"
            className="hidden text-sm text-brown/75 transition-colors hover:text-brown sm:block"
          >
            Search
          </NavLink>
          <NavLink
            to="/account"
            className="hidden text-sm text-brown/75 transition-colors hover:text-brown sm:block"
          >
            Account
          </NavLink>
          <NavLink
            to="/cart"
            className="rounded-soft border border-brown px-3 py-2 text-sm font-semibold text-brown transition-colors hover:bg-brown hover:text-white"
          >
            Bag
          </NavLink>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-soft border border-brown lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{menuOpen ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-beige bg-cream px-[var(--spacing-page-x)] py-5 lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid gap-1">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="border-b border-beige py-3 text-sm font-medium text-brown"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  )
}

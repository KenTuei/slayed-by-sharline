import { Link } from 'react-router-dom'

export function StorefrontFooter() {
  return (
    <footer className="border-t border-beige bg-beige/35">
      <div className="mx-auto grid max-w-[90rem] gap-10 px-[var(--spacing-page-x)] py-12 md:grid-cols-3">
        <div>
          <p className="font-display text-lg font-semibold tracking-[0.12em] text-brown">
            SLAYED BY SHARLINE
          </p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-mocha">
            Modern footwear and handbags for Nairobi.
          </p>
        </div>
        <nav aria-label="Shop links" className="grid gap-2 text-sm">
          <Link to="/shop/womens-shoes">Women&apos;s Shoes</Link>
          <Link to="/shop/mens-shoes">Men&apos;s Shoes</Link>
          <Link to="/shop/sporty-unisex">Sporty &amp; Unisex</Link>
          <Link to="/shop/handbags">Handbags</Link>
        </nav>
        <nav aria-label="Customer links" className="grid gap-2 text-sm">
          <Link to="/delivery">Delivery</Link>
          <Link to="/returns">Returns &amp; Exchanges</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/policies">Policies</Link>
        </nav>
      </div>
    </footer>
  )
}

import { Link } from 'react-router-dom'

export function StorefrontFooter() {
  return (
    <footer className="border-t border-[#806B5B]/70 bg-[#38271F] text-[#D4C5B5]">
      <div className="mx-auto grid max-w-[90rem] gap-9 px-[var(--spacing-page-x)] py-12 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-10 sm:py-14 lg:grid-cols-[1.35fr_1fr_1fr] lg:gap-16 lg:py-16">
        <div className="max-w-sm border-b border-[#806B5B]/60 pb-8 sm:border-0 sm:pb-0">
          <Link
            to="/"
            className="inline-flex min-h-10 items-center font-display text-xl font-semibold tracking-[0.08em] text-[#F5EFE5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none sm:text-2xl"
          >
            Slayed By Sharline
          </Link>
          <p className="mt-2 text-[0.65rem] font-medium uppercase tracking-[0.24em] text-[#C6A77B]">
            STYLE · QUALITY · CONFIDENCE
          </p>
          <p className="mt-4 max-w-xs text-sm leading-6 text-[#D4C5B5]">
            Fashion that fits your lifestyle. A Nairobi online boutique for shoes and handbags.
          </p>
          <Link
            to="/shop"
            className="mt-5 inline-flex min-h-11 items-center gap-2 border-b border-[#C6A77B]/70 pb-1 text-sm font-semibold text-[#F5EFE5] transition-colors hover:border-[#C6A77B] hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none"
          >
            Shop the collection <span aria-hidden="true">→</span>
          </Link>
        </div>
        <nav
          aria-label="Explore collections"
          className="grid content-start gap-3 border-b border-[#806B5B]/60 pb-8 text-sm sm:border-b-0 sm:border-l sm:pb-0 sm:pl-7 lg:pl-9"
        >
          <h2 className="mb-1 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-[#F5EFE5]">
            Explore
          </h2>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/shop/womens-shoes">Women&apos;s Shoes</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/shop/mens-shoes">Men&apos;s Shoes</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/shop/sporty-footwear">Sporty Footwear</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/shop/handbags">Handbags</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/combos">Combos</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/new-arrivals">New Arrivals</Link>
        </nav>
        <nav
          aria-label="Customer care"
          className="grid content-start gap-3 text-sm sm:col-span-2 sm:grid-cols-2 lg:col-span-1 lg:grid-cols-1 lg:border-l lg:pl-9"
        >
          <h2 className="mb-1 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-[#F5EFE5] sm:col-span-2 lg:col-span-1">
            Customer Care
          </h2>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/contact">Contact Us</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/policies#delivery">Delivery Information</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/personal-orders">Personal Orders</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/policies#returns">Returns &amp; Exchanges</Link>
          <Link className="text-[#D4C5B5] transition-colors hover:text-[#C6A77B] focus-visible:outline-[#C6A77B] motion-reduce:transition-none" to="/policies">Policies</Link>
        </nav>
      </div>
      <div className="border-t border-[#806B5B]/70">
        <div className="mx-auto flex max-w-[90rem] flex-col gap-2 px-[var(--spacing-page-x)] py-5 text-xs text-[#D4C5B5] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Slayed By Sharline</p>
          <p>Nairobi, Kenya</p>
        </div>
      </div>
    </footer>
  )
}

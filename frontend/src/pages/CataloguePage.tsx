import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { ProductSummaryPrice } from '../components/storefront/ProductSummaryPrice'
import { GlareCard } from '../components/ui/GlareCard'
import { WishlistButton } from '../components/customer/WishlistButton'
import {
  CatalogueApiError,
  getCategories,
  getProducts,
} from '../services/catalogue'
import type {
  CategoryResponse,
  ProductFilters,
  ProductSummaryResponse,
  PageResponse,
} from '../services/catalogue'
import { usePromotionRevalidation } from '../hooks/usePromotionRevalidation'

type CatalogueState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found' }
  | {
      status: 'success'
      categories: CategoryResponse[]
      category: CategoryResponse | null
      products: PageResponse<ProductSummaryResponse>
    }

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(amount)
}

type RemovableFilterKey = 'search' | 'variantSize' | 'color' | 'availability' | 'minPrice' | 'maxPrice'

const availabilityLabels: Record<string, string> = {
  'ready-stock': 'Ready stock',
  preorder: 'Pre-order available',
  unavailable: 'Currently unavailable',
}

function ProductCard({ product }: { product: ProductSummaryResponse }) {
  const availability = [
    product.readyStockAvailable ? 'Ready stock' : null,
    product.preorderAvailable ? 'Pre-order available' : null,
  ].filter((label): label is string => label !== null)

  return (
    <article className="min-w-0">
      <GlareCard className="min-w-0">
        <div className="relative">
          <Link
            to={`/products/${product.slug}`}
            className="group block focus-visible:outline-offset-4"
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-beige">
              {product.primaryImage ? (
                <>
                  <img
                    src={product.primaryImage.location}
                    alt={product.primaryImage.altText}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  {product.primaryImage.altText.startsWith('Representative stock photo:') && (
                    <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-brown">
                      Illustrative photo
                    </span>
                  )}
                </>
              ) : (
                <div className="grid h-full place-items-center px-4 text-center text-sm text-mocha">
                  Product image coming soon
                </div>
              )}
            </div>
            <div className="pt-4">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-mocha">
                {product.category.name}
              </p>
              <h2 className="mt-1 font-display text-xl leading-snug text-brown">
                {product.name}
              </h2>
              <ProductSummaryPrice product={product} formatPrice={formatKes} />
            </div>
          </Link>

          <div className="absolute right-3 top-3 z-10">
            <WishlistButton
              productId={product.id}
              productName={product.name}
            />
          </div>
        </div>
      </GlareCard>
      <p className="mt-2 text-xs leading-5 text-mocha">
        {availability.length > 0
          ? availability.join(' · ')
          : 'Currently unavailable'}
      </p>
    </article>
  )
}

function CatalogueListing({
  categorySlug,
  mode,
  filters,
  onRetry,
  onPageChange,
  pageQuery,
  onFiltersSubmit,
  onFilterRemove,
}: {
  categorySlug: string | undefined
  mode: 'shop' | 'search' | 'new-arrivals'
  filters: ProductFilters
  onRetry: () => void
  onPageChange: (page: number) => void
  pageQuery: string
  onFiltersSubmit: (event: FormEvent<HTMLFormElement>) => void
  onFilterRemove: (key: RemovableFilterKey) => void
}) {
  const [state, setState] = useState<CatalogueState>({ status: 'loading' })
  const [promotionRefreshCount, setPromotionRefreshCount] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    window.matchMedia('(max-width: 767px)').matches,
  )
  const filterPanelRef = useRef<HTMLDivElement>(null)
  const filterTriggerRef = useRef<HTMLButtonElement>(null)
  usePromotionRevalidation(
    state.status === 'success'
      ? state.products.content.map((product) => product.promotionRevalidateAfterMs)
      : [],
    () => setPromotionRefreshCount((count) => count + 1),
    state.status === 'success',
  )

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)')
    const updateViewport = () => setIsMobileViewport(mediaQuery.matches)
    mediaQuery.addEventListener('change', updateViewport)
    return () => mediaQuery.removeEventListener('change', updateViewport)
  }, [])

  useEffect(() => {
    if (!filtersOpen || !isMobileViewport) return
    const frame = window.requestAnimationFrame(() => filterPanelRef.current?.querySelector<HTMLButtonElement>('[data-filter-close]')?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [filtersOpen, isMobileViewport])

  const closeFilters = () => {
    setFiltersOpen(false)
    if (isMobileViewport) window.requestAnimationFrame(() => filterTriggerRef.current?.focus())
  }

  const handleFilterPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeFilters()
      return
    }
    if (event.key !== 'Tab' || !isMobileViewport || !filterPanelRef.current) return

    const focusable = Array.from(filterPanelRef.current.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]',
    ))
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const activeFilters: Array<{ key: RemovableFilterKey; label: string }> = []
  if (filters.search) activeFilters.push({ key: 'search', label: `Search: ${filters.search}` })
  if (filters.size) activeFilters.push({ key: 'variantSize', label: `Size: ${filters.size}` })
  if (filters.color) activeFilters.push({ key: 'color', label: `Colour: ${filters.color}` })
  if (filters.availability) activeFilters.push({ key: 'availability', label: availabilityLabels[filters.availability] ?? filters.availability })
  if (filters.minPrice) activeFilters.push({ key: 'minPrice', label: `From ${formatKes(Number(filters.minPrice))}` })
  if (filters.maxPrice) activeFilters.push({ key: 'maxPrice', label: `Up to ${formatKes(Number(filters.maxPrice))}` })

  useEffect(() => {
    const controller = new AbortController()

    async function loadCatalogue() {
      try {
        const categories = await getCategories(controller.signal)
        const category =
          categories.find((item) => item.slug === categorySlug) ?? null

        if (categorySlug && !category) {
          setState({ status: 'not-found' })
          return
        }

        const products = await getProducts(
          categorySlug,
          mode === 'new-arrivals' ? { ...filters, newArrival: true } : filters,
          controller.signal,
        )
        if (controller.signal.aborted) {
          return
        }

        setState({
          status: 'success',
          categories,
          category,
          products,
        })
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        setState({
          status: 'error',
          message:
            error instanceof CatalogueApiError
              ? error.message
              : 'Something went wrong while loading the catalogue.',
        })
      }
    }

    void loadCatalogue()
    return () => controller.abort()
  }, [categorySlug, filters, pageQuery, mode, promotionRefreshCount])

  const heading =
    mode === 'search'
      ? 'Search the collection'
      : mode === 'new-arrivals'
        ? 'New arrivals'
        : state.status === 'success' && state.category
          ? state.category.name
          : categorySlug
            ? 'Explore the collection'
            : 'Shop shoes & handbags'

  const listPath =
    mode === 'search'
      ? '/search'
      : categorySlug
        ? `/shop/${categorySlug}`
        : '/shop'

  const submitCatalogueFilters = (event: FormEvent<HTMLFormElement>) => {
    onFiltersSubmit(event)
    closeFilters()
  }

  return (
    <section className="py-7 sm:py-9" aria-labelledby="catalogue-heading">
      <PageContainer>
        <header className="mb-5 max-w-3xl sm:mb-6">
          <p className="mb-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.23em] text-mocha">
            The Slayed By Sharline edit
          </p>
          <h1
            id="catalogue-heading"
            className="font-display text-3xl leading-tight tracking-tight text-brown sm:text-4xl"
          >
            {heading}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-brown/80 sm:text-base">
            {state.status === 'success' && state.category
              ? `Explore our ${state.category.name.toLowerCase()} collection, chosen for your everyday style.`
              : 'Considered footwear and handbags, chosen for your everyday style.'}
          </p>
        </header>

        {state.status === 'success' && mode === 'shop' && (
          <nav
            aria-label="Product categories"
            className="mb-4 flex flex-nowrap gap-1 overflow-x-auto border-b border-sand/50 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <Link
              to="/shop"
              aria-current={categorySlug ? undefined : 'page'}
              className={`min-h-9 shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition-colors motion-reduce:transition-none sm:px-4 sm:text-sm ${
                categorySlug
                  ? 'border-transparent text-mocha hover:border-sand hover:text-brown'
                  : 'border-brown text-brown'
              }`}
            >
              All
            </Link>
            {state.categories.map((category) => (
              <Link
                key={category.id}
                to={`/shop/${category.slug}`}
                aria-current={category.slug === categorySlug ? 'page' : undefined}
                className={`min-h-9 shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition-colors motion-reduce:transition-none sm:px-4 sm:text-sm ${
                  category.slug === categorySlug
                    ? 'border-brown text-brown'
                    : 'border-transparent text-mocha hover:border-sand hover:text-brown'
                }`}
              >
                {category.name}
              </Link>
            ))}
          </nav>
        )}

        {mode !== 'new-arrivals' && (
          <form
            key={pageQuery}
            onSubmit={submitCatalogueFilters}
            className="mb-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 gap-2">
                <label className="sr-only" htmlFor="catalogue-search">Search the collection</label>
                <input
                  id="catalogue-search"
                  type="search"
                  name="search"
                  defaultValue={filters.search}
                  placeholder="Search shoes and handbags"
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-sand/60 bg-white px-3.5 text-sm text-brown placeholder:text-mocha/60 focus:border-mocha focus:outline-none focus:ring-2 focus:ring-champagne/40"
                />
                <button type="submit" aria-label="Search products" className="grid min-h-11 w-11 shrink-0 place-items-center rounded-lg bg-brown text-cream transition-colors hover:bg-mocha focus-visible:outline-champagne motion-reduce:transition-none">
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4"><circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.5"/><path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <button
                  ref={filterTriggerRef}
                  type="button"
                  aria-expanded={filtersOpen}
                  aria-controls="catalogue-filter-panel"
                  onClick={() => filtersOpen ? closeFilters() : setFiltersOpen(true)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-sand/70 bg-cream px-3.5 text-sm font-semibold text-brown transition-colors hover:bg-beige/60 focus-visible:outline-mocha motion-reduce:transition-none"
                >
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4"><path d="M3 5h14M5.5 10h9M8 15h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><circle cx="6" cy="5" r="1.5" fill="var(--color-cream)" stroke="currentColor" strokeWidth="1.2"/><circle cx="12" cy="10" r="1.5" fill="var(--color-cream)" stroke="currentColor" strokeWidth="1.2"/><circle cx="9" cy="15" r="1.5" fill="var(--color-cream)" stroke="currentColor" strokeWidth="1.2"/></svg>
                  Filters
                  {activeFilters.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-brown text-[0.65rem] font-semibold text-cream">{activeFilters.length}</span>}
                </button>
                <label className="sr-only" htmlFor="catalogue-sort">Sort products</label>
                <select
                  id="catalogue-sort"
                  name="sort"
                  defaultValue={filters.sort ?? 'newest'}
                  onChange={(event) => event.currentTarget.form?.requestSubmit()}
                  className="min-h-11 min-w-36 rounded-lg border border-sand/60 bg-white px-3 text-sm text-brown focus:border-mocha focus:outline-none focus:ring-2 focus:ring-champagne/40"
                >
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="name-asc">Name: A to Z</option>
                </select>
                {state.status === 'success' && <p className="w-full text-right text-xs text-mocha sm:w-auto sm:pl-1">{state.products.totalElements} product{state.products.totalElements === 1 ? '' : 's'}</p>}
              </div>
            </div>

            {activeFilters.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Active filters">
                {activeFilters.map((filter) => (
                  <span key={filter.key} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-sand/60 bg-white/80 py-1 pl-3 pr-1 text-xs text-mocha">
                    <span className="max-w-[15rem] truncate">{filter.label}</span>
                    <button type="button" aria-label={`Remove ${filter.label} filter`} onClick={() => onFilterRemove(filter.key)} className="grid size-7 shrink-0 place-items-center rounded-full text-brown transition-colors hover:bg-beige/70 focus-visible:outline-mocha motion-reduce:transition-none">×</button>
                  </span>
                ))}
                <Link to={listPath} className="ml-1 min-h-8 content-center text-xs font-semibold text-brown underline decoration-sand underline-offset-4 hover:text-mocha" onClick={closeFilters}>Clear filters</Link>
              </div>
            )}

            {filtersOpen && isMobileViewport && (
              <button type="button" aria-label="Close filters" onClick={closeFilters} className="fixed inset-0 z-40 bg-espresso/30 md:hidden" />
            )}
            <div
              id="catalogue-filter-panel"
              ref={filterPanelRef}
              hidden={!filtersOpen}
              role={isMobileViewport ? 'dialog' : 'region'}
              aria-label="Catalogue filters"
              aria-modal={filtersOpen && isMobileViewport ? true : undefined}
              aria-hidden={!filtersOpen}
              onKeyDown={handleFilterPanelKeyDown}
              className={filtersOpen
                ? 'fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-3xl border border-sand/60 bg-cream p-5 shadow-[0_-12px_40px_rgba(56,39,31,0.16)] md:relative md:inset-auto md:z-auto md:mt-3 md:max-h-none md:overflow-visible md:rounded-xl md:bg-white/80 md:p-5 md:shadow-none'
                : ''}
            >
              <div className="mb-4 flex items-center justify-between border-b border-sand/50 pb-3 md:hidden">
                <h2 className="font-display text-2xl text-brown">Filters</h2>
                <button data-filter-close type="button" onClick={closeFilters} aria-label="Close filter panel" className="grid size-10 place-items-center rounded-full border border-sand/70 text-xl text-brown focus-visible:outline-mocha">×</button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 text-xs font-semibold text-mocha">Size</legend>
                  <input type="text" name="variantSize" defaultValue={filters.size} placeholder="Enter size" className="min-h-10 w-full rounded-md border border-sand/60 bg-cream px-3 text-sm text-brown placeholder:text-mocha/60 focus:border-mocha focus:outline-none focus:ring-2 focus:ring-champagne/40" />
                </fieldset>
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 text-xs font-semibold text-mocha">Colour</legend>
                  <input type="text" name="color" defaultValue={filters.color} placeholder="Enter colour" className="min-h-10 w-full rounded-md border border-sand/60 bg-cream px-3 text-sm text-brown placeholder:text-mocha/60 focus:border-mocha focus:outline-none focus:ring-2 focus:ring-champagne/40" />
                </fieldset>
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 text-xs font-semibold text-mocha">Availability</legend>
                  <select name="availability" defaultValue={filters.availability ?? ''} className="min-h-10 w-full rounded-md border border-sand/60 bg-cream px-3 text-sm text-brown focus:border-mocha focus:outline-none focus:ring-2 focus:ring-champagne/40">
                    <option value="">All availability</option>
                    <option value="ready-stock">Ready stock</option>
                    <option value="preorder">Pre-order available</option>
                    <option value="unavailable">Currently unavailable</option>
                  </select>
                </fieldset>
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 text-xs font-semibold text-mocha">Price range (KES)</legend>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="sr-only" htmlFor="catalogue-min-price">Minimum price (KES)</label>
                    <input id="catalogue-min-price" type="number" name="minPrice" min="0" step="1" defaultValue={filters.minPrice} placeholder="Minimum" className="min-h-10 min-w-0 rounded-md border border-sand/60 bg-cream px-2.5 text-sm text-brown placeholder:text-mocha/60 focus:border-mocha focus:outline-none focus:ring-2 focus:ring-champagne/40" />
                    <label className="sr-only" htmlFor="catalogue-max-price">Maximum price (KES)</label>
                    <input id="catalogue-max-price" type="number" name="maxPrice" min="0" step="1" defaultValue={filters.maxPrice} placeholder="Maximum" className="min-h-10 min-w-0 rounded-md border border-sand/60 bg-cream px-2.5 text-sm text-brown placeholder:text-mocha/60 focus:border-mocha focus:outline-none focus:ring-2 focus:ring-champagne/40" />
                  </div>
                </fieldset>
              </div>
              <input type="hidden" name="page" value="0" />
              <div className="sticky bottom-0 mt-5 flex items-center justify-between gap-4 border-t border-sand/50 bg-cream/95 pt-4 backdrop-blur-sm md:static md:bg-transparent md:pt-4 md:backdrop-blur-none">
                <Link to={listPath} onClick={closeFilters} className="inline-flex min-h-10 items-center text-sm font-semibold text-brown underline decoration-sand underline-offset-4 hover:text-mocha">Clear filters</Link>
                <button type="submit" className="min-h-10 rounded-full bg-brown px-5 text-sm font-semibold text-cream transition-colors hover:bg-mocha focus-visible:outline-champagne motion-reduce:transition-none">Apply filters</button>
              </div>
            </div>
          </form>
        )}

        {state.status === 'loading' && (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading the collection…
          </p>
        )}

        {state.status === 'error' && (
          <div
            role="alert"
            className="mx-auto max-w-xl border border-sand/70 bg-beige/40 px-6 py-10 text-center"
          >
            <h2 className="font-display text-2xl text-brown">
              The collection could not load
            </h2>
            <p className="mt-3 text-sm leading-6 text-mocha">{state.message}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-6 min-h-11 rounded-full bg-brown px-5 py-2 text-sm font-semibold text-cream transition-colors hover:bg-mocha"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'not-found' && (
          <div className="py-16 text-center">
            <h2 className="font-display text-2xl text-brown">
              We couldn&apos;t find that collection
            </h2>
            <Link
              to="/shop"
              className="mt-4 inline-flex text-sm font-semibold text-brown underline decoration-sand underline-offset-4 hover:text-mocha"
            >
              Browse all
            </Link>
          </div>
        )}

        {state.status === 'success' && state.products.content.length === 0 && (
          <div className="border-y border-sand/50 py-16 text-center sm:py-20">
            <h2 className="font-display text-2xl text-brown">
              {filters.search ||
              filters.size ||
              filters.color ||
              filters.minPrice ||
              filters.maxPrice ||
              filters.availability
                ? 'No products match these filters'
                : 'This collection is being prepared'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-mocha">
              {filters.search ||
              filters.size ||
              filters.color ||
              filters.minPrice ||
              filters.maxPrice ||
              filters.availability
                ? 'Try adjusting your search or filters to see more of the collection.'
                : 'Approved products will appear here as soon as they are available. Please check back soon.'}
            </p>
          </div>
        )}

        {state.status === 'success' && state.products.content.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
              {state.products.content.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {state.products.totalPages > 1 && (
              <nav
                aria-label="Product pages"
                className="mt-10 flex items-center justify-center gap-5"
              >
                <button
                  type="button"
                  disabled={state.products.page === 0}
                  onClick={() => onPageChange(state.products.page - 1)}
                  className="min-h-11 px-4 text-sm font-semibold text-brown underline decoration-sand underline-offset-4 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-sm text-mocha">
                  Page {state.products.page + 1} of {state.products.totalPages}
                </span>
                <button
                  type="button"
                  disabled={state.products.page + 1 >= state.products.totalPages}
                  onClick={() => onPageChange(state.products.page + 1)}
                  className="min-h-11 px-4 text-sm font-semibold text-brown underline decoration-sand underline-offset-4 disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </PageContainer>
    </section>
  )
}

export function CataloguePage({
  mode = 'shop',
}: {
  mode?: 'shop' | 'search' | 'new-arrivals'
}) {
  const { categorySlug } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const [retryCount, setRetryCount] = useState(0)
  const pageQuery = searchParams.toString()
  const filters = useMemo<ProductFilters>(() => {
    const params = new URLSearchParams(pageQuery)
    return {
      search: params.get('search') ?? undefined,
      size: params.get('variantSize') ?? undefined,
      color: params.get('color') ?? undefined,
      minPrice: params.get('minPrice') ?? undefined,
      maxPrice: params.get('maxPrice') ?? undefined,
      availability: params.get('availability') ?? undefined,
      sort:
        mode === 'new-arrivals'
          ? 'newest'
          : params.get('sort') ?? undefined,
      page: params.get('page') ?? '0',
    }
  }, [mode, pageQuery])
  const onFiltersSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const nextSearchParams = new URLSearchParams()
    formData.forEach((value, key) => {
      if (typeof value === 'string' && value.trim()) {
        nextSearchParams.set(key, value.trim())
      }
    })
    nextSearchParams.set('page', '0')
    setSearchParams(nextSearchParams)
  }

  return (
    <CatalogueListing
      key={`${categorySlug ?? mode}-${retryCount}-${pageQuery}`}
      categorySlug={categorySlug}
      mode={mode}
      filters={filters}
      onRetry={() => setRetryCount((count) => count + 1)}
      pageQuery={pageQuery}
      onFiltersSubmit={onFiltersSubmit}
      onFilterRemove={(key) => {
        const nextSearchParams = new URLSearchParams(searchParams)
        nextSearchParams.delete(key)
        nextSearchParams.set('page', '0')
        setSearchParams(nextSearchParams)
      }}
      onPageChange={(page) => {
        const nextSearchParams = new URLSearchParams(searchParams)
        nextSearchParams.set('page', String(page))
        setSearchParams(nextSearchParams)
      }}
    />
  )
}

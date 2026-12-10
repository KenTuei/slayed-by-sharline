import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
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
}: {
  categorySlug: string | undefined
  mode: 'shop' | 'search' | 'new-arrivals'
  filters: ProductFilters
  onRetry: () => void
  onPageChange: (page: number) => void
  pageQuery: string
  onFiltersSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  const [state, setState] = useState<CatalogueState>({ status: 'loading' })
  const [promotionRefreshCount, setPromotionRefreshCount] = useState(0)
  usePromotionRevalidation(
    state.status === 'success'
      ? state.products.content.map((product) => product.promotionRevalidateAfterMs)
      : [],
    () => setPromotionRefreshCount((count) => count + 1),
    state.status === 'success',
  )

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

  return (
    <section className="py-12 sm:py-16" aria-labelledby="catalogue-heading">
      <PageContainer>
        <header className="mb-8 max-w-2xl sm:mb-10">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
            The Slayed By Sharline edit
          </p>
          <h1
            id="catalogue-heading"
            className="font-display text-4xl leading-tight tracking-tight text-brown sm:text-5xl"
          >
            {heading}
          </h1>
          <p className="mt-4 text-base leading-7 text-brown/80">
            {state.status === 'success' && state.category
              ? `Explore our ${state.category.name.toLowerCase()} collection, chosen for your everyday style.`
              : 'Considered footwear and handbags, chosen for your everyday style.'}
          </p>
        </header>

        {state.status === 'success' && mode === 'shop' && (
          <nav
            aria-label="Product categories"
            className="mb-8 flex flex-wrap gap-2 border-b border-sand/50 pb-6"
          >
            <Link
              to="/shop"
              aria-current={categorySlug ? undefined : 'page'}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                categorySlug
                  ? 'border-sand/70 text-mocha hover:border-brown hover:text-brown'
                  : 'border-brown bg-brown text-cream'
              }`}
            >
              All
            </Link>
            {state.categories.map((category) => (
              <Link
                key={category.id}
                to={`/shop/${category.slug}`}
                aria-current={category.slug === categorySlug ? 'page' : undefined}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                  category.slug === categorySlug
                    ? 'border-brown bg-brown text-cream'
                    : 'border-sand/70 text-mocha hover:border-brown hover:text-brown'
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
            onSubmit={onFiltersSubmit}
            className="mb-9 grid gap-3 border-b border-sand/50 pb-8 sm:grid-cols-2 lg:grid-cols-4"
          >
            <label className="text-xs font-medium text-mocha">
              Search
              <input
                type="search"
                name="search"
                defaultValue={filters.search}
                placeholder="Search shoes and handbags"
                className="mt-1.5 min-h-11 w-full border border-sand/70 bg-cream px-3 text-sm text-brown placeholder:text-mocha/60"
              />
            </label>
            <label className="text-xs font-medium text-mocha">
              Size
              <input
                type="text"
                name="variantSize"
                defaultValue={filters.size}
                placeholder="Enter size"
                className="mt-1.5 min-h-11 w-full border border-sand/70 bg-cream px-3 text-sm text-brown placeholder:text-mocha/60"
              />
            </label>
            <label className="text-xs font-medium text-mocha">
              Colour
              <input
                type="text"
                name="color"
                defaultValue={filters.color}
                placeholder="Enter colour"
                className="mt-1.5 min-h-11 w-full border border-sand/70 bg-cream px-3 text-sm text-brown placeholder:text-mocha/60"
              />
            </label>
            <label className="text-xs font-medium text-mocha">
              Availability
              <select
                name="availability"
                defaultValue={filters.availability ?? ''}
                className="mt-1.5 min-h-11 w-full border border-sand/70 bg-cream px-3 text-sm text-brown"
              >
                <option value="">All availability</option>
                <option value="ready-stock">Ready stock</option>
                <option value="preorder">Pre-order available</option>
                <option value="unavailable">Currently unavailable</option>
              </select>
            </label>
            <label className="text-xs font-medium text-mocha">
              Minimum price (KES)
              <input
                type="number"
                name="minPrice"
                min="0"
                step="1"
                defaultValue={filters.minPrice}
                className="mt-1.5 min-h-11 w-full border border-sand/70 bg-cream px-3 text-sm text-brown"
              />
            </label>
            <label className="text-xs font-medium text-mocha">
              Maximum price (KES)
              <input
                type="number"
                name="maxPrice"
                min="0"
                step="1"
                defaultValue={filters.maxPrice}
                className="mt-1.5 min-h-11 w-full border border-sand/70 bg-cream px-3 text-sm text-brown"
              />
            </label>
            <label className="text-xs font-medium text-mocha">
              Sort by
              <select
                name="sort"
                defaultValue={filters.sort ?? 'newest'}
                className="mt-1.5 min-h-11 w-full border border-sand/70 bg-cream px-3 text-sm text-brown"
              >
                <option value="newest">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </label>
            <div className="flex items-end gap-3">
              <input type="hidden" name="page" value="0" />
              <button
                type="submit"
                className="min-h-11 rounded-full bg-brown px-5 text-sm font-semibold text-cream transition-colors hover:bg-mocha"
              >
                Apply filters
              </button>
              <Link
                to={listPath}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-brown underline decoration-sand underline-offset-4 hover:text-mocha"
              >
                Clear
              </Link>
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
            <p className="mb-5 text-sm text-mocha">
              {state.products.totalElements} product
              {state.products.totalElements === 1 ? '' : 's'}
            </p>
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
      onPageChange={(page) => {
        const nextSearchParams = new URLSearchParams(searchParams)
        nextSearchParams.set('page', String(page))
        setSearchParams(nextSearchParams)
      }}
    />
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import {
  CatalogueApiError,
  getCategories,
  getProducts,
} from '../services/catalogue'
import type {
  CategoryResponse,
  ProductSummaryResponse,
} from '../services/catalogue'

type CatalogueState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found' }
  | {
      status: 'success'
      categories: CategoryResponse[]
      category: CategoryResponse | null
      products: ProductSummaryResponse[]
    }

function ProductCard({ product }: { product: ProductSummaryResponse }) {
  const availability = [
    product.readyStockAvailable ? 'Ready stock' : null,
    product.preorderAvailable ? 'Pre-order available' : null,
  ].filter((label): label is string => label !== null)

  return (
    <article className="min-w-0">
      <div className="relative aspect-[4/5] overflow-hidden bg-beige">
        {product.primaryImage ? (
          <img
            src={product.primaryImage.location}
            alt={product.primaryImage.altText}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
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
        <p className="mt-2 text-sm font-semibold text-brown">
          From{' '}
          {new Intl.NumberFormat('en-KE', {
            style: 'currency',
            currency: 'KES',
            maximumFractionDigits: 2,
          }).format(product.priceFromKes)}
        </p>
        <p className="mt-2 text-xs leading-5 text-mocha">
          {availability.length > 0
            ? availability.join(' · ')
            : 'Currently unavailable'}
        </p>
      </div>
    </article>
  )
}

function CatalogueListing({
  categorySlug,
  onRetry,
}: {
  categorySlug: string | undefined
  onRetry: () => void
}) {
  const [state, setState] = useState<CatalogueState>({ status: 'loading' })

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

        const products = await getProducts(categorySlug, controller.signal)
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
  }, [categorySlug])

  const heading =
    state.status === 'success' && state.category
      ? state.category.name
      : categorySlug
        ? 'Explore the collection'
        : 'Shop shoes & handbags'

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

        {state.status === 'success' && (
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

        {state.status === 'success' && state.products.length === 0 && (
          <div className="border-y border-sand/50 py-16 text-center sm:py-20">
            <h2 className="font-display text-2xl text-brown">
              This collection is being prepared
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-mocha">
              Approved products will appear here as soon as they are available.
              Please check back soon.
            </p>
          </div>
        )}

        {state.status === 'success' && state.products.length > 0 && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {state.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </PageContainer>
    </section>
  )
}

export function CataloguePage() {
  const { categorySlug } = useParams()
  const [retryCount, setRetryCount] = useState(0)

  return (
    <CatalogueListing
      key={`${categorySlug ?? 'all'}-${retryCount}`}
      categorySlug={categorySlug}
      onRetry={() => setRetryCount((count) => count + 1)}
    />
  )
}

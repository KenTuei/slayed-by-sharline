import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { ProductSummaryPrice } from '../components/storefront/ProductSummaryPrice'
import { usePromotionRevalidation } from '../hooks/usePromotionRevalidation'
import { WishlistButton } from '../components/customer/WishlistButton'
import {
  CatalogueApiError,
  getCuratedCombinations,
} from '../services/catalogue'
import type { CuratedCombinationResponse } from '../services/catalogue'

type CombinationsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; combinations: CuratedCombinationResponse[] }

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 2 }).format(amount)
}

function ProductTile({
  product,
}: {
  product: CuratedCombinationResponse['shoe']
}) {
  return (
    <div className="group relative min-w-0">
      <Link
        to={`/products/${product.slug}`}
        className="block focus-visible:outline-offset-4"
      >
        <div className="aspect-[4/5] overflow-hidden bg-beige">
          {product.primaryImage ? (
            <img
              src={product.primaryImage.location}
              alt={product.primaryImage.altText}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="grid h-full place-items-center px-3 text-center text-sm text-mocha">
              Product image coming soon
            </div>
          )}
        </div>
        <p className="mt-3 text-xs font-medium uppercase tracking-[0.14em] text-mocha">
          {product.category.name}
        </p>
        <h3 className="mt-1 font-display text-lg text-brown">{product.name}</h3>
        <ProductSummaryPrice product={product} formatPrice={formatKes} />
      </Link>

      <div className="absolute right-3 top-3 z-10">
        <WishlistButton
          productId={product.id}
          productName={product.name}
        />
      </div>
    </div>
  )
}

export function CuratedCombinationsPage() {
  const [state, setState] = useState<CombinationsState>({ status: 'loading' })
  const [retryCount, setRetryCount] = useState(0)
  usePromotionRevalidation(
    state.status === 'success'
      ? state.combinations.flatMap(({ shoe, handbag }) => [shoe.promotionRevalidateAfterMs, handbag.promotionRevalidateAfterMs])
      : [],
    () => setRetryCount((count) => count + 1),
    state.status === 'success',
  )

  useEffect(() => {
    const controller = new AbortController()

    async function loadCombinations() {
      try {
        const combinations = await getCuratedCombinations(controller.signal)
        if (!controller.signal.aborted) {
          setState({ status: 'success', combinations })
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        setState({
          status: 'error',
          message:
            error instanceof CatalogueApiError
              ? error.message
              : 'Something went wrong while loading the pairings.',
        })
      }
    }

    void loadCombinations()
    return () => controller.abort()
  }, [retryCount])

  return (
    <section className="py-12 sm:py-16" aria-labelledby="combos-heading">
      <PageContainer>
        <header className="mx-auto mb-10 max-w-2xl text-center sm:mb-14">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
            The signature edit
          </p>
          <h1
            id="combos-heading"
            className="font-display text-4xl leading-tight text-brown sm:text-5xl"
          >
            The art of a perfect pairing.
          </h1>
          <p className="mt-4 text-base leading-7 text-brown/80">
            Shoes and handbags, brought together with intention.
          </p>
        </header>

        {state.status === 'loading' && (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading curated combinations…
          </p>
        )}

        {state.status === 'error' && (
          <div role="alert" className="mx-auto max-w-xl py-14 text-center">
            <h2 className="font-display text-2xl text-brown">
              Curated combinations could not load
            </h2>
            <p className="mt-3 text-sm leading-6 text-mocha">{state.message}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-5 text-sm font-semibold text-brown underline decoration-sand underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'success' && state.combinations.length === 0 && (
          <div className="border-y border-sand/50 py-16 text-center sm:py-20">
            <h2 className="font-display text-2xl text-brown">
              Pairings are being prepared
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-mocha">
              Curated shoe-and-handbag combinations will appear here when the
              approved collection is ready.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex text-sm font-semibold text-brown underline decoration-sand underline-offset-4"
            >
              Browse the collection
            </Link>
          </div>
        )}

        {state.status === 'success' && state.combinations.length > 0 && (
          <div className="grid gap-8 md:grid-cols-2">
            {state.combinations.map((combination) => (
              <article
                key={combination.id}
                className="border border-sand/50 bg-cream p-4 sm:p-6"
              >
                <div className="grid grid-cols-2 gap-3 sm:gap-5">
                  <ProductTile product={combination.shoe} />
                  <ProductTile product={combination.handbag} />
                </div>
                <div className="mt-5 border-t border-sand/50 pt-4">
                  <h2 className="font-display text-2xl text-brown">
                    {combination.title}
                  </h2>
                  {combination.description && (
                    <p className="mt-2 text-sm leading-6 text-mocha">
                      {combination.description}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </PageContainer>
    </section>
  )
}

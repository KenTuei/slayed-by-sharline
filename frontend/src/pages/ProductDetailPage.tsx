import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import {
  CatalogueApiError,
  CatalogueNotFoundError,
  getProduct,
} from '../services/catalogue'
import type {
  ProductDetailResponse,
  ProductVariantResponse,
} from '../services/catalogue'

type ProductState =
  | { status: 'loading' }
  | { status: 'error'; message: string; notFound: boolean }
  | { status: 'success'; product: ProductDetailResponse }

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(amount)
}

function VariantChoice({
  variant,
  selected,
  onSelect,
}: {
  variant: ProductVariantResponse
  selected: boolean
  onSelect: () => void
}) {
  const attributes = [variant.sizeLabel, variant.colorName].filter(Boolean)
  const availability = variant.readyStockAvailable
    ? 'Ready stock'
    : variant.preorderAvailable
      ? 'Pre-order available'
      : 'Currently unavailable'

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`min-h-16 border px-4 py-3 text-left transition-colors ${
        selected
          ? 'border-brown bg-beige/70'
          : 'border-sand/60 bg-cream hover:border-brown'
      }`}
    >
      <span className="block text-sm font-medium text-brown">
        {attributes.length > 0 ? attributes.join(' · ') : 'Standard option'}
      </span>
      <span className="mt-1 block text-xs text-mocha">{availability}</span>
    </button>
  )
}

function ProductDetails({ slug }: { slug: string }) {
  const [state, setState] = useState<ProductState>({ status: 'loading' })
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadProduct() {
      try {
        const product = await getProduct(slug, controller.signal)
        if (!controller.signal.aborted) {
          setState({ status: 'success', product })
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        setState({
          status: 'error',
          notFound: error instanceof CatalogueNotFoundError,
          message:
            error instanceof CatalogueApiError
              ? error.message
              : 'Something went wrong while loading this product.',
        })
      }
    }

    void loadProduct()
    return () => controller.abort()
  }, [slug, retryCount])

  if (state.status === 'loading') {
    return (
      <PageContainer>
        <p role="status" className="py-24 text-center text-sm text-mocha">
          Loading product details…
        </p>
      </PageContainer>
    )
  }

  if (state.status === 'error') {
    return (
      <PageContainer>
        <section role="alert" className="mx-auto max-w-xl py-24 text-center">
          <h1 className="font-display text-3xl text-brown">
            {state.notFound ? 'Product not found' : 'Product details unavailable'}
          </h1>
          <p className="mt-4 text-sm leading-6 text-mocha">{state.message}</p>
          <div className="mt-6 flex justify-center gap-5">
            {!state.notFound && (
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="text-sm font-semibold text-brown underline decoration-sand underline-offset-4"
              >
                Try again
              </button>
            )}
            <Link
              to="/shop"
              className="text-sm font-semibold text-brown underline decoration-sand underline-offset-4"
            >
              Browse the collection
            </Link>
          </div>
        </section>
      </PageContainer>
    )
  }

  const { product } = state
  const selectedVariant =
    product.variants.find((variant) => variant.id === selectedVariantId) ??
    product.variants[0]
  const images = product.images
  const activeImage = images[selectedImageIndex]
  const categoryPath = `/shop/${product.product.category.slug}`

  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        <nav aria-label="Breadcrumb" className="mb-7 text-sm text-mocha">
          <Link to="/shop" className="hover:text-brown">
            Shop
          </Link>
          <span aria-hidden="true" className="px-2">/</span>
          <Link to={categoryPath} className="hover:text-brown">
            {product.product.category.name}
          </Link>
          <span aria-hidden="true" className="px-2">/</span>
          <span aria-current="page" className="text-brown">
            {product.product.name}
          </span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <div className="aspect-[4/5] overflow-hidden bg-beige">
              {activeImage ? (
                <img
                  src={activeImage.location}
                  alt={activeImage.altText}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full place-items-center text-sm text-mocha">
                  Product photography coming soon
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {images.map((image, index) => (
                  <button
                    key={`${image.location}-${image.displayOrder}`}
                    type="button"
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImageIndex === index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`aspect-square overflow-hidden border ${
                      selectedImageIndex === index
                        ? 'border-brown'
                        : 'border-transparent'
                    }`}
                  >
                    <img
                      src={image.location}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:py-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
              {product.product.category.name}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-tight text-brown sm:text-5xl">
              {product.product.name}
            </h1>
            <p className="mt-5 text-lg font-semibold text-brown">
              {selectedVariant
                ? formatKes(selectedVariant.priceKes)
                : `From ${formatKes(product.product.priceFromKes)}`}
            </p>
            <p className="mt-6 whitespace-pre-line text-base leading-7 text-brown/80">
              {product.description}
            </p>

            {product.variants.length > 1 && (
              <fieldset className="mt-8">
                <legend className="mb-3 text-sm font-semibold text-brown">
                  Available options
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {product.variants.map((variant) => (
                    <VariantChoice
                      key={variant.id}
                      variant={variant}
                      selected={
                        (selectedVariant?.id ?? null) === variant.id
                      }
                      onSelect={() => setSelectedVariantId(variant.id)}
                    />
                  ))}
                </div>
              </fieldset>
            )}

            {product.variants.length === 1 && selectedVariant && (
              <p className="mt-6 text-sm text-mocha">
                {selectedVariant.sizeLabel
                  ? `Size ${selectedVariant.sizeLabel}`
                  : null}
                {selectedVariant.sizeLabel && selectedVariant.colorName
                  ? ' · '
                  : null}
                {selectedVariant.colorName}
                {selectedVariant.readyStockAvailable
                  ? ' · Ready stock'
                  : selectedVariant.preorderAvailable
                    ? ' · Pre-order available'
                    : ' · Currently unavailable'}
              </p>
            )}
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export function ProductDetailPage() {
  const { slug = '' } = useParams()
  return <ProductDetails key={slug} slug={slug} />
}

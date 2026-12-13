import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { PromotionPrice } from '../components/storefront/PromotionPrice'
import { AnimatedTabs } from '../components/ui/AnimatedTabs'
import { GlareCard } from '../components/ui/GlareCard'
import { StatefulButton } from '../components/ui/StatefulButton'
import { StickyScrollReveal } from '../components/ui/StickyScrollReveal'
import { useCart } from '../hooks/useCart'
import { usePromotionRevalidation } from '../hooks/usePromotionRevalidation'
import {
  CatalogueApiError,
  CatalogueNotFoundError,
  getProduct,
} from '../services/catalogue'
import { getAdminProductPreview } from '../services/admin'
import { isProductVariantOrderable } from './product-variant-availability'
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
  disabled,
}: {
  variant: ProductVariantResponse
  selected: boolean
  onSelect: () => void
  disabled: boolean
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
      disabled={disabled}
      onClick={onSelect}
      className={`min-h-16 border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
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

function ProductDetails({ slug, adminPreview }: { slug: string; adminPreview: boolean }) {
  const [state, setState] = useState<ProductState>({ status: 'loading' })
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [selectedTab, setSelectedTab] = useState('story')
  const [retryCount, setRetryCount] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [isAdding, setIsAdding] = useState(false)
  const [cartMessage, setCartMessage] = useState('')
  const [cartError, setCartError] = useState('')
  const { addItem, isLoading: cartLoading } = useCart()
  usePromotionRevalidation(
    state.status === 'success' && !adminPreview
      ? [state.product.product.promotionRevalidateAfterMs]
      : [],
    () => setRetryCount((count) => count + 1),
    state.status === 'success' && !adminPreview,
  )

  useEffect(() => {
    const controller = new AbortController()

    async function loadProduct() {
      try {
        const product = adminPreview
          ? await getAdminProductPreview(slug, controller.signal)
          : await getProduct(slug, controller.signal)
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
  }, [slug, retryCount, adminPreview])

  if (state.status === 'loading') {
    return (
      <PageContainer>
        {adminPreview && <p className="mb-5 border border-sand bg-beige/60 px-4 py-3 text-sm text-brown">Administrator storefront preview · Add to bag is disabled.</p>}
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
    product.variants.find(isProductVariantOrderable) ??
    product.variants[0]
  const images = product.images
  const activeImage = images[selectedImageIndex]
  const categoryPath = `/shop/${product.product.category.slug}`
  const isAvailable =
    selectedVariant ? isProductVariantOrderable(selectedVariant) : false

  const handleAddToBag = async () => {
    if (!selectedVariant || !isAvailable) return
    setIsAdding(true)
    setCartMessage('')
    setCartError('')
    try {
      await addItem(selectedVariant.id, quantity)
      setCartMessage('Added to your shopping bag.')
    } catch (error: unknown) {
      setCartError(
        error instanceof Error
          ? error.message
          : 'We could not add this item to your bag.',
      )
    } finally {
      setIsAdding(false)
    }
  }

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
          <StickyScrollReveal sticky>
            <GlareCard className="relative aspect-[4/5] bg-beige">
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
              {activeImage?.altText.startsWith('Representative stock photo:') && (
                <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-brown">
                  Illustrative photo
                </span>
              )}
            </GlareCard>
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
          </StickyScrollReveal>

          <div className="lg:py-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
              {product.product.category.name}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-tight text-brown sm:text-5xl">
              {product.product.name}
            </h1>
            <div className="mt-5 text-lg">
              {selectedVariant ? (
                <PromotionPrice
                  priceKes={selectedVariant.priceKes}
                  originalPriceKes={adminPreview ? selectedVariant.priceKes : selectedVariant.originalPriceKes}
                  onOffer={!adminPreview && selectedVariant.onOffer}
                  formatPrice={formatKes}
                />
              ) : (
                <PromotionPrice
                  prefix="From"
                  priceKes={product.product.priceFromKes}
                  originalPriceKes={adminPreview ? product.product.priceFromKes : product.product.priceFromOriginalKes}
                  onOffer={!adminPreview && product.product.priceFromOnOffer}
                  selectedOptionsOnOffer={!adminPreview && product.product.hasPromotionalVariants && !product.product.priceFromOnOffer}
                  formatPrice={formatKes}
                />
              )}
            </div>
            <div className="mt-7">
              <AnimatedTabs
                activeId={selectedTab}
                onChange={setSelectedTab}
                items={[
                  { id: 'story', label: 'Details', content: <div className="space-y-3 text-sm leading-7 text-brown/80"><p className="font-medium">{product.product.shortDescription}</p><p className="whitespace-pre-line">{product.description || 'Product details are not available yet.'}</p>{[["Material", product.material], ["Colour", product.productColour], ["Design", product.design], ["Fit", product.fit], ["Occasion", product.occasion], ["Care", product.careInstructions]].filter((item): item is [string, string] => Boolean(item[1])).map(([label, value]) => <p key={label}><strong>{label}:</strong> {value}</p>)}</div> },
                  { id: 'availability', label: 'Availability', content: <p className="text-sm leading-7 text-mocha">{selectedVariant?.readyStockAvailable ? 'Ready stock is available.' : selectedVariant?.preorderAvailable ? 'Available by pre-order.' : 'Currently unavailable.'} Availability is checked again when you add an item to your bag.</p> },
                ]}
              />
            </div>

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
                      disabled={!isProductVariantOrderable(variant)}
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

            {selectedVariant && (
              <div className="mt-8 border-t border-sand/50 pt-6">
                <label
                  htmlFor="product-quantity"
                  className="text-sm font-semibold text-brown"
                >
                  Quantity
                </label>
                <input
                  id="product-quantity"
                  type="number"
                  min={1}
                  max={99}
                  value={quantity}
                  onChange={(event) => {
                    const nextQuantity = Number(event.currentTarget.value)
                    if (Number.isInteger(nextQuantity) && nextQuantity >= 1 && nextQuantity <= 99) {
                      setQuantity(nextQuantity)
                    }
                  }}
                  className="ml-4 w-20 border border-sand/70 bg-white px-3 py-2 text-sm text-brown"
                />
                <StatefulButton
                  type="button"
                  onClick={() => void handleAddToBag()}
                  disabled={adminPreview || !isAvailable || cartLoading}
                  loading={isAdding}
                  loadingLabel="Adding to bag…"
                  className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-brown px-6 py-3 text-sm font-semibold text-cream hover:bg-mocha"
                >
                  {selectedVariant.preorderAvailable &&
                        !selectedVariant.readyStockAvailable
                      ? 'Add pre-order to bag'
                      : 'Add to bag'}
                </StatefulButton>
                {cartMessage && (
                  <p role="status" className="mt-3 text-sm text-success">
                    {cartMessage}{' '}
                    <Link to="/cart" className="font-semibold underline">
                      View bag
                    </Link>
                  </p>
                )}
                {cartError && (
                  <p role="alert" className="mt-3 text-sm text-error">
                    {cartError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

export function ProductDetailPage() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const adminPreview = searchParams.get('adminPreview') === '1'
  return <ProductDetails key={`${slug}-${adminPreview}`} slug={slug} adminPreview={adminPreview} />
}

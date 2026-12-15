import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { parseQuantityInput } from './quantity-input'

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function CartPage() {
  const { cart, isLoading, error, itemCount, refreshCart, updateItem, removeItem } =
    useCart()
  const { user } = useAuth()
  const [busyVariant, setBusyVariant] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>({})

  const commitQuantityDraft = (variantId: string, currentQuantity: number) => {
    const draft = quantityDrafts[variantId] ?? String(currentQuantity)
    const quantity = parseQuantityInput(draft)
    setQuantityDrafts((current) => {
      const next = { ...current }
      delete next[variantId]
      return next
    })
    if (quantity !== null && quantity !== currentQuantity) {
      void updateQuantity(variantId, quantity)
    }
  }

  const updateQuantity = async (variantId: string, quantity: number) => {
    setBusyVariant(variantId)
    setActionError('')
    try {
      await updateItem(variantId, quantity)
    } catch (requestError: unknown) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not update this item.',
      )
    } finally {
      setBusyVariant(null)
    }
  }

  const deleteItem = async (variantId: string) => {
    setBusyVariant(variantId)
    setActionError('')
    try {
      await removeItem(variantId)
    } catch (requestError: unknown) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not remove this item.',
      )
    } finally {
      setBusyVariant(null)
    }
  }

  return (
    <section className="py-12 sm:py-16">
      <PageContainer>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
          Your selection
        </p>
        <h1 className="mt-3 font-display text-4xl text-brown sm:text-5xl">
          Shopping bag
        </h1>
        <p className="mt-3 text-sm text-mocha">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </p>

        {(error || actionError) && (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error">
            <span>{actionError || error}</span>
            <button
              type="button"
              onClick={() => void refreshCart()}
              className="font-semibold underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="py-20 text-center text-sm text-mocha">
            Loading your shopping bag…
          </p>
        ) : !cart ? (
          <p className="py-20 text-center text-sm text-mocha">
            Your shopping bag is unavailable right now.
          </p>
        ) : cart.items.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-display text-2xl text-brown">
              Your bag is waiting for something lovely.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brown px-6 text-sm font-semibold text-cream hover:bg-mocha"
            >
              Browse the collection
            </Link>
          </div>
        ) : (
          <div className="mt-9 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <ul className="divide-y divide-sand/40 border-y border-sand/40">
              {cart.items.map((item) => (
                <li
                  key={item.variantId}
                  className="grid gap-4 py-6 sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
                >
                  <Link
                    to={item.productSlug ? `/products/${item.productSlug}` : '/shop'}
                    className="aspect-[4/5] overflow-hidden bg-beige"
                    aria-label={`View ${item.productName}`}
                  >
                    {item.imageLocation ? (
                      <img
                        src={item.imageLocation}
                        alt={item.imageAltText ?? item.productName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="grid h-full place-items-center px-2 text-center text-xs text-mocha">
                        Product image coming soon
                      </span>
                    )}
                  </Link>

                  <div className="min-w-0">
                    <Link
                      to={item.productSlug ? `/products/${item.productSlug}` : '/shop'}
                      className="font-display text-xl text-brown hover:text-mocha"
                    >
                      {item.productName}
                    </Link>
                    <p className="mt-1 text-sm text-mocha">
                      {[item.sizeLabel && `Size ${item.sizeLabel}`, item.colorName]
                        .filter(Boolean)
                        .join(' · ') || 'Standard option'}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-brown">
                      {item.unitPriceKes === null
                        ? 'Price unavailable'
                        : formatKes(item.unitPriceKes)}
                    </p>
                    <p
                      className={`mt-2 text-xs ${
                        item.availability === 'STOCK_CONFLICT' ||
                        item.availability === 'UNAVAILABLE' ||
                        item.availability === 'QUANTITY_LIMIT'
                          ? 'text-error'
                          : 'text-mocha'
                      }`}
                    >
                      {item.message}
                      {item.availability === 'MIXED' &&
                        ` (${item.readyStockQuantity} ready, ${item.preorderQuantity} pre-order)`}
                    </p>

                    <div className="mt-4 flex items-center gap-2">
                      <label htmlFor={`quantity-${item.variantId}`} className="text-xs text-mocha">
                        Quantity
                      </label>
                      <input
                        id={`quantity-${item.variantId}`}
                        type="number"
                        min={1}
                        max={99}
                        value={quantityDrafts[item.variantId] ?? String(item.quantity)}
                        disabled={busyVariant === item.variantId}
                        onChange={(event) => {
                          const value = event.currentTarget.value
                          setQuantityDrafts((current) => ({ ...current, [item.variantId]: value }))
                        }}
                        onBlur={() => commitQuantityDraft(item.variantId, item.quantity)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            event.currentTarget.blur()
                          }
                        }}
                        className="w-16 border border-sand/70 bg-white px-2 py-1.5 text-center text-sm"
                      />
                      <button
                        type="button"
                        disabled={busyVariant === item.variantId}
                        onClick={() => void deleteItem(item.variantId)}
                        className="ml-2 text-xs font-semibold text-brown underline decoration-sand underline-offset-4 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-semibold text-brown sm:text-right">
                    {item.lineTotalKes === null
                      ? '—'
                      : formatKes(item.lineTotalKes)}
                  </p>
                </li>
              ))}
            </ul>

            <aside className="h-fit border border-sand/50 bg-white/60 p-6">
              <h2 className="font-display text-2xl text-brown">Order summary</h2>
              <div className="mt-6 flex justify-between gap-4 text-sm">
                <span className="text-mocha">Items subtotal</span>
                <span className="font-semibold text-brown">
                  {formatKes(cart.itemSubtotalKes)}
                </span>
              </div>
              <p className="mt-4 border-t border-sand/40 pt-4 text-xs leading-5 text-mocha">
                Nairobi delivery fee and final order total will be confirmed after
                your address is reviewed. No delivery charge has been assumed.
              </p>
              <Link
                to="/checkout"
                aria-disabled={!cart.canCheckout}
                onClick={(event) => {
                  if (!cart.canCheckout) event.preventDefault()
                }}
                className={`mt-6 flex min-h-12 items-center justify-center rounded-full px-5 text-sm font-semibold ${
                  cart.canCheckout
                    ? 'bg-brown text-cream hover:bg-mocha'
                    : 'cursor-not-allowed bg-beige text-mocha'
                }`}
              >
                {user ? 'Continue to checkout' : 'Sign in to checkout'}
              </Link>
              {!cart.canCheckout && (
                <p className="mt-3 text-xs leading-5 text-error">
                  Resolve the unavailable or stock-conflict items before checkout.
                </p>
              )}
            </aside>
          </div>
        )}
      </PageContainer>
    </section>
  )
}

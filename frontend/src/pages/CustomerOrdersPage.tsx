import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { AnimatedModal } from '../components/ui/AnimatedModal'
import { OrderTimeline } from '../components/ui/OrderTimeline'
import { StatefulButton } from '../components/ui/StatefulButton'
import {
  cancelCustomerOrder,
  getCustomerOrderUpdates,
  getCustomerOrders,
} from '../services/cart'
import type { CustomerOrder, CustomerOrderUpdate } from '../services/cart'

const orderStatusLabels: Record<CustomerOrder['status'], string> = {
  PENDING_CONFIRMATION: 'Pending confirmation',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being prepared',
  READY_FOR_DISPATCH: 'Ready for dispatch',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

async function fetchOrdersAndUpdates() {
  const currentOrders = await getCustomerOrders()
  const histories = await Promise.all(currentOrders.map(async (order) => [
    order.orderReference,
    await getCustomerOrderUpdates(order.orderReference),
  ] as const))
  return { currentOrders, currentUpdates: Object.fromEntries(histories) }
}

export function CustomerOrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [updates, setUpdates] = useState<Record<string, CustomerOrderUpdate[]>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelPrompt, setCancelPrompt] = useState<string | null>(null)
  const [busyReference, setBusyReference] = useState<string | null>(null)
  const closeCancelPrompt = useCallback(() => setCancelPrompt(null), [])

  const loadOrders = useCallback(async () => {
    try {
      const { currentOrders, currentUpdates } = await fetchOrdersAndUpdates()
      setOrders(currentOrders)
      setUpdates(currentUpdates)
      setError('')
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load your order history.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchOrdersAndUpdates().then(({ currentOrders, currentUpdates }) => {
      if (active) { setOrders(currentOrders); setUpdates(currentUpdates); setError('') }
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'We could not load your order history.')
    }).finally(() => { if (active) setIsLoading(false) })
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void loadOrders() }, 30_000)
    return () => { active = false; window.clearInterval(timer) }
  }, [loadOrders])

  const cancelOrder = async (reference: string) => {
    setBusyReference(reference)
    setError('')
    try {
      const cancelled = await cancelCustomerOrder(reference)
      setOrders((current) =>
        current.map((order) =>
          order.orderReference === reference ? cancelled : order,
        ),
      )
      setCancelPrompt(null)
    } catch (cancelError: unknown) {
      setError(
        cancelError instanceof Error
          ? cancelError.message
          : 'We could not cancel this order.',
      )
    } finally {
      setBusyReference(null)
    }
  }

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
          Your account
        </p>
        <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
          My orders
        </h1>
        <p className="mt-3 text-sm leading-6 text-mocha">
          Orders and their current fulfilment status are shown here.
        </p>

        {error && (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading your orders…
          </p>
        ) : orders.length === 0 ? (
          <div className="mt-8 border border-sand/50 bg-white/60 p-8 text-center">
            <p className="font-display text-2xl text-brown">No orders yet</p>
            <p className="mt-3 text-sm text-mocha">
              Your placed orders will appear here.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brown px-6 text-sm font-semibold text-cream hover:bg-mocha"
            >
              Browse the collection
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {orders.map((order) => (
              <article
                key={order.orderReference}
                className="border border-sand/50 bg-white/60 p-5 sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand/40 pb-4">
                  <div>
                    <h2 className="font-semibold text-brown">
                      Order {order.orderReference}
                    </h2>
                    <p className="mt-1 text-xs text-mocha">
                      Placed {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <span className="border border-sand/70 px-3 py-1 text-xs font-semibold text-brown">
                    {orderStatusLabels[order.status]}
                  </span>
                </div>

                <OrderTimeline status={order.status} />

                <div className="mb-4 rounded-lg bg-[#f7f0e7] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#806b5b]">Tracking updates</p>
                  {updates[order.orderReference]?.length ? <ol className="mt-3 space-y-3">{updates[order.orderReference].map((update, index) => <li key={`${update.changedAt}-${index}`} className="flex gap-3 text-sm"><span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-[#c6a77b]"/><span><strong className="font-semibold text-[#49372b]">{orderStatusLabels[update.toStatus]}</strong><span className="mt-0.5 block text-xs text-[#806b5b]">{formatDate(update.changedAt)}</span></span></li>)}</ol> : <p className="mt-2 text-xs leading-5 text-[#806b5b]">Your latest status is {orderStatusLabels[order.status]}. Updates will appear here as your order progresses.</p>}
                  <p className="mt-3 text-[0.65rem] text-[#806b5b]">Updates refresh automatically while this page is open.</p>
                </div>

                <ul className="divide-y divide-sand/30">
                  {order.items.map((item, index) => (
                    <li
                      key={`${item.sku}-${item.fulfillmentType}-${index}`}
                      className="flex flex-wrap justify-between gap-3 py-3 text-sm"
                    >
                      <span>
                        {item.productName}
                        {item.sizeLabel ? ` · Size ${item.sizeLabel}` : ''}
                        {item.colorName ? ` · ${item.colorName}` : ''}
                        {' · '}
                        {item.quantity}
                        {item.fulfillmentType === 'PREORDER' && (
                          <span className="ml-2 text-xs text-mocha">Pre-order</span>
                        )}
                      </span>
                      <span className="text-right font-medium text-brown">
                        {formatKes(item.lineTotalKes)}
                        <span className="mt-1 block text-xs font-normal text-mocha">{formatKes(item.unitPriceKes)} × {item.quantity}</span>
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-sand/40 pt-4">
                  <div className="text-sm">
                    <div className="flex flex-wrap gap-x-5 gap-y-1">
                      <span><span className="text-mocha">Items subtotal </span><span className="font-semibold text-brown">{formatKes(order.itemSubtotalKes)}</span></span>
                      {order.deliveryFeeKes !== null && <span><span className="text-mocha">Delivery </span><span className="font-semibold text-brown">{formatKes(order.deliveryFeeKes)}</span></span>}
                      {order.orderTotalKes !== null && <span><span className="text-mocha">Order total </span><span className="font-semibold text-brown">{formatKes(order.orderTotalKes)}</span></span>}
                    </div>
                    {order.orderTotalKes === null && <p className="mt-1 text-xs text-mocha">Delivery fee and final total are confirmed by the team before order confirmation.</p>}
                  </div>
                  {order.status === 'PENDING_CONFIRMATION' && (
                    <button
                      type="button"
                      onClick={() => setCancelPrompt(order.orderReference)}
                      className="text-sm font-semibold text-error underline decoration-error/40 underline-offset-4"
                    >
                      Cancel order
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        <AnimatedModal
          open={cancelPrompt !== null}
          title="Cancel this order?"
          onClose={closeCancelPrompt}
        >
          <p className="text-sm leading-6 text-mocha">You can cancel while the order is awaiting confirmation.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setCancelPrompt(null)} className="min-h-11 rounded-full border border-sand px-5 text-sm font-semibold text-brown">Keep order</button>
            <StatefulButton
              type="button"
              loading={busyReference === cancelPrompt}
              loadingLabel="Cancelling…"
              disabled={!cancelPrompt}
              onClick={() => cancelPrompt && void cancelOrder(cancelPrompt)}
              className="min-h-11 rounded-full bg-error px-5 text-sm font-semibold text-white"
            >
              Confirm cancellation
            </StatefulButton>
          </div>
        </AnimatedModal>
      </PageContainer>
    </section>
  )
}

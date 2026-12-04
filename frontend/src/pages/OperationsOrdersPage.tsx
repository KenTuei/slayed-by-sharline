import { useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import type { CustomerOrder, OrderStatus } from '../services/cart'
import {
  getOperationsOrders,
  updateOperationsOrderStatus,
} from '../services/operations'
import type { OperationsOrderStatus } from '../services/operations'

const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING_CONFIRMATION: 'Pending confirmation',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being prepared',
  READY_FOR_DISPATCH: 'Ready for dispatch',
  CANCELLED: 'Cancelled',
}

const nextOrderActions: Partial<
  Record<OrderStatus, { status: OperationsOrderStatus; label: string }>
> = {
  PENDING_CONFIRMATION: { status: 'CONFIRMED', label: 'Confirm order' },
  CONFIRMED: { status: 'PROCESSING', label: 'Start preparation' },
  PROCESSING: { status: 'READY_FOR_DISPATCH', label: 'Mark ready for dispatch' },
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'We could not load order management.'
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

export function OperationsOrdersPage({
  mode,
}: {
  mode: 'admin' | 'operations'
}) {
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyReference, setBusyReference] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getOperationsOrders()
      .then((currentOrders) => {
        if (active) setOrders(currentOrders)
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const loadOrders = async () => {
    setIsLoading(true)
    setError('')
    try {
      setOrders(await getOperationsOrders())
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError))
    } finally {
      setIsLoading(false)
    }
  }

  const updateStatus = async (
    order: CustomerOrder,
    status: OperationsOrderStatus,
  ) => {
    setBusyReference(order.orderReference)
    setError('')
    try {
      const updated = await updateOperationsOrderStatus(
        order.orderReference,
        status,
      )
      setOrders((current) =>
        current.map((item) =>
          item.orderReference === updated.orderReference ? updated : item,
        ),
      )
    } catch (updateError: unknown) {
      setError(getErrorMessage(updateError))
    } finally {
      setBusyReference(null)
    }
  }

  const title =
    mode === 'admin' ? 'Order management' : 'Incoming orders'
  const description =
    mode === 'admin'
      ? 'Review customer orders and follow their fulfilment progress.'
      : 'Review and prepare customer orders for dispatch.'

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <div className="border-b border-sand/50 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
            {mode === 'admin' ? 'Customer orders' : 'Daily fulfilment'}
          </p>
          <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
            {description}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error"
          >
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
            Loading customer orders…
          </p>
        ) : orders.length === 0 ? (
          <div className="mt-8 border border-sand/50 bg-white/60 p-8 text-center">
            <h2 className="font-display text-2xl text-brown">
              No customer orders yet
            </h2>
            <p className="mt-3 text-sm text-mocha">
              New orders will appear here when customers check out.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {orders.map((order) => {
              const action = nextOrderActions[order.status]
              const itemCount = order.items.reduce(
                (total, item) => total + item.quantity,
                0,
              )
              return (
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

                  <div className="grid gap-6 py-5 md:grid-cols-2">
                    <section aria-label={`Customer for order ${order.orderReference}`}>
                      <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                        Customer
                      </h3>
                      <p className="mt-2 text-sm font-semibold text-brown">
                        {order.customerName}
                      </p>
                      <p className="mt-1 break-all text-sm text-mocha">
                        {order.customerEmail}
                      </p>
                      <p className="mt-1 text-sm text-mocha">
                        {order.customerPhone}
                      </p>
                    </section>
                    <section aria-label={`Delivery address for order ${order.orderReference}`}>
                      <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                        Nairobi delivery address
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-brown">
                        {order.streetAddress}, {order.areaEstate},{' '}
                        {order.buildingOrLandmark}
                      </p>
                    </section>
                  </div>

                  <div className="border-y border-sand/40 py-2">
                    {order.items.map((item, index) => (
                      <div
                        key={`${item.sku}-${item.fulfillmentType}-${index}`}
                        className="flex flex-wrap justify-between gap-3 py-3 text-sm"
                      >
                        <span className="text-brown">
                          {item.productName}
                          {item.sizeLabel ? ` · Size ${item.sizeLabel}` : ''}
                          {item.colorName ? ` · ${item.colorName}` : ''}
                          {' · '}
                          {item.quantity}
                          {item.fulfillmentType === 'PREORDER' && (
                            <span className="ml-2 text-xs text-mocha">
                              Pre-order
                            </span>
                          )}
                        </span>
                        <span className="font-medium text-brown">
                          {formatKes(item.lineTotalKes)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                    <div className="text-sm">
                      <span className="text-mocha">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'} · Items
                        subtotal{' '}
                      </span>
                      <span className="font-semibold text-brown">
                        {formatKes(order.itemSubtotalKes)}
                      </span>
                      <p className="mt-1 text-xs text-mocha">
                        Delivery fee and final total remain pending.
                      </p>
                    </div>
                    {action && (
                      <button
                        type="button"
                        disabled={busyReference === order.orderReference}
                        onClick={() => void updateStatus(order, action.status)}
                        className="inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-5 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
                      >
                        {busyReference === order.orderReference
                          ? 'Updating…'
                          : action.label}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <p className="mt-8 border-l-2 border-mocha/50 pl-4 text-sm leading-6 text-mocha">
          Orders can advance through confirmation, preparation and ready for
          dispatch. Dispatch, delivery fees and payments remain pending until
          their Phase 6 workflows are configured.
        </p>
      </PageContainer>
    </section>
  )
}

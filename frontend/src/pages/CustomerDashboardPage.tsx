import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { BentoGrid } from '../components/ui/BentoGrid'
import { useAuth } from '../hooks/useAuth'
import { getCustomerOrders } from '../services/cart'
import type { CustomerOrder } from '../services/cart'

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
  }).format(new Date(value))
}

const orderStatusLabels: Record<CustomerOrder['status'], string> = {
  PENDING_CONFIRMATION: 'Awaiting confirmation',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being prepared',
  READY_FOR_DISPATCH: 'Ready for dispatch',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

function getLoadErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'We could not load your account summary.'
}

export function CustomerDashboardPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOrders = async () => {
    setIsLoading(true)
    setError('')
    try {
      setOrders(await getCustomerOrders())
    } catch (loadError: unknown) {
      setError(getLoadErrorMessage(loadError))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getCustomerOrders()
      .then((currentOrders) => {
        if (active) setOrders(currentOrders)
      })
      .catch((loadError: unknown) => {
        if (active) setError(getLoadErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const pendingOrders = orders.filter(
    (order) => order.status === 'PENDING_CONFIRMATION',
  )
  const recentOrders = orders.slice(0, 3)
  const firstName = user?.fullName.trim().split(/\s+/)[0]

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <div className="flex flex-col justify-between gap-6 border-b border-sand/50 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
              Your account
            </p>
            <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
              Welcome back{firstName ? `, ${firstName}` : ''}
            </h1>
            <p className="mt-3 text-sm leading-6 text-mocha">
              Keep up with your orders and find your next favourite pair.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-6 text-sm font-semibold text-cream transition-colors hover:bg-mocha"
          >
            Browse the collection
          </Link>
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

        <BentoGrid className="mt-8 xl:grid-cols-2">
          <article className="border border-sand/50 bg-white/60 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mocha">
              Orders placed
            </p>
            <p className="mt-3 font-display text-3xl text-brown">
              {isLoading ? '…' : error ? '—' : orders.length}
            </p>
          </article>
          <article className="border border-sand/50 bg-white/60 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mocha">
              Awaiting confirmation
            </p>
            <p className="mt-3 font-display text-3xl text-brown">
              {isLoading ? '…' : error ? '—' : pendingOrders.length}
            </p>
          </article>
        </BentoGrid>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(16rem,0.8fr)]">
          <section aria-labelledby="recent-orders-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
                  Your shopping
                </p>
                <h2
                  id="recent-orders-title"
                  className="mt-2 font-display text-2xl text-brown"
                >
                  Recent orders
                </h2>
              </div>
              <Link
                to="/account/orders"
                className="text-sm font-semibold text-brown underline decoration-sand underline-offset-4 hover:text-mocha"
              >
                View all orders
              </Link>
            </div>

            {isLoading ? (
              <p role="status" className="py-12 text-center text-sm text-mocha">
                Loading your account…
              </p>
            ) : error ? (
              <p className="mt-5 border border-sand/50 bg-white/60 p-5 text-sm text-mocha">
                Your recent orders are unavailable right now. Try loading your
                account again.
              </p>
            ) : recentOrders.length === 0 ? (
              <div className="mt-5 border border-sand/50 bg-white/60 p-6">
                <h3 className="font-display text-xl text-brown">
                  Your first order starts here
                </h3>
                <p className="mt-2 text-sm leading-6 text-mocha">
                  When you place an order, its confirmation status and summary
                  will appear here.
                </p>
                <Link
                  to="/shop"
                  className="mt-5 inline-flex min-h-11 items-center rounded-full border border-brown px-5 text-sm font-semibold text-brown transition-colors hover:bg-brown hover:text-cream"
                >
                  Explore the collection
                </Link>
              </div>
            ) : (
              <div className="mt-5 divide-y divide-sand/40 border-y border-sand/50">
                {recentOrders.map((order) => (
                  <article
                    key={order.orderReference}
                    className="flex flex-wrap items-start justify-between gap-4 py-5"
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold text-brown">
                        Order {order.orderReference}
                      </h3>
                      <p className="mt-1 text-sm text-mocha">
                        {formatDate(order.createdAt)} · {order.items.length}{' '}
                        {order.items.length === 1 ? 'item' : 'items'}
                      </p>
                      <span className="mt-3 inline-flex border border-sand/70 px-3 py-1 text-xs font-semibold text-brown">
                        {orderStatusLabels[order.status]}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-brown">
                      {formatKes(order.itemSubtotalKes)}
                      <span className="mt-1 block text-right text-xs font-normal text-mocha">
                        Items subtotal
                      </span>
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <aside className="h-fit border border-sand/50 bg-white/60 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
              Account details
            </p>
            <h2 className="mt-2 font-display text-2xl text-brown">
              Your account
            </h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-mocha">Name</dt>
                <dd className="mt-1 font-medium text-brown">
                  {user?.fullName ?? 'Not available'}
                </dd>
              </div>
              <div>
                <dt className="text-mocha">Email</dt>
                <dd className="mt-1 break-all font-medium text-brown">
                  {user?.email ?? 'Not available'}
                </dd>
              </div>
            </dl>
            <p className="mt-5 border-t border-sand/40 pt-4 text-xs leading-5 text-mocha">
              Profile editing, saved addresses and wishlists are not available
              yet. Your account information is shown as provided at sign-in.
            </p>
          </aside>
        </div>
      </PageContainer>
    </section>
  )
}

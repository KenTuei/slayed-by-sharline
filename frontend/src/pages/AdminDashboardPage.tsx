import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { getAdminOverview } from '../services/admin'
import type { AdminOverview } from '../services/admin'

const overviewCards: Array<{
  label: string
  value: keyof AdminOverview
  description: string
}> = [
  {
    label: 'Active products',
    value: 'activeProductCount',
    description: 'Published in the public catalogue',
  },
  {
    label: 'Draft products',
    value: 'draftProductCount',
    description: 'Not yet published',
  },
  {
    label: 'Inactive products',
    value: 'inactiveProductCount',
    description: 'Currently hidden from the shop',
  },
  {
    label: 'Available ready stock',
    value: 'availableReadyStockUnits',
    description: 'Units across active product variants',
  },
  {
    label: 'Orders awaiting confirmation',
    value: 'ordersAwaitingConfirmationCount',
    description: 'Customer orders not yet confirmed',
  },
  {
    label: 'Personal Orders enquiries',
    value: 'personalOrderRequestsCount',
    description: 'Requests outside the regular catalogue',
  },
]

function formatCount(value: number) {
  return new Intl.NumberFormat('en-KE').format(value)
}

export function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOverview = async () => {
    setIsLoading(true)
    setError('')
    try {
      setOverview(await getAdminOverview())
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load the admin overview.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getAdminOverview()
      .then((currentOverview) => {
        if (active) setOverview(currentOverview)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'We could not load the admin overview.',
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <div className="border-b border-sand/50 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
            Business overview
          </p>
          <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
            Admin dashboard
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
            A live snapshot of catalogue availability and customer orders.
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
              onClick={() => void loadOverview()}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading business overview…
          </p>
        ) : overview ? (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {overviewCards.map((card) => (
                <article
                  key={card.value}
                  className="border border-sand/50 bg-white/60 p-5 sm:p-6"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                    {card.label}
                  </p>
                  <p className="mt-3 font-display text-3xl text-brown">
                    {formatCount(overview[card.value])}
                  </p>
                  <p className="mt-2 text-sm text-mocha">{card.description}</p>
                </article>
              ))}
            </div>
            <Link
              to="/admin/reports"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-5 text-sm font-semibold text-cream hover:bg-mocha"
            >
              View sales &amp; business reports
            </Link>
          </>
        ) : (
          <p className="mt-8 border border-sand/50 bg-white/60 p-5 text-sm text-mocha">
            The business overview is unavailable. Try loading it again.
          </p>
        )}
      </PageContainer>
    </section>
  )
}

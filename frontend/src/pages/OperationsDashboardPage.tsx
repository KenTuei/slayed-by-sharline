import { useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { BentoGrid } from '../components/ui/BentoGrid'
import { getOperationsOverview } from '../services/operations'
import type { OperationsOverview } from '../services/operations'

const overviewCards: Array<{
  label: string
  value: keyof OperationsOverview
  description: string
}> = [
  {
    label: 'Awaiting confirmation',
    value: 'ordersAwaitingConfirmationCount',
    description: 'Orders ready for an initial review',
  },
  {
    label: 'Confirmed',
    value: 'confirmedOrdersCount',
    description: 'Orders waiting to be prepared',
  },
  {
    label: 'In preparation',
    value: 'ordersInPreparationCount',
    description: 'Orders being prepared for dispatch',
  },
  {
    label: 'Ready for dispatch',
    value: 'ordersReadyForDispatchCount',
    description: 'Orders ready to leave for delivery',
  },
  {
    label: 'Out for delivery',
    value: 'ordersOutForDeliveryCount',
    description: 'Orders currently with the delivery team',
  },
  {
    label: 'Delivered',
    value: 'deliveredOrdersCount',
    description: 'Orders completed successfully',
  },
]

function formatCount(value: number) {
  return new Intl.NumberFormat('en-KE').format(value)
}

export function OperationsDashboardPage() {
  const [overview, setOverview] = useState<OperationsOverview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOverview = async () => {
    setIsLoading(true)
    setError('')
    try {
      setOverview(await getOperationsOverview())
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load the operations overview.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getOperationsOverview()
      .then((currentOverview) => {
        if (active) setOverview(currentOverview)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'We could not load the operations overview.',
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
            Daily fulfilment
          </p>
          <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
            Operations overview
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
            A live view of customer orders through the fulfilment queue.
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
            Loading fulfilment overview…
          </p>
        ) : overview ? (
          <BentoGrid featured className="mt-8">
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
          </BentoGrid>
        ) : (
          <p className="mt-8 border border-sand/50 bg-white/60 p-5 text-sm text-mocha">
            The fulfilment overview is unavailable. Try loading it again.
          </p>
        )}
      </PageContainer>
    </section>
  )
}

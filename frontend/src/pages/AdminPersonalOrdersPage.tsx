import { useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import {
  getAdminPersonalOrderRequests,
  markAdminPersonalOrderReviewed,
} from '../services/admin'
import type { AdminPersonalOrderRequest } from '../services/admin'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function AdminPersonalOrdersPage() {
  const [requests, setRequests] = useState<AdminPersonalOrderRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null)

  const loadRequests = async () => {
    setIsLoading(true)
    setError('')
    try {
      setRequests(await getAdminPersonalOrderRequests())
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load Personal Orders enquiries.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getAdminPersonalOrderRequests()
      .then((currentRequests) => {
        if (active) setRequests(currentRequests)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'We could not load Personal Orders enquiries.',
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

  const markReviewed = async (request: AdminPersonalOrderRequest) => {
    setBusyRequestId(request.id)
    setError('')
    try {
      const updated = await markAdminPersonalOrderReviewed(request.id)
      setRequests((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (updateError: unknown) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'We could not update this enquiry.',
      )
    } finally {
      setBusyRequestId(null)
    }
  }

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <div className="border-b border-sand/50 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
            Separate enquiry service
          </p>
          <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
            Personal Orders enquiries
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
            New requests from customers for items outside the regular
            catalogue. Contact each customer to discuss their request.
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
              onClick={() => void loadRequests()}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading customer enquiries…
          </p>
        ) : requests.length === 0 ? (
          <div className="mt-8 border border-sand/50 bg-white/60 p-8 text-center">
            <h2 className="font-display text-2xl text-brown">
              No enquiries yet
            </h2>
            <p className="mt-3 text-sm text-mocha">
              New Personal Orders requests will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {requests.map((request) => (
              <article
                key={request.id}
                className="border border-sand/50 bg-white/60 p-5 sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand/40 pb-4">
                  <div>
                    <h2 className="font-semibold text-brown">
                      {request.fullName}
                    </h2>
                    <p className="mt-1 text-xs text-mocha">
                      Received {formatDate(request.submittedAt)}
                    </p>
                  </div>
                  <span className="border border-sand/70 px-3 py-1 text-xs font-semibold text-brown">
                    {request.reviewedAt ? 'Reviewed' : 'New enquiry · not an order'}
                  </span>
                </div>
                <div className="grid gap-6 py-5 md:grid-cols-[minmax(0,1fr)_2fr]">
                  <section aria-label={`Contact details for ${request.fullName}`}>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                      Contact
                    </h3>
                    <a
                      className="mt-2 block text-sm font-medium text-brown underline"
                      href={`tel:${request.phoneNumber}`}
                    >
                      {request.phoneNumber}
                    </a>
                    {request.email && (
                      <a
                        className="mt-1 block break-all text-sm text-mocha underline"
                        href={`mailto:${request.email}`}
                      >
                        {request.email}
                      </a>
                    )}
                  </section>
                  <section aria-label={`Request details for ${request.fullName}`}>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                      Requested item
                    </h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-brown">
                      {request.description}
                    </p>
                    {request.referenceUrl && (
                      <a
                        className="mt-3 inline-block break-all text-sm text-mocha underline"
                        href={request.referenceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open customer reference
                      </a>
                    )}
                  </section>
                </div>
                <p className="border-t border-sand/40 pt-4 text-xs leading-5 text-mocha">
                  Confirm availability, pricing, sourcing and delivery directly
                  with the customer. This request is not a product or confirmed
                  purchase.
                </p>
                {!request.reviewedAt && (
                  <button
                    type="button"
                    disabled={busyRequestId === request.id}
                    onClick={() => void markReviewed(request)}
                    className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full border border-brown px-4 text-sm font-semibold text-brown hover:bg-beige/50 disabled:opacity-50"
                  >
                    {busyRequestId === request.id
                      ? 'Updating…'
                      : 'Mark as reviewed'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </PageContainer>
    </section>
  )
}

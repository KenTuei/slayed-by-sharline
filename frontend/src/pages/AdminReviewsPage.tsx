import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { PageContainer } from '../components/common/PageContainer'
import {
  getAdminPendingReviews,
  moderateAdminReview,
  type AdminPendingReview,
} from '../services/admin'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminPendingReview[]>([])
  const [loading, setLoading] = useState(true)
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let cancelled = false
    getAdminPendingReviews()
      .then((pendingReviews) => {
        if (cancelled) return
        setReviews(pendingReviews)
        setError('')
      })
      .catch((failure: unknown) => {
        if (cancelled) return
        setError(failure instanceof Error ? failure.message : 'Pending reviews could not be loaded.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const refreshReviews = async () => {
    setLoading(true)
    try {
      setReviews(await getAdminPendingReviews())
      setError('')
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : 'Pending reviews could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  const moderate = async (review: AdminPendingReview, status: 'APPROVED' | 'REJECTED') => {
    setBusyReviewId(review.id)
    setError('')
    setNotice('')
    try {
      await moderateAdminReview(review.id, status)
      setReviews((current) => current.filter((item) => item.id !== review.id))
      setNotice(`Review for ${review.productName} ${status === 'APPROVED' ? 'approved' : 'rejected'}.`)
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : 'The review could not be updated.')
    } finally {
      setBusyReviewId(null)
    }
  }

  return (
    <section className="py-8 sm:py-10">
      <PageContainer>
        <AdminPageHeader
          eyebrow="Customer feedback"
          title="Review moderation"
          description="Review customer feedback from delivered purchases and decide which reviews may appear publicly."
          action={(
            <button
              type="button"
              onClick={refreshReviews}
              disabled={loading}
              className="min-h-10 rounded-lg border border-[#d8c8b6] bg-[#fffdfa] px-4 text-xs font-semibold text-[#49372b] hover:bg-[#f2e9de] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] disabled:opacity-50"
            >
              Refresh reviews
            </button>
          )}
        />

        {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}

        {loading ? (
          <p role="status" className="py-12 text-center text-sm text-[#806b5b]">Loading pending reviews…</p>
        ) : reviews.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-6 text-center shadow-[0_8px_24px_rgba(56,39,31,0.05)]">
            <h2 className="font-display text-xl text-[#38271f]">No reviews awaiting moderation</h2>
            <p className="mt-2 text-sm text-[#806b5b]">Customer reviews submitted for delivered orders will appear here.</p>
            <Link to="/admin" className="mt-4 inline-block text-sm font-semibold text-[#49372b] underline underline-offset-4">Return to overview</Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {reviews.map((review) => (
              <article key={review.id} className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_8px_24px_rgba(56,39,31,0.05)] sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[#806b5b]">
                      <Link to={`/products/${encodeURIComponent(review.productSlug)}`} className="underline decoration-[#d8c8b6] underline-offset-4 hover:text-[#38271f]">
                        {review.productName}
                      </Link>
                      {' · Order '}{review.orderReference}
                    </p>
                    <h2 className="mt-2 font-display text-xl text-[#38271f]">{review.title}</h2>
                    <p className="mt-2 text-sm text-[#9b702c]" aria-label={`${review.rating} out of 5 stars`}>
                      {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                    </p>
                  </div>
                  <time dateTime={review.createdAt} className="text-xs text-[#806b5b]">{formatDate(review.createdAt)}</time>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#665449]">{review.reviewText}</p>
                <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-[#eee5dc] pt-4">
                  <button
                    type="button"
                    disabled={busyReviewId !== null}
                    onClick={() => void moderate(review, 'REJECTED')}
                    className="min-h-10 rounded-lg border border-[#d8c8b6] px-4 text-sm font-semibold text-[#665449] hover:bg-[#f2e9de] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] disabled:opacity-50"
                  >
                    {busyReviewId === review.id ? 'Saving…' : 'Reject'}
                  </button>
                  <button
                    type="button"
                    disabled={busyReviewId !== null}
                    onClick={() => void moderate(review, 'APPROVED')}
                    className="min-h-10 rounded-lg bg-[#38271f] px-4 text-sm font-semibold text-[#f5efe5] hover:bg-[#554034] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] disabled:opacity-50"
                  >
                    {busyReviewId === review.id ? 'Saving…' : 'Approve review'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </PageContainer>
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import type { CustomerOrder, OrderStatus } from '../services/cart'
import { setAdminOrderDeliveryFee } from '../services/admin'
import {
  getOrderPaymentSummary,
  getOperationsOrders,
  recordManualOrderPayment,
  updateOperationsOrderStatus,
} from '../services/operations'
import type {
  ManualPaymentMethod,
  OperationsOrderStatus,
  OrderPaymentSummary,
} from '../services/operations'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'

const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING_CONFIRMATION: 'Pending confirmation',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being prepared',
  READY_FOR_DISPATCH: 'Ready for dispatch',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

const nextOrderActions: Partial<
  Record<OrderStatus, { status: OperationsOrderStatus; label: string }>
> = {
  PENDING_CONFIRMATION: { status: 'CONFIRMED', label: 'Confirm order' },
  CONFIRMED: { status: 'PROCESSING', label: 'Start preparation' },
  PROCESSING: { status: 'READY_FOR_DISPATCH', label: 'Mark ready for dispatch' },
  READY_FOR_DISPATCH: {
    status: 'OUT_FOR_DELIVERY',
    label: 'Mark out for delivery',
  },
  OUT_FOR_DELIVERY: { status: 'DELIVERED', label: 'Confirm delivery' },
}

const paymentMethodLabels: Record<ManualPaymentMethod, string> = {
  CASH_ON_DELIVERY: 'Cash on delivery',
  MPESA_MANUAL: 'M-Pesa (manual)',
  BANK_TRANSFER: 'Bank transfer',
  OTHER: 'Other',
}

interface PaymentFormDraft {
  amountKes: string
  method: ManualPaymentMethod
  transactionReference: string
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
  const [searchParams] = useSearchParams()
  const requestedStatus = searchParams.get('status')
  const [orderSearch, setOrderSearch] = useState(searchParams.get('search') ?? '')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyReference, setBusyReference] = useState<string | null>(null)
  const [deliveryFeeDrafts, setDeliveryFeeDrafts] = useState<
    Record<string, string>
  >({})
  const [paymentSummaries, setPaymentSummaries] = useState<
    Record<string, OrderPaymentSummary>
  >({})
  const [paymentForms, setPaymentForms] = useState<
    Record<string, PaymentFormDraft>
  >({})
  const [paymentLoadingReference, setPaymentLoadingReference] = useState<
    string | null
  >(null)
  const [paymentBusyReference, setPaymentBusyReference] = useState<
    string | null
  >(null)
  const [expandedPaymentReference, setExpandedPaymentReference] = useState<
    string | null
  >(null)
  const paymentIdempotencyRef = useRef<
    Record<string, { key: string; fingerprint: string }>
  >({})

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

  const saveDeliveryFee = async (order: CustomerOrder) => {
    if (mode !== 'admin') {
      setError('Only an administrator can set the Nairobi delivery fee.')
      return
    }

    const rawFee =
      deliveryFeeDrafts[order.orderReference] ??
      (order.deliveryFeeKes === null ? '' : String(order.deliveryFeeKes))
    const deliveryFeeKes = Number(rawFee)
    if (!rawFee.trim() || !Number.isFinite(deliveryFeeKes) || deliveryFeeKes < 0) {
      setError('Enter a valid Nairobi delivery fee in KES.')
      return
    }

    setBusyReference(order.orderReference)
    setError('')
    try {
      const updated = await setAdminOrderDeliveryFee(
        order.orderReference,
        deliveryFeeKes,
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

  const togglePaymentDetails = async (orderReference: string) => {
    if (expandedPaymentReference === orderReference) {
      setExpandedPaymentReference(null)
      return
    }
    setExpandedPaymentReference(orderReference)
    if (paymentSummaries[orderReference]) return

    setPaymentLoadingReference(orderReference)
    setError('')
    try {
      const summary = await getOrderPaymentSummary(orderReference)
      setPaymentSummaries((current) => ({
        ...current,
        [orderReference]: summary,
      }))
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError))
      setExpandedPaymentReference(null)
    } finally {
      setPaymentLoadingReference(null)
    }
  }

  const paymentFormFor = (orderReference: string): PaymentFormDraft =>
    paymentForms[orderReference] ?? {
      amountKes: '',
      method: 'MPESA_MANUAL',
      transactionReference: '',
    }

  const updatePaymentForm = (
    orderReference: string,
    patch: Partial<PaymentFormDraft>,
  ) => {
    setPaymentForms((current) => ({
      ...current,
      [orderReference]: {
        ...paymentFormFor(orderReference),
        ...patch,
      },
    }))
  }

  const recordPayment = async (order: CustomerOrder) => {
    const form = paymentFormFor(order.orderReference)
    const amountKes = Number(form.amountKes)
    const summary = paymentSummaries[order.orderReference]
    if (
      !summary ||
      summary.outstandingKes === null ||
      !form.amountKes.trim() ||
      !Number.isFinite(amountKes) ||
      amountKes <= 0 ||
      amountKes > summary.outstandingKes
    ) {
      setError('Enter a valid payment amount no greater than the remaining balance.')
      return
    }

    const paymentDetails = {
      amountKes,
      method: form.method,
      transactionReference: form.transactionReference.trim() || null,
    }
    const fingerprint = JSON.stringify(paymentDetails)
    const currentIdempotency = paymentIdempotencyRef.current[order.orderReference]
    const idempotencyKey =
      currentIdempotency?.fingerprint === fingerprint
        ? currentIdempotency.key
        : crypto.randomUUID()
    paymentIdempotencyRef.current[order.orderReference] = {
      key: idempotencyKey,
      fingerprint,
    }

    setPaymentBusyReference(order.orderReference)
    setError('')
    try {
      const updatedSummary = await recordManualOrderPayment(
        order.orderReference,
        { ...paymentDetails, idempotencyKey },
      )
      setPaymentSummaries((current) => ({
        ...current,
        [order.orderReference]: updatedSummary,
      }))
      delete paymentIdempotencyRef.current[order.orderReference]
      setPaymentForms((current) => ({
        ...current,
        [order.orderReference]: {
          ...form,
          amountKes: '',
          transactionReference: '',
        },
      }))
    } catch (recordError: unknown) {
      setError(getErrorMessage(recordError))
    } finally {
      setPaymentBusyReference(null)
    }
  }

  const statusQueueLabels: Record<string, string> = {
    PENDING_CONFIRMATION: 'Incoming orders', CONFIRMED: 'Confirmed orders', PROCESSING: 'Preparation & packing',
    READY_FOR_DISPATCH: 'Ready for dispatch', OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered orders',
  }
  const title = mode === 'admin' ? 'Order management' : requestedStatus ? statusQueueLabels[requestedStatus] ?? 'Order queue' : 'All orders'
  const description =
    mode === 'admin'
      ? 'Review customer orders and follow their fulfilment progress.'
      : 'Review and prepare customer orders for dispatch.'
  const filteredOrders = orders.filter((order) => {
    const search = orderSearch.trim().toLowerCase()
    const matchesSearch = !search || `${order.orderReference} ${order.customerName} ${order.customerEmail} ${order.customerPhone}`.toLowerCase().includes(search)
    const orderDate = order.createdAt.slice(0, 10)
    return (!requestedStatus || order.status === requestedStatus) && matchesSearch && (!dateFrom || orderDate >= dateFrom) && (!dateTo || orderDate <= dateTo)
  })

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <AdminPageHeader eyebrow={mode === 'admin' ? 'Customer orders' : 'Daily fulfilment'} title={title} description={description} />
        {mode === 'operations' && <div className="mt-5 grid gap-3 rounded-xl border border-[#e6d9d1] bg-white p-4 sm:grid-cols-3"><label className="text-sm">Search orders or customers<input value={orderSearch} onChange={event=>setOrderSearch(event.target.value)} placeholder="Order number, name, email or phone" className="mt-1 min-h-10 w-full rounded border px-3" /></label><label className="text-sm">From date<input type="date" value={dateFrom} onChange={event=>setDateFrom(event.target.value)} className="mt-1 min-h-10 w-full rounded border px-3" /></label><label className="text-sm">To date<input type="date" value={dateTo} onChange={event=>setDateTo(event.target.value)} className="mt-1 min-h-10 w-full rounded border px-3" /></label></div>}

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
          <div className="admin-surface mt-7 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-8 text-center shadow-[0_12px_36px_rgba(56,39,31,0.06)]">
            <h2 className="font-display text-2xl text-brown">
              No customer orders yet
            </h2>
            <p className="mt-3 text-sm text-mocha">
              New orders will appear here when customers check out.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {filteredOrders.map((order) => {
              const action = nextOrderActions[order.status]
              const itemCount = order.items.reduce(
                (total, item) => total + item.quantity,
                0,
              )
              return (
                <article
                  key={order.orderReference}
                  className="admin-surface rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7"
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
                    <span className="rounded-full border border-[#dfd0bf] bg-[#f8f3ec] px-3 py-1 text-xs font-semibold text-brown">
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
                        {order.deliveryFeeKes === null
                          ? 'Delivery fee and final total await an admin quote.'
                          : `Delivery ${formatKes(order.deliveryFeeKes)} · Total ${formatKes(order.orderTotalKes ?? order.itemSubtotalKes)}`}
                      </p>
                    </div>
                    {mode === 'admin' && order.status === 'PENDING_CONFIRMATION' && (
                        <div className="flex flex-wrap items-end gap-3">
                          <label className="grid gap-1 text-xs font-semibold text-mocha">
                            Nairobi delivery fee (KES)
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={
                                deliveryFeeDrafts[order.orderReference] ??
                                (order.deliveryFeeKes === null
                                  ? ''
                                  : String(order.deliveryFeeKes))
                              }
                              onChange={(event) =>
                                setDeliveryFeeDrafts((current) => ({
                                  ...current,
                                  [order.orderReference]: event.target.value,
                                }))
                              }
                              className="min-h-10 w-44 border border-sand bg-cream px-3 text-sm text-brown"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={busyReference === order.orderReference}
                            onClick={() => void saveDeliveryFee(order)}
                            className="inline-flex min-h-10 items-center justify-center border border-brown px-4 text-sm font-semibold text-brown hover:bg-beige/50 disabled:opacity-50"
                          >
                            Save delivery quote
                          </button>
                        </div>
                      )}
                    {action && (
                      <button
                        type="button"
                        disabled={
                          busyReference === order.orderReference ||
                          (action.status === 'CONFIRMED' &&
                            order.deliveryFeeKes === null)
                        }
                        onClick={() => void updateStatus(order, action.status)}
                        className="inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-5 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
                      >
                        {busyReference === order.orderReference
                          ? 'Updating…'
                          : action.label}
                      </button>
                    )}
                  </div>

                  <div className="mt-5 border-t border-sand/40 pt-4">
                    <button
                      type="button"
                      aria-expanded={
                        expandedPaymentReference === order.orderReference
                      }
                      onClick={() =>
                        void togglePaymentDetails(order.orderReference)
                      }
                      className="text-sm font-semibold text-brown underline underline-offset-4"
                    >
                      {paymentLoadingReference === order.orderReference
                        ? 'Loading payment details…'
                        : expandedPaymentReference === order.orderReference
                          ? 'Hide payment details'
                          : 'View or record payment'}
                    </button>

                    {expandedPaymentReference === order.orderReference && (
                      <section
                        aria-label={`Payments for order ${order.orderReference}`}
                        className="mt-4 rounded-soft bg-cream/70 p-4 sm:p-5"
                      >
                        {paymentSummaries[order.orderReference] && (
                          <>
                            <div className="flex flex-wrap justify-between gap-2 text-sm">
                              <span className="text-mocha">
                                Received{' '}
                                <span className="font-semibold text-brown">
                                  {formatKes(
                                    paymentSummaries[order.orderReference]
                                      .collectedKes,
                                  )}
                                </span>
                              </span>
                              {paymentSummaries[order.orderReference]
                                .outstandingKes !== null && (
                                <span className="text-mocha">
                                  Remaining{' '}
                                  <span className="font-semibold text-brown">
                                    {formatKes(
                                      paymentSummaries[order.orderReference]
                                        .outstandingKes!,
                                    )}
                                  </span>
                                </span>
                              )}
                            </div>

                            {paymentSummaries[order.orderReference].payments
                              .length > 0 && (
                              <ul className="mt-4 divide-y divide-sand/40 border-y border-sand/40">
                                {paymentSummaries[order.orderReference].payments.map(
                                  (payment) => (
                                    <li
                                      key={payment.id}
                                      className="flex flex-wrap justify-between gap-2 py-3 text-xs"
                                    >
                                      <span className="text-brown">
                                        {paymentMethodLabels[payment.method]} ·{' '}
                                        {payment.recordedBy} ·{' '}
                                        {formatDate(payment.confirmedAt)}
                                        {payment.transactionReference &&
                                          ` · Ref ${payment.transactionReference}`}
                                      </span>
                                      <span className="font-semibold text-brown">
                                        {formatKes(payment.amountKes)}
                                      </span>
                                    </li>
                                  ),
                                )}
                              </ul>
                            )}

                            {order.status === 'PENDING_CONFIRMATION' ||
                            order.status === 'CANCELLED' ? (
                              <p className="mt-4 text-sm text-mocha">
                                Payments can be recorded after an order is
                                confirmed.
                              </p>
                            ) : paymentSummaries[order.orderReference]
                                .outstandingKes === 0 ? (
                              <p className="mt-4 text-sm font-medium text-success">
                                The order balance has been paid.
                              </p>
                            ) : (
                              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <label className="grid gap-1 text-xs font-semibold text-mocha">
                                  Amount received (KES)
                                  <input
                                    type="number"
                                    min="0.01"
                                    max={
                                      paymentSummaries[order.orderReference]
                                        .outstandingKes ?? undefined
                                    }
                                    step="0.01"
                                    value={
                                      paymentFormFor(order.orderReference)
                                        .amountKes
                                    }
                                    onChange={(event) =>
                                      updatePaymentForm(order.orderReference, {
                                        amountKes: event.target.value,
                                      })
                                    }
                                    className="min-h-10 border border-sand bg-white px-3 text-sm text-brown"
                                  />
                                </label>
                                <label className="grid gap-1 text-xs font-semibold text-mocha">
                                  Payment method
                                  <select
                                    value={
                                      paymentFormFor(order.orderReference)
                                        .method
                                    }
                                    onChange={(event) =>
                                      updatePaymentForm(order.orderReference, {
                                        method: event.target
                                          .value as ManualPaymentMethod,
                                      })
                                    }
                                    className="min-h-10 border border-sand bg-white px-3 text-sm text-brown"
                                  >
                                    {Object.entries(paymentMethodLabels).map(
                                      ([method, label]) => (
                                        <option key={method} value={method}>
                                          {label}
                                        </option>
                                      ),
                                    )}
                                  </select>
                                </label>
                                {paymentFormFor(order.orderReference).method ===
                                  'CASH_ON_DELIVERY' &&
                                  order.status !== 'DELIVERED' && (
                                    <p className="text-xs leading-5 text-mocha sm:col-span-2">
                                      Cash on delivery can only be recorded
                                      after confirming delivery.
                                    </p>
                                  )}
                                <label className="grid gap-1 text-xs font-semibold text-mocha sm:col-span-2">
                                  Transaction reference (optional)
                                  <input
                                    type="text"
                                    maxLength={150}
                                    value={
                                      paymentFormFor(order.orderReference)
                                        .transactionReference
                                    }
                                    onChange={(event) =>
                                      updatePaymentForm(order.orderReference, {
                                        transactionReference: event.target.value,
                                      })
                                    }
                                    className="min-h-10 border border-sand bg-white px-3 text-sm text-brown"
                                  />
                                </label>
                                <button
                                  type="button"
                                  disabled={
                                    paymentBusyReference ===
                                      order.orderReference ||
                                    (paymentFormFor(order.orderReference)
                                      .method === 'CASH_ON_DELIVERY' &&
                                      order.status !== 'DELIVERED')
                                  }
                                  onClick={() => void recordPayment(order)}
                                  className="inline-flex min-h-10 items-center justify-center rounded-full bg-brown px-4 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50 sm:col-span-2 sm:justify-self-start"
                                >
                                  {paymentBusyReference === order.orderReference
                                    ? 'Recording…'
                                    : 'Record payment received'}
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </section>
                    )}
                  </div>
                </article>
              )
            })}
            {filteredOrders.length === 0 && <p className="rounded-xl border border-[#e6d9d1] bg-white p-6 text-sm text-[#806b5b]">No orders match these filters.</p>}
          </div>
        )}

        <p className="mt-8 border-l-2 border-mocha/50 pl-4 text-sm leading-6 text-mocha">
          An admin must set the Nairobi delivery quote before an order can be
          confirmed. Staff record manually verified payments against the
          remaining order balance; cash on delivery is available only after
          delivery is confirmed.
        </p>
      </PageContainer>
    </section>
  )
}

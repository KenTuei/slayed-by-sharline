import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { BentoGrid } from '../components/ui/BentoGrid'
import { getAdminOverview, getAdminReports } from '../services/admin'
import type { AdminOverview, AdminReports } from '../services/admin'
import type { CustomerOrder } from '../services/cart'
import { getOperationsOrders } from '../services/operations'

const orderStatusLabels: Record<CustomerOrder['status'], string> = {
  PENDING_CONFIRMATION: 'Awaiting confirmation',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being prepared',
  READY_FOR_DISPATCH: 'Ready for dispatch',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

function formatCount(value: number) {
  return new Intl.NumberFormat('en-KE').format(value)
}

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function RevenueTrend({ reports }: { reports: AdminReports }) {
  const values = reports.dailySales
  const chart = { width: 680, height: 250, left: 58, right: 660, top: 18, bottom: 200 }
  const maxSales = Math.max(1, ...values.map((point) => point.salesValueKes))
  const points = values.map((point, index) => {
    const x = chart.left + (index * (chart.right - chart.left)) / Math.max(1, values.length - 1)
    const y = chart.bottom - (point.salesValueKes / maxSales) * (chart.bottom - chart.top)
    return { ...point, x, y }
  })
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const labels = new Set(
    [0, Math.floor((values.length - 1) / 3), Math.floor(((values.length - 1) * 2) / 3), values.length - 1]
      .filter((index) => index >= 0),
  )

  if (values.length === 0) {
    return <p className="grid min-h-52 place-items-center text-sm text-mocha">No delivered sales data is available yet.</p>
  }

  return (
    <div className="overflow-x-auto">
      <svg
        role="img"
        aria-label="Daily sales value in Kenyan shillings over the last 30 days"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="h-auto min-w-[34rem] w-full"
      >
        {[0, 1, 2, 3].map((step) => {
          const y = chart.bottom - (step * (chart.bottom - chart.top)) / 3
          const value = (step * maxSales) / 3
          return (
            <g key={step}>
              <line x1={chart.left} y1={y} x2={chart.right} y2={y} stroke="#d9c9b6" strokeWidth="1" />
              <text x={chart.left - 9} y={y + 4} fill="#806750" fontSize="11" textAnchor="end">
                {new Intl.NumberFormat('en-KE', { notation: 'compact', maximumFractionDigits: 0 }).format(value)}
              </text>
            </g>
          )
        })}
        {points.length > 1 && <polyline points={line} fill="none" stroke="#49372b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        {points.map((point, index) => (
          <g key={point.date}>
            <circle cx={point.x} cy={point.y} r={index === points.length - 1 ? 4.5 : 2.5} fill={index === points.length - 1 ? '#49372b' : '#806750'}>
              <title>{`${formatDate(point.date)}: ${formatKes(point.salesValueKes)}, ${formatCount(point.deliveredOrderCount)} delivered orders`}</title>
            </circle>
            {labels.has(index) && (
              <text x={point.x} y={chart.bottom + 24} fill="#806750" fontSize="11" textAnchor="middle">
                {point.date.slice(5)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <p className="mt-1 text-xs text-mocha">Sales are based on delivered orders · Nairobi time</p>
    </div>
  )
}

function TopProducts({ reports }: { reports: AdminReports }) {
  const products = reports.bestSellingProducts.slice(0, 5)
  const maxQuantity = Math.max(1, ...products.map((product) => product.quantitySold))

  return products.length === 0 ? (
    <p className="grid min-h-52 place-items-center text-sm text-mocha">Product sales will appear here after orders are delivered.</p>
  ) : (
    <ol className="mt-5 space-y-4">
      {products.map((product, index) => (
        <li key={product.productName}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-brown">{product.productName}</span>
            <span className="shrink-0 text-xs font-semibold text-mocha">{formatCount(product.quantitySold)} sold</span>
          </div>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-beige/70">
            <div
              className={`h-full rounded-full ${index === 0 ? 'bg-brown' : 'bg-mocha/75'}`}
              style={{ width: `${(product.quantitySold / maxQuantity) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

function RecentOrders({ orders, isLoading, error, onRetry }: {
  orders: CustomerOrder[]
  isLoading: boolean
  error: string
  onRetry: () => void
}) {
  const recent = useMemo(
    () => [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 5),
    [orders],
  )

  return (
    <section aria-labelledby="recent-orders-heading" className="min-w-0 rounded-2xl border border-sand/40 bg-white/70 p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-mocha">Order activity</p>
          <h2 id="recent-orders-heading" className="mt-1 font-display text-xl text-brown">Recent orders</h2>
        </div>
        <Link to="/admin/orders" className="text-xs font-semibold text-brown underline decoration-sand underline-offset-4 hover:text-mocha">View all</Link>
      </div>

      {isLoading ? (
        <p role="status" className="py-12 text-center text-sm text-mocha">Loading recent orders...</p>
      ) : error ? (
        <div role="alert" className="mt-5 rounded-xl bg-cream p-4 text-sm text-mocha">
          <p>{error}</p>
          <button type="button" onClick={onRetry} className="mt-2 font-semibold text-brown underline">Try again</button>
        </div>
      ) : recent.length === 0 ? (
        <p className="mt-5 rounded-xl bg-cream p-5 text-sm text-mocha">Customer orders will appear here as they are placed.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-sand/50 text-[0.62rem] uppercase tracking-[0.12em] text-mocha">
              <tr>
                <th scope="col" className="py-3 pr-3 font-semibold">Order</th>
                <th scope="col" className="py-3 pr-3 font-semibold">Items</th>
                <th scope="col" className="py-3 pr-3 font-semibold">Status</th>
                <th scope="col" className="py-3 pr-3 font-semibold">Date</th>
                <th scope="col" className="py-3 text-right font-semibold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/30">
              {recent.map((order) => (
                <tr key={order.orderReference}>
                  <td className="py-3 pr-3 font-semibold text-brown">{order.orderReference}</td>
                  <td className="max-w-36 truncate py-3 pr-3 text-mocha" title={order.items.map((item) => item.productName).join(', ')}>
                    {order.items.length ? order.items[0].productName : 'No items'}{order.items.length > 1 ? ` +${order.items.length - 1}` : ''}
                  </td>
                  <td className="py-3 pr-3 text-mocha">{orderStatusLabels[order.status]}</td>
                  <td className="whitespace-nowrap py-3 pr-3 text-mocha">{formatDate(order.createdAt)}</td>
                  <td className="whitespace-nowrap py-3 text-right font-medium text-brown">{formatKes(order.itemSubtotalKes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-[0.68rem] text-mocha">Amounts show items subtotal; delivery fees are handled separately.</p>
    </section>
  )
}

export function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [reports, setReports] = useState<AdminReports | null>(null)
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [overviewLoading, setOverviewLoading] = useState(true)
  const [reportsLoading, setReportsLoading] = useState(true)
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [overviewError, setOverviewError] = useState('')
  const [reportsError, setReportsError] = useState('')
  const [ordersError, setOrdersError] = useState('')

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true)
    setOverviewError('')
    try {
      setOverview(await getAdminOverview())
    } catch (error: unknown) {
      setOverviewError(error instanceof Error ? error.message : 'We could not load the business overview.')
    } finally {
      setOverviewLoading(false)
    }
  }, [])

  const loadReports = useCallback(async () => {
    setReportsLoading(true)
    setReportsError('')
    try {
      setReports(await getAdminReports())
    } catch (error: unknown) {
      setReportsError(error instanceof Error ? error.message : 'We could not load sales reports.')
    } finally {
      setReportsLoading(false)
    }
  }, [])

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true)
    setOrdersError('')
    try {
      setOrders(await getOperationsOrders())
    } catch (error: unknown) {
      setOrdersError(error instanceof Error ? error.message : 'We could not load recent orders.')
    } finally {
      setOrdersLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getAdminOverview()
      .then((value) => { if (active) setOverview(value) })
      .catch((error: unknown) => { if (active) setOverviewError(error instanceof Error ? error.message : 'We could not load the business overview.') })
      .finally(() => { if (active) setOverviewLoading(false) })
    getAdminReports()
      .then((value) => { if (active) setReports(value) })
      .catch((error: unknown) => { if (active) setReportsError(error instanceof Error ? error.message : 'We could not load sales reports.') })
      .finally(() => { if (active) setReportsLoading(false) })
    getOperationsOrders()
      .then((value) => { if (active) setOrders(value) })
      .catch((error: unknown) => { if (active) setOrdersError(error instanceof Error ? error.message : 'We could not load recent orders.') })
      .finally(() => { if (active) setOrdersLoading(false) })
    return () => { active = false }
  }, [])

  const metricCards = overview ? [
    { label: 'Active products', value: formatCount(overview.activeProductCount), note: 'Published in the catalogue', to: '/admin/products' },
    { label: 'Ready stock', value: formatCount(overview.availableReadyStockUnits), note: 'Units across active variants', to: '/admin/products' },
    { label: 'Awaiting confirmation', value: formatCount(overview.ordersAwaitingConfirmationCount), note: 'Orders that need review', to: '/admin/orders' },
    { label: 'Personal Orders', value: formatCount(overview.personalOrderRequestsCount), note: 'Customer enquiries to review', to: '/admin/personal-orders' },
  ] : []

  return (
    <section className="py-7 sm:py-9">
      <PageContainer>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-mocha">Slayed By Sharline - Nairobi</p>
            <h1 className="mt-2 font-display text-3xl tracking-tight text-brown sm:text-4xl">Dashboard</h1>
          </div>
          <button
            type="button"
            onClick={() => void Promise.all([loadOverview(), loadReports(), loadOrders()])}
            disabled={overviewLoading || reportsLoading || ordersLoading}
            className="min-h-10 rounded-full border border-sand/70 bg-white/60 px-4 text-xs font-semibold text-brown transition-colors hover:bg-beige disabled:opacity-50"
          >
            Refresh overview
          </button>
        </header>

        {overviewLoading ? (
          <p role="status" className="py-10 text-center text-sm text-mocha">Loading business overview...</p>
        ) : overviewError ? (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-error/30 bg-white/70 p-4 text-sm text-error">
            <span>{overviewError}</span>
            <button type="button" onClick={() => void loadOverview()} className="font-semibold underline">Try again</button>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(17rem,0.85fr)]">
              <section aria-labelledby="sales-trend-heading" className="min-w-0 rounded-2xl border border-sand/40 bg-[#efe5d8] p-5 shadow-soft sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-mocha">Delivered order value</p>
                    <h2 id="sales-trend-heading" className="mt-1 font-display text-xl text-brown sm:text-2xl">Sales over the last 30 days</h2>
                  </div>
                  <Link to="/admin/reports" className="text-xs font-semibold text-brown underline decoration-sand underline-offset-4">Full reports</Link>
                </div>
                {reportsLoading ? (
                  <p role="status" className="grid min-h-64 place-items-center text-sm text-mocha">Loading sales data...</p>
                ) : reportsError ? (
                  <div role="alert" className="grid min-h-64 place-content-center text-center text-sm text-mocha"><p>{reportsError}</p><button type="button" onClick={() => void loadReports()} className="mt-2 font-semibold text-brown underline">Try again</button></div>
                ) : reports ? <RevenueTrend reports={reports} /> : null}
              </section>

              <section aria-labelledby="top-products-heading" className="rounded-2xl border border-sand/40 bg-[#e7d5bf] p-5 shadow-soft sm:p-6">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-mocha">Product performance</p>
                <h2 id="top-products-heading" className="mt-1 font-display text-xl text-brown sm:text-2xl">Top products this month</h2>
                {reportsLoading ? (
                  <p role="status" className="grid min-h-52 place-items-center text-sm text-mocha">Loading product sales...</p>
                ) : reportsError ? (
                  <div role="alert" className="grid min-h-52 place-content-center text-center text-sm text-mocha"><p>{reportsError}</p><button type="button" onClick={() => void loadReports()} className="mt-2 font-semibold text-brown underline">Try again</button></div>
                ) : reports ? <TopProducts reports={reports} /> : null}
              </section>
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.7fr)]">
              <BentoGrid className="grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-2">
                {metricCards.map((card) => (
                  <Link key={card.label} to={card.to} className="group rounded-2xl border border-sand/40 bg-white/70 p-4 shadow-soft transition-colors hover:bg-[#efe5d8] sm:p-5">
                    <span className="text-xs font-medium text-mocha">{card.label}</span>
                    <span className="mt-2 block font-display text-3xl text-brown">{card.value}</span>
                    <span className="mt-1 block text-[0.68rem] leading-5 text-mocha">{card.note}</span>
                  </Link>
                ))}
              </BentoGrid>
              <RecentOrders orders={orders} isLoading={ordersLoading} error={ordersError} onRetry={() => void loadOrders()} />
            </div>
          </>
        )}
      </PageContainer>
    </section>
  )
}

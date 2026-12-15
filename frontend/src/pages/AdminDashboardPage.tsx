import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { getAdminOverview, getAdminProducts, getAdminReports } from '../services/admin'
import type { AdminOverview, AdminProduct, AdminReports } from '../services/admin'
import type { CustomerOrder } from '../services/cart'
import { getOperationsOrders } from '../services/operations'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { getAdminProductCollections } from '../services/admin-product-display'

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
  const bandWidth = (chart.right - chart.left) / Math.max(values.length, 1)
  const points = values.map((point, index) => {
    const height = (point.salesValueKes / maxSales) * (chart.bottom - chart.top)
    return {
      ...point,
      x: chart.left + index * bandWidth + bandWidth * 0.18,
      y: chart.bottom - height,
      width: Math.max(3, bandWidth * 0.64),
      height: Math.max(2, height),
    }
  })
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
        {points.map((point, index) => (
          <g key={point.date}>
            <rect x={point.x} y={point.y} width={point.width} height={point.height} rx={Math.min(point.width / 2, 7)} fill={index === points.length - 1 ? '#49372b' : '#b69a7f'}>
              <title>{`${formatDate(point.date)}: ${formatKes(point.salesValueKes)}, ${formatCount(point.deliveredOrderCount)} delivered orders`}</title>
            </rect>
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

function TopProducts({ reports, catalogue }: { reports: AdminReports; catalogue: AdminProduct[] }) {
  const products = reports.bestSellingProducts.slice(0, 5)
  const maxQuantity = Math.max(1, ...products.map((product) => product.quantitySold))

  return products.length === 0 ? (
    <p className="grid min-h-52 place-items-center text-sm text-mocha">Product sales will appear here after orders are delivered.</p>
  ) : (
    <ol className="mt-5 space-y-4">
      {products.map((product, index) => (
        <li key={product.productName} className="flex items-center gap-3 border-b border-[#e9ddd0] py-3 last:border-b-0">
          {(() => {
            const matches = catalogue.filter((entry) => entry.name.trim().toLocaleLowerCase() === product.productName.trim().toLocaleLowerCase())
            const image = matches.length === 1 ? getAdminProductCollections(matches[0]).primaryImage : null
            return image ? <img src={image.location} alt={image.altText || product.productName} loading="lazy" className="size-12 shrink-0 rounded-md bg-[#eee5da] object-cover" /> : <span role="img" aria-label={`${product.productName}: image unavailable`} className="grid size-12 shrink-0 place-items-center rounded-md bg-[#eee5da] text-[0.5rem] font-semibold uppercase tracking-wide text-[#806b5b]">No photo</span>
          })()}
          <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="min-w-0 truncate text-brown">{product.productName}</span>
            <span className="shrink-0 text-[0.65rem] font-semibold text-mocha">{formatCount(product.quantitySold)}</span>
          </div>
          <p className="mt-1 text-[0.65rem] text-[#806b5b]">{formatKes(product.salesValueKes)} in delivered sales</p>
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-beige/70">
            <div
              className={`h-full rounded-full ${index === 0 ? 'bg-[#38271f]' : 'bg-[#a98a6b]'}`}
              style={{ width: `${(product.quantitySold / maxQuantity) * 100}%` }}
            />
          </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

function RecentOrders({ orders, products, isLoading, error, onRetry }: {
  orders: CustomerOrder[]
  products: AdminProduct[]
  isLoading: boolean
  error: string
  onRetry: () => void
}) {
  const recent = useMemo(
    () => [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 5),
    [orders],
  )
  const imageBySku = useMemo(() => {
    const images = new Map<string, { location: string; altText: string }>()
    products.forEach((product) => {
      const image = getAdminProductCollections(product).primaryImage
      if (image) product.variants.forEach((variant) => images.set(variant.sku.toLowerCase(), image))
    })
    return images
  }, [products])

  return (
    <section aria-labelledby="recent-orders-heading" className="min-w-0 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-6">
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
                <th scope="col" className="py-3 pr-3 font-semibold">Customer / item</th>
                <th scope="col" className="py-3 pr-3 font-semibold">Status</th>
                <th scope="col" className="py-3 pr-3 font-semibold">Date</th>
                <th scope="col" className="py-3 text-right font-semibold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/30">
              {recent.map((order) => (
                <tr key={order.orderReference}>
                  <td className="py-3 pr-3 font-semibold text-brown">{order.orderReference}</td>
                  <td className="max-w-64 py-3 pr-3 text-mocha" title={order.items.map((item) => item.productName).join(', ')}>
                    <span className="flex items-center gap-2.5">
                      {(() => { const image = order.items[0] ? imageBySku.get(order.items[0].sku.toLowerCase()) : null; return image ? <img src={image.location} alt={image.altText} loading="lazy" className="size-9 shrink-0 rounded bg-[#eee5da] object-cover" /> : <span aria-hidden="true" className="size-9 shrink-0 rounded bg-[#eee5da]" /> })()}
                      <span className="min-w-0"><span className="block truncate font-medium text-brown">{order.customerName}</span><span className="block truncate text-xs">{order.items.length ? order.items[0].productName : 'No items'}{order.items.length > 1 ? ` +${order.items.length - 1}` : ''}</span></span>
                    </span>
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
  const [catalogue, setCatalogue] = useState<AdminProduct[]>([])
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
    getAdminProducts()
      .then((value) => { if (active) setCatalogue(value) })
      .catch(() => { if (active) setCatalogue([]) })
    return () => { active = false }
  }, [])

  const metricCards = overview ? [
    { label: 'Delivered sales', value: reports ? formatKes(reports.thisMonth.salesValueKes) : reportsLoading ? '…' : 'Unavailable', note: 'This month · delivered orders', to: '/admin/reports' },
    { label: 'Payments collected', value: reports ? formatKes(reports.thisMonth.collectionsKes) : reportsLoading ? '…' : 'Unavailable', note: 'This month · recorded collections', to: '/admin/reports' },
    { label: 'Ready stock', value: formatCount(overview.availableReadyStockUnits), note: `${formatCount(overview.activeProductCount)} active catalogue products`, to: '/admin/products' },
    { label: 'Orders to review', value: formatCount(overview.ordersAwaitingConfirmationCount), note: 'Awaiting confirmation', to: '/admin/orders' },
  ] : []

  return (
    <section className="py-7 sm:py-9">
      <PageContainer>
        <AdminPageHeader
          eyebrow="Slayed By Sharline · Nairobi"
          title="Dashboard overview"
          description="A live view of catalogue health, customer orders and delivered sales."
          action={<div className="flex flex-wrap gap-2">
            <Link to="/admin/reviews" className="inline-flex min-h-10 items-center rounded-lg border border-[#d8c8b6] bg-[#fffdfa] px-4 text-xs font-semibold text-[#49372b] transition-colors hover:bg-[#f2e9de] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b]">
              Review moderation
            </Link>
            <button
              type="button"
              onClick={() => void Promise.all([loadOverview(), loadReports(), loadOrders()])}
              disabled={overviewLoading || reportsLoading || ordersLoading}
              className="min-h-10 rounded-lg border border-[#d8c8b6] bg-[#fffdfa] px-4 text-xs font-semibold text-[#49372b] transition-colors hover:bg-[#f2e9de] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] disabled:opacity-50"
            >
              Refresh overview
            </button>
          </div>}
        />

        {overviewLoading ? (
          <p role="status" className="py-10 text-center text-sm text-mocha">Loading business overview...</p>
        ) : overviewError ? (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-error/30 bg-white/70 p-4 text-sm text-error">
            <span>{overviewError}</span>
            <button type="button" onClick={() => void loadOverview()} className="font-semibold underline">Try again</button>
          </div>
        ) : (
          <>
            <div className="admin-overview-metrics mt-6 grid gap-3 sm:gap-4">
              {metricCards.map((card) => (
                <Link key={card.label} to={card.to} className="group rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-4 shadow-[0_8px_24px_rgba(56,39,31,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#c6a77b] hover:bg-[#f8f3ec] sm:p-5">
                  <span className="text-xs font-medium text-[#806b5b]">{card.label}</span>
                  <span className="mt-2 block font-display text-3xl text-[#38271f]">{card.value}</span>
                  <span className="mt-1 block text-[0.68rem] leading-5 text-[#806b5b]">{card.note}</span>
                </Link>
              ))}
            </div>
            <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_17.5rem]">
              <div className="grid min-w-0 gap-4">
              <section aria-labelledby="sales-trend-heading" className="min-w-0 rounded-2xl border border-[#e1d2c0] bg-[#eee3d5] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-mocha">Delivered order value</p>
                    <h2 id="sales-trend-heading" className="mt-1 font-display text-xl text-brown sm:text-2xl">Earning revenue</h2>
                  </div>
                  <Link to="/admin/reports" className="text-xs font-semibold text-brown underline decoration-sand underline-offset-4">Full reports</Link>
                </div>
                {reportsLoading ? (
                  <p role="status" className="grid min-h-64 place-items-center text-sm text-mocha">Loading sales data...</p>
                ) : reportsError ? (
                  <div role="alert" className="grid min-h-64 place-content-center text-center text-sm text-mocha"><p>{reportsError}</p><button type="button" onClick={() => void loadReports()} className="mt-2 font-semibold text-brown underline">Try again</button></div>
                ) : reports ? <RevenueTrend reports={reports} /> : null}
              </section>
              <RecentOrders orders={orders} products={catalogue} isLoading={ordersLoading} error={ordersError} onRetry={() => void loadOrders()} />
              </div>
              <section aria-labelledby="top-products-heading" className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-6">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#806b5b]">Product performance</p>
                <h2 id="top-products-heading" className="mt-1 font-display text-xl text-brown sm:text-2xl">Top selling products</h2>
                {reportsLoading ? (
                  <p role="status" className="grid min-h-52 place-items-center text-sm text-mocha">Loading product sales...</p>
                ) : reportsError ? (
                  <div role="alert" className="grid min-h-52 place-content-center text-center text-sm text-mocha"><p>{reportsError}</p><button type="button" onClick={() => void loadReports()} className="mt-2 font-semibold text-brown underline">Try again</button></div>
                ) : reports ? <TopProducts reports={reports} catalogue={catalogue} /> : null}
              </section>
            </div>
          </>
        )}
      </PageContainer>
    </section>
  )
}

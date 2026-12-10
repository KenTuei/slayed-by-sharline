import { useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { getAdminReports } from '../services/admin'
import type { AdminReports, AdminPeriodSummary } from '../services/admin'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatCount(value: number) {
  return new Intl.NumberFormat('en-KE').format(value)
}

function compareLabel(current: number, previous: number) {
  if (previous === 0) {
    return current === 0 ? 'No change from the previous period' : 'No sales in the previous period'
  }
  const change = ((current - previous) / previous) * 100
  const roundedChange = Math.round(Math.abs(change))
  return `${change >= 0 ? 'Up' : 'Down'} ${roundedChange}% from the previous period`
}

function PeriodCard({
  label,
  period,
}: {
  label: string
  period: AdminPeriodSummary
}) {
  return (
    <article className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_8px_24px_rgba(56,39,31,0.05)] sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
        {label} sales
      </p>
      <p className="mt-3 font-display text-3xl text-brown">
        {formatKes(period.salesValueKes)}
      </p>
      <p className="mt-2 text-sm text-mocha">
        {compareLabel(period.salesValueKes, period.previousSalesValueKes)}
      </p>
      <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-sand/40 pt-4 text-sm">
        <span className="text-mocha">
          {formatCount(period.deliveredOrderCount)} delivered orders
        </span>
        <span className="font-semibold text-brown">
          {formatKes(period.collectionsKes)} collected
        </span>
      </div>
    </article>
  )
}

function SalesChart({ reports }: { reports: AdminReports }) {
  const width = 760
  const height = 250
  const chartTop = 18
  const chartBottom = 205
  const chartHeight = chartBottom - chartTop
  const maxSales = Math.max(
    1,
    ...reports.dailySales.map((point) => point.salesValueKes),
  )
  const step = width / reports.dailySales.length
  const barWidth = Math.max(3, step * 0.62)
  const labelIndexes = new Set([0, 7, 14, 21, reports.dailySales.length - 1])

  return (
    <section className="admin-surface mt-7 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
            Delivered order value
          </p>
          <h2 className="mt-2 font-display text-2xl text-brown">
            Sales over the last 30 days
          </h2>
        </div>
        <p className="text-xs text-mocha">Daily totals · Nairobi time</p>
      </div>
      <div className="mt-5 overflow-x-auto">
        <svg
          role="img"
          aria-label="Daily sales value for the last 30 days"
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto min-w-[36rem] w-full"
        >
          <line
            x1="0"
            y1={chartBottom}
            x2={width}
            y2={chartBottom}
            stroke="#c6ad91"
            strokeWidth="1"
          />
          {reports.dailySales.map((point, index) => {
            const valueHeight = (point.salesValueKes / maxSales) * chartHeight
            const x = index * step + (step - barWidth) / 2
            const y = chartBottom - valueHeight
            return (
              <g key={point.date}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(valueHeight, 1)}
                  fill="#806750"
                  rx="2"
                >
                  <title>
                    {point.date}: {formatKes(point.salesValueKes)};{' '}
                    {formatCount(point.deliveredOrderCount)} delivered orders
                  </title>
                </rect>
                {labelIndexes.has(index) && (
                  <text
                    x={index * step + step / 2}
                    y="232"
                    fill="#806750"
                    fontSize="11"
                    textAnchor="middle"
                  >
                    {point.date.slice(5)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <details className="mt-2 border-t border-sand/40 pt-4">
        <summary className="cursor-pointer text-sm font-semibold text-brown">
          View daily sales values
        </summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <thead className="border-b border-sand/50 text-xs uppercase tracking-wider text-mocha">
              <tr>
                <th scope="col" className="py-2 pr-4">Date</th>
                <th scope="col" className="py-2 pr-4">Delivered orders</th>
                <th scope="col" className="py-2 text-right">Sales value</th>
              </tr>
            </thead>
            <tbody>
              {reports.dailySales.map((point) => (
                <tr key={point.date} className="border-b border-sand/25">
                  <td className="py-2 pr-4">{point.date}</td>
                  <td className="py-2 pr-4">
                    {formatCount(point.deliveredOrderCount)}
                  </td>
                  <td className="py-2 text-right">
                    {formatKes(point.salesValueKes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}

function SalesList({
  title,
  emptyMessage,
  rows,
}: {
  title: string
  emptyMessage: string
  rows: Array<{ label: string; quantity: number; salesValueKes: number }>
}) {
  return (
    <section className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_8px_24px_rgba(56,39,31,0.05)] sm:p-6">
      <h2 className="font-display text-xl text-brown">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-mocha">{emptyMessage}</p>
      ) : (
        <ol className="mt-4 divide-y divide-sand/30">
          {rows.map((row, index) => (
            <li
              key={row.label}
              className="flex items-start justify-between gap-4 py-3"
            >
              <div className="flex min-w-0 gap-3">
                <span className="text-xs font-semibold text-mocha">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-brown">
                    {row.label}
                  </p>
                  <p className="mt-1 text-xs text-mocha">
                    {formatCount(row.quantity)} sold
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-sm font-medium text-brown">
                {formatKes(row.salesValueKes)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReports | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReports = async () => {
    setIsLoading(true)
    setError('')
    try {
      setReports(await getAdminReports())
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load business reports.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getAdminReports()
      .then((currentReports) => {
        if (active) setReports(currentReports)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'We could not load business reports.',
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
        <AdminPageHeader eyebrow="Business performance" title="Sales & reports" description="Delivered orders count as sales. Collections show confirmed payments separately and do not determine sales value." />

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadReports()}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <p role="status" className="py-16 text-center text-sm text-mocha">
            Loading business reports…
          </p>
        ) : reports ? (
          <>
            <div className="mt-8 grid gap-4 lg:grid-cols-3">
              <PeriodCard label="Today" period={reports.today} />
              <PeriodCard label="This week" period={reports.thisWeek} />
              <PeriodCard label="This month" period={reports.thisMonth} />
            </div>

            <SalesChart reports={reports} />

            <section className="mt-8 grid gap-4 lg:grid-cols-2">
              <SalesList
                title="Best-selling products this month"
                emptyMessage="Delivered product sales will appear here."
                rows={reports.bestSellingProducts.map((product) => ({
                  label: product.productName,
                  quantity: product.quantitySold,
                  salesValueKes: product.salesValueKes,
                }))}
              />
              <SalesList
                title="Best-selling categories this month"
                emptyMessage="Category totals will appear for orders with a captured category snapshot."
                rows={reports.bestSellingCategories.map((category) => ({
                  label: category.categoryName,
                  quantity: category.quantitySold,
                  salesValueKes: category.salesValueKes,
                }))}
              />
            </section>

            <section className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr]">
              <article className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_8px_24px_rgba(56,39,31,0.05)] sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                  Gross profit this month
                </p>
                <p className="mt-3 font-display text-3xl text-brown">
                  {formatKes(reports.grossProfit.grossProfitKes)}
                </p>
                <p className="mt-2 text-sm leading-6 text-mocha">
                  Product sales less captured product costs, for{' '}
                  {formatCount(reports.grossProfit.fullyCostedOrderCount)} fully
                  costed delivered orders. Delivery fees and overheads are not
                  included.
                </p>
                {reports.grossProfit.missingCostOrderCount > 0 && (
                  <p className="mt-3 border-l-2 border-warning pl-3 text-xs leading-5 text-mocha">
                    Cost data is incomplete for{' '}
                    {formatCount(reports.grossProfit.missingCostOrderCount)}{' '}
                    delivered orders; they are excluded from this profit figure.
                  </p>
                )}
              </article>

              <article className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_8px_24px_rgba(56,39,31,0.05)] sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                  Customers this month
                </p>
                <p className="mt-3 font-display text-3xl text-brown">
                  {formatCount(
                    reports.customerActivity.customersWithDeliveredOrders,
                  )}
                </p>
                <p className="mt-2 text-sm text-mocha">
                  Customers with delivered orders
                </p>
                <p className="mt-4 border-t border-sand/40 pt-4 text-sm text-mocha">
                  Repeat customers:{' '}
                  <span className="font-semibold text-brown">
                    {formatCount(reports.customerActivity.repeatCustomers)}
                  </span>
                </p>
              </article>

              <article className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_8px_24px_rgba(56,39,31,0.05)] sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                  Delivered orders by staff
                </p>
                {reports.operatorActivity.length === 0 ? (
                  <p className="mt-4 text-sm text-mocha">
                    Staff delivery activity will appear here.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {reports.operatorActivity.map((operator) => (
                      <li
                        key={operator.operatorName}
                        className="flex justify-between gap-3 text-sm"
                      >
                        <span className="truncate text-brown">
                          {operator.operatorName}
                        </span>
                        <span className="font-semibold text-mocha">
                          {formatCount(operator.deliveredOrderCount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 border-t border-sand/40 pt-3 text-xs text-mocha">
                  Current month · based on recorded delivery transitions
                </p>
              </article>
            </section>
          </>
        ) : (
          <p className="mt-8 border border-sand/50 bg-white/70 p-5 text-sm text-mocha">
            Business reports are unavailable. Try loading them again.
          </p>
        )}
      </PageContainer>
    </section>
  )
}

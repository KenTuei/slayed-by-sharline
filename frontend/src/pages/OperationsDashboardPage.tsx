import { useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { BentoGrid } from '../components/ui/BentoGrid'
import { getOperationsOverview, getOperationsOrders, getOperationsProducts, getOperationsLowStockThreshold } from '../services/operations'
import type { OperationsOverview, OperationsProduct } from '../services/operations'
import type { CustomerOrder } from '../services/cart'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { Link } from 'react-router-dom'

const overviewCards: Array<{
  label: string
  value: keyof OperationsOverview
  description: string
  status: string
}> = [
  {
    label: 'Awaiting confirmation',
    value: 'ordersAwaitingConfirmationCount',
    description: 'Orders ready for an initial review',
    status: 'PENDING_CONFIRMATION',
  },
  {
    label: 'Confirmed',
    value: 'confirmedOrdersCount',
    description: 'Orders waiting to be prepared',
    status: 'CONFIRMED',
  },
  {
    label: 'In preparation',
    value: 'ordersInPreparationCount',
    description: 'Orders being prepared for dispatch',
    status: 'PROCESSING',
  },
  {
    label: 'Ready for dispatch',
    value: 'ordersReadyForDispatchCount',
    description: 'Orders ready to leave for delivery',
    status: 'READY_FOR_DISPATCH',
  },
  {
    label: 'Out for delivery',
    value: 'ordersOutForDeliveryCount',
    description: 'Orders currently with the delivery team',
    status: 'OUT_FOR_DELIVERY',
  },
  {
    label: 'Delivered',
    value: 'deliveredOrdersCount',
    description: 'Orders completed successfully',
    status: 'DELIVERED',
  },
]

function formatCount(value: number) {
  return new Intl.NumberFormat('en-KE').format(value)
}

export function OperationsDashboardPage() {
  const [overview, setOverview] = useState<OperationsOverview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [recentOrders, setRecentOrders] = useState<CustomerOrder[]>([])
  const [stockProducts, setStockProducts] = useState<OperationsProduct[]>([])
  const [lowStockThreshold, setLowStockThreshold] = useState<number | null>(null)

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

  useEffect(() => {
    getOperationsOrders().then(orders => setRecentOrders(orders.slice(0, 5))).catch(() => undefined)
    getOperationsProducts().then(setStockProducts).catch(() => undefined)
    getOperationsLowStockThreshold().then(setLowStockThreshold).catch(() => undefined)
  }, [])

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <AdminPageHeader eyebrow="Daily fulfilment" title="Operations overview" description="A live view of customer orders through the fulfilment queue." />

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
          <>
          <BentoGrid featured className="mt-8">
            {overviewCards.map((card) => (
              <Link to={`/operations/orders?status=${card.status}`}
                key={card.value}
                className="block rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-[#c6a77b] sm:p-6"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-mocha">
                  {card.label}
                </p>
                <p className="mt-3 font-display text-3xl text-brown">
                  {formatCount(overview[card.value])}
                </p>
                <p className="mt-2 text-sm text-mocha">{card.description}</p>
              </Link>
            ))}
          </BentoGrid>
          <div className="mt-7 grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
            <section className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-xl">Recent orders</h2><Link to="/operations/orders" className="text-sm font-semibold underline">All orders</Link></div><div className="mt-3 divide-y divide-[#eee5dc]">{recentOrders.map(order=><Link key={order.orderReference} to={`/operations/orders?search=${encodeURIComponent(order.orderReference)}`} className="flex flex-wrap justify-between gap-3 py-3 text-sm"><span><strong>{order.orderReference}</strong><span className="ml-2 text-[#806b5b]">{order.customerName}</span></span><span>{order.status.replaceAll('_',' ')}</span></Link>)}{recentOrders.length===0&&<p className="py-5 text-sm text-[#806b5b]">No order records are available.</p>}</div></section>
            <section className="rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-xl">Inventory attention</h2><Link to="/operations/products" className="text-sm font-semibold underline">Products & stock</Link></div><div className="mt-3 space-y-2">{stockProducts.filter(product=>product.totalAvailableStock===0).slice(0,4).map(product=><div key={product.id} className="flex items-center justify-between gap-3 border-b border-[#eee5dc] py-2 text-sm"><span>{product.name}</span><span className="font-semibold text-red-800">Out of stock</span></div>)}{lowStockThreshold!==null&&stockProducts.filter(product=>product.totalAvailableStock>0&&product.totalAvailableStock<=lowStockThreshold).slice(0,4).map(product=><div key={product.id} className="flex items-center justify-between gap-3 border-b border-[#eee5dc] py-2 text-sm"><span>{product.name}</span><span className="font-semibold text-amber-900">{product.totalAvailableStock} left</span></div>)}{lowStockThreshold!==null&&stockProducts.filter(product=>product.totalAvailableStock<=lowStockThreshold).length===0&&<p className="py-5 text-sm text-[#806b5b]">No products meet the current low-stock threshold ({lowStockThreshold}).</p>}</div></section>
          </div>
          </>
        ) : (
          <p className="mt-8 border border-sand/50 bg-white/60 p-5 text-sm text-mocha">
            The fulfilment overview is unavailable. Try loading it again.
          </p>
        )}
      </PageContainer>
    </section>
  )
}

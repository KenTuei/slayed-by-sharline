import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CustomerProductCard } from '../components/customer/CustomerProductCard'
import { PageContainer } from '../components/common/PageContainer'
import { useAuth } from '../hooks/useAuth'
import { usePromotionRevalidation } from '../hooks/usePromotionRevalidation'
import { getProducts } from '../services/catalogue'
import type { ProductSummaryResponse } from '../services/catalogue'
import { getCustomerOrders } from '../services/cart'
import type { CustomerOrder } from '../services/cart'
import { getWishlist } from '../services/customer'
import { requestEmailVerification } from '../services/auth'

const orderStatusLabels: Record<CustomerOrder['status'], string> = {
  PENDING_CONFIRMATION: 'Awaiting confirmation', CONFIRMED: 'Confirmed', PROCESSING: 'Being prepared',
  READY_FOR_DISPATCH: 'Ready for dispatch', OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
}

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 2 }).format(amount)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(new Date(value))
}

export function CustomerDashboardPage() {
  const { user } = useAuth()
  const [featured, setFeatured] = useState<ProductSummaryResponse[]>([])
  const [arrivals, setArrivals] = useState<ProductSummaryResponse[]>([])
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [wishlisted, setWishlisted] = useState<string[]>([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [productError, setProductError] = useState('')
  const [ordersError, setOrdersError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [verificationMessage, setVerificationMessage] = useState('')
  const [verificationError, setVerificationError] = useState('')
  const [verificationBusy, setVerificationBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      getProducts(undefined, { featured: true, sort: 'newest' }, controller.signal),
      getProducts(undefined, { newArrival: true, sort: 'newest' }, controller.signal),
      getWishlist(),
    ]).then(([featuredPage, arrivalPage, saved]) => {
      if (controller.signal.aborted) return
      setFeatured(featuredPage.content.slice(0, 4))
      const featuredIds = new Set(featuredPage.content.slice(0, 4).map((product) => product.id))
      setArrivals(arrivalPage.content.filter((product) => !featuredIds.has(product.id)).slice(0, 4))
      setWishlisted(saved.map((entry) => entry.productId))
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setProductError(error instanceof Error ? error.message : 'We could not load the collection.')
    }).finally(() => { if (!controller.signal.aborted) setProductsLoading(false) })
    return () => controller.abort()
  }, [retryCount])

  useEffect(() => {
    let active = true
    getCustomerOrders().then((items) => { if (active) setOrders(items) })
      .catch((error: unknown) => { if (active) setOrdersError(error instanceof Error ? error.message : 'Your recent orders could not load.') })
      .finally(() => { if (active) setOrdersLoading(false) })
    return () => { active = false }
  }, [])

  const products = useMemo(() => [...featured, ...arrivals], [featured, arrivals])
  usePromotionRevalidation(products.map((product) => product.promotionRevalidateAfterMs), () => { setProductsLoading(true); setProductError(''); setRetryCount((count) => count + 1) }, !productsLoading && products.length > 0)
  const recentOrders = orders.slice(0, 3)
  const spotlight = featured[0] ?? arrivals[0]
  const firstName = user?.fullName.trim().split(/\s+/)[0]

  const wishlistChanged = (productId: string, saved: boolean) => setWishlisted((current) => saved ? [...new Set([...current, productId])] : current.filter((id) => id !== productId))

  return (
    <section className="py-8 sm:py-10">
      <PageContainer>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-[#806b5b]">Slayed By Sharline · Your edit</p><h2 className="mt-2 font-display text-3xl text-[#38271f] sm:text-4xl">Welcome back{firstName ? `, ${firstName}` : ''}.</h2></div>
          <span className="hidden text-sm text-[#806b5b] sm:block">Fashion that fits your lifestyle.</span>
        </div>
        {user?.emailVerified !== true && <section className="mb-6 rounded-xl border border-[#e2cda8] bg-[#fffaf0] p-4 sm:flex sm:items-center sm:justify-between sm:gap-4"><div><p className="font-semibold text-[#49372b]">Email verification pending</p><p className="mt-1 text-sm text-[#806b5b]">Verify {user?.email} before placing an order. You can keep browsing and using your account.</p>{verificationMessage&&<p role="status" className="mt-2 text-sm text-emerald-800">{verificationMessage}</p>}{verificationError&&<p role="alert" className="mt-2 text-sm text-red-800">{verificationError}</p>}</div><button type="button" disabled={verificationBusy} onClick={()=>{setVerificationBusy(true);setVerificationError('');setVerificationMessage('');requestEmailVerification().then(()=>setVerificationMessage('If email delivery is configured, a fresh verification link has been sent.')).catch((error:unknown)=>setVerificationError(error instanceof Error?error.message:'We could not send the verification email.')).finally(()=>setVerificationBusy(false))}} className="mt-3 min-h-10 shrink-0 rounded-full bg-[#38271f] px-4 text-sm font-semibold text-[#f8f2e9] disabled:opacity-50 sm:mt-0">{verificationBusy?'Sending…':'Resend verification email'}</button></section>}

        <section className="relative isolate min-h-[19rem] overflow-hidden rounded-2xl border border-[#e7d9ca] bg-[#eee3d5] sm:min-h-[23rem]" aria-label="Shop the SBS collection">
          {spotlight?.primaryImage && <img src={spotlight.primaryImage.location} alt={spotlight.primaryImage.altText} className="absolute inset-0 -z-10 h-full w-full object-cover" />}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#f7f0e6]/95 via-[#f7f0e6]/80 to-[#f7f0e6]/10" />
          <div className="flex min-h-[19rem] max-w-2xl flex-col justify-center p-6 sm:min-h-[23rem] sm:p-10 lg:p-12">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.24em] text-[#806b5b]">The collection, considered</p>
            <h3 className="mt-3 max-w-xl font-display text-4xl leading-[1.02] text-[#38271f] sm:text-5xl">A little something for your next chapter.</h3>
            <p className="mt-4 max-w-md text-sm leading-6 text-[#665449]">Explore shoes and handbags chosen for everyday ease, with Nairobi delivery information confirmed before your order is finalised.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/shop" className="inline-flex min-h-11 items-center rounded-full bg-[#38271f] px-6 text-sm font-semibold text-[#f8f2e9] hover:bg-[#5e4838]">Browse the collection <span className="ml-2" aria-hidden="true">→</span></Link>
              <Link to="/new-arrivals" className="inline-flex min-h-11 items-center rounded-full border border-[#806b5b] bg-[#fffdf9]/60 px-6 text-sm font-semibold text-[#49372b] hover:bg-white">See new arrivals</Link>
            </div>
          </div>
        </section>

        <nav aria-label="Shopping shortcuts" className="my-7 grid grid-cols-2 divide-x divide-[#dfd1c2] overflow-hidden rounded-xl border border-[#e7d9ca] bg-[#fffdf9] sm:grid-cols-4">
          {[
            ['Shop all', '/shop', 'Shoes & handbags'], ['New arrivals', '/new-arrivals', 'Freshly added'], ['My cart', '/cart', 'Review your bag'], ['Personal Orders', '/personal-orders', 'Send an enquiry'],
          ].map(([label, to, detail]) => <Link key={label} to={to} className="group min-h-20 p-4 transition-colors hover:bg-[#f7f0e7] sm:p-5"><span className="block text-sm font-semibold text-[#49372b] group-hover:text-[#38271f]">{label} <span aria-hidden="true">↗</span></span><span className="mt-1 block text-xs text-[#806b5b]">{detail}</span></Link>)}
        </nav>

        {productError && <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#e7d9ca] bg-white p-4 text-sm text-[#665449]"><span>{productError}</span><button type="button" onClick={() => { setProductsLoading(true); setProductError(''); setRetryCount((count) => count + 1) }} className="font-semibold underline">Try again</button></div>}

        <ProductSection title="Chosen for you" eyebrow="The SBS edit" products={featured} loading={productsLoading} empty="Our featured selection is being prepared." wishlisted={wishlisted} onWishlistChanged={wishlistChanged} />
        <ProductSection title="Just arrived" eyebrow="Fresh from the collection" products={arrivals} loading={productsLoading} empty="New arrivals will appear here as they join the collection." wishlisted={wishlisted} onWishlistChanged={wishlistChanged} />

        <section className="mt-10 border-t border-[#e5d8c8] pt-7" aria-labelledby="customer-recent-orders">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-[#806b5b]">Your orders</p><h3 id="customer-recent-orders" className="mt-1 font-display text-2xl text-[#38271f]">A quick order update</h3></div><Link to="/account/orders" className="text-sm font-semibold text-[#604735] underline decoration-[#c6a77b] underline-offset-4">All orders</Link></div>
          {ordersError && <p role="status" className="mt-4 text-sm text-error">{ordersError}</p>}
          {ordersLoading ? <p role="status" className="py-8 text-sm text-[#806b5b]">Loading your recent orders…</p> : recentOrders.length === 0 ? <div className="mt-4 rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5"><p className="font-display text-xl text-[#38271f]">Your next favourite is waiting.</p><p className="mt-1 text-sm text-[#806b5b]">Placed orders and their progress will appear here.</p></div> : <div className="mt-4 divide-y divide-[#e7d9ca] rounded-xl border border-[#e7d9ca] bg-[#fffdf9] px-4 sm:px-6">{recentOrders.map((order) => <Link key={order.orderReference} to="/account/orders" className="flex flex-wrap items-center justify-between gap-4 py-4"><span><span className="block text-sm font-semibold text-[#49372b]">Order {order.orderReference}</span><span className="mt-1 block text-xs text-[#806b5b]">{formatDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}</span></span><span className="rounded-full border border-[#d8c8b6] bg-[#f7f0e7] px-3 py-1.5 text-xs font-semibold text-[#604735]">{orderStatusLabels[order.status]}</span><span className="text-sm font-semibold text-[#38271f]">{formatKes(order.itemSubtotalKes)}</span></Link>)}</div>}
        </section>
      </PageContainer>
    </section>
  )
}

function ProductSection({
  title, eyebrow, products, loading, empty, wishlisted, onWishlistChanged,
}: {
  title: string
  eyebrow: string
  products: ProductSummaryResponse[]
  loading: boolean
  empty: string
  wishlisted: string[]
  onWishlistChanged: (productId: string, saved: boolean) => void
}) {
  const headingId = `customer-products-${title.toLowerCase().replaceAll(' ', '-')}`
  return (
    <section className="mt-9" aria-labelledby={headingId}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-[#806b5b]">{eyebrow}</p><h3 id={headingId} className="mt-1 font-display text-2xl text-[#38271f] sm:text-3xl">{title}</h3></div><Link to={title === 'Just arrived' ? '/new-arrivals' : '/shop'} className="text-sm font-semibold text-[#604735] underline decoration-[#c6a77b] underline-offset-4">View more</Link></div>
      {loading ? <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">{[0,1,2,3].map((item) => <div key={item} aria-hidden="true" className="animate-pulse"><div className="aspect-[4/5] bg-[#eee5da]"/><div className="mt-3 h-3 w-1/3 bg-[#e7d9ca]"/><div className="mt-2 h-5 w-4/5 bg-[#e7d9ca]"/></div>)}</div> : products.length === 0 ? <div className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-6 text-sm text-[#806b5b]">{empty}</div> : <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">{products.map((product) => <CustomerProductCard key={product.id} product={product} initialWishlisted={wishlisted.includes(product.id)} onWishlistChanged={onWishlistChanged}/>)}</div>}
    </section>
  )
}

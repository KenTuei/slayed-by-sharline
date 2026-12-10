import { useEffect, useState, type FormEvent } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { createOperationsOffer, getOperationsOffers, getOperationsProducts, setOperationsOfferActive, type OperationsOffer, type OperationsProduct } from '../services/operations'

export function OperationsOffersPage() {
  const [offers, setOffers] = useState<OperationsOffer[]>([])
  const [products, setProducts] = useState<OperationsProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')
  const [selectedVariantId, setSelectedVariantId] = useState('')
  const targetProductId = selectedProductId || products[0]?.id || ''
  useEffect(() => {
    Promise.all([getOperationsOffers(), getOperationsProducts()])
      .then(([nextOffers, nextProducts]) => { setOffers(nextOffers); setProducts(nextProducts) })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Pricing data could not be loaded.'))
      .finally(() => setLoading(false))
  }, [])
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const variantId = String(data.get('variantId') || '')
    setBusy(true); setError(''); setNotice('')
    try {
      const offer = await createOperationsOffer({ name: String(data.get('name')), discountType: String(data.get('discountType')) as 'PERCENT' | 'FIXED', discountValue: Number(data.get('discountValue')), productId: String(data.get('productId')), variantId: variantId || null, startsAt: new Date(String(data.get('startsAt'))).toISOString(), endsAt: new Date(String(data.get('endsAt'))).toISOString() })
      setOffers(current => [offer, ...current]); form.reset(); setNotice('Offer saved. Customer catalogue, cart and order totals will use the promotion during its active period.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Offer could not be saved.') }
    finally { setBusy(false) }
  }
  const toggle = async (offer: OperationsOffer) => {
    setBusy(true); setError('')
    try { const updated = await setOperationsOfferActive(offer.id, !offer.active); setOffers(current => current.map(item => item.id === offer.id ? updated : item)) }
    catch (e) { setError(e instanceof Error ? e.message : 'Offer could not be updated.') }
    finally { setBusy(false) }
  }
  return <section className="py-8 sm:px-5 sm:py-10"><PageContainer>
    <AdminPageHeader eyebrow="Selling" title="Pricing & offers" description="Update variant selling prices in Products & Stock. Create time-bound, non-stacking product or variant promotions." />
    {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
    {notice && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
    <form onSubmit={event => void submit(event)} className="mt-6 grid gap-4 rounded-xl border border-[#e6d9d1] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
      <label className="text-sm">Offer name<input name="name" required maxLength={120} className="mt-1 min-h-10 w-full rounded border px-3" /></label>
      <label className="text-sm">Product<select name="productId" required value={targetProductId} onChange={event => { setSelectedProductId(event.target.value); setSelectedVariantId('') }} className="mt-1 min-h-10 w-full rounded border px-3">{products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="text-sm">Variant (optional)<select name="variantId" value={selectedVariantId} onChange={event => setSelectedVariantId(event.target.value)} className="mt-1 min-h-10 w-full rounded border px-3"><option value="">All variants</option>{products.find(p => p.id === targetProductId)?.variants.map(v => <option key={v.id} value={v.id}>{v.sizeLabel || v.colorName || v.sku} · {v.sku}</option>)}</select></label>
      <label className="text-sm">Discount type<select name="discountType" className="mt-1 min-h-10 w-full rounded border px-3"><option value="PERCENT">Percentage</option><option value="FIXED">Fixed KES per item</option></select></label>
      <label className="text-sm">Discount value<input name="discountValue" type="number" min="0.01" step="0.01" required className="mt-1 min-h-10 w-full rounded border px-3" /></label>
      <label className="text-sm">Starts<input name="startsAt" type="datetime-local" required className="mt-1 min-h-10 w-full rounded border px-3" /></label>
      <label className="text-sm">Ends<input name="endsAt" type="datetime-local" required className="mt-1 min-h-10 w-full rounded border px-3" /></label>
      <div className="flex items-end"><button disabled={busy || products.length === 0} className="min-h-10 rounded-lg bg-[#38271f] px-5 text-sm font-semibold text-white disabled:opacity-50">Create offer</button></div>
      <p className="text-xs leading-5 text-[#806b5b] sm:col-span-2 lg:col-span-4">Only one active promotion may apply to an item at a time. Supplier costs are not available here.</p>
    </form>
    <h2 className="mt-9 font-display text-xl">Promotions</h2>
    {loading ? <p role="status" className="py-8">Loading promotions…</p> : offers.length === 0 ? <p className="mt-4 rounded-lg border border-[#e6d9d1] bg-white p-6 text-sm text-[#806b5b]">No promotions have been created.</p> : <div className="mt-4 space-y-3">{offers.map(offer => {
      const product = products.find(p => p.id === offer.productId)
      const targets = offer.variantId ? product?.variants.filter(v => v.id === offer.variantId) ?? [] : product?.variants.filter(v => v.active) ?? []
      return <article key={offer.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e6d9d1] bg-white p-4"><div><h3 className="font-semibold">{offer.name}</h3><p className="mt-1 text-sm text-[#806b5b]">{offer.productName}{offer.sku ? ` · ${offer.sku}` : ''} · {offer.discountType === 'PERCENT' ? `${offer.discountValue}%` : `KES ${offer.discountValue}`} · {new Date(offer.startsAt).toLocaleString()} – {new Date(offer.endsAt).toLocaleString()}</p><p className="mt-1 text-xs text-[#806b5b]">{offer.state} · created by {offer.createdBy}</p>{targets.map(v => {const discount=offer.discountType==='PERCENT'?v.priceKes*offer.discountValue/100:offer.discountValue;return <p key={v.id} className="mt-1 text-xs">{v.sku}: KES {v.priceKes.toFixed(2)} → KES {Math.max(.01,v.priceKes-discount).toFixed(2)}</p>})}</div><button disabled={busy || offer.state === 'EXPIRED'} onClick={() => void toggle(offer)} className="rounded-lg border border-[#c6a77b] px-3 py-2 text-sm">{offer.active ? 'Deactivate' : 'Activate'}</button></article>
    })}</div>}
  </PageContainer></section>
}

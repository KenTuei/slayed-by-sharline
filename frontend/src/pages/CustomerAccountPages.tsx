import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { CustomerProductCard } from '../components/customer/CustomerProductCard'
import { useWishlist } from '../contexts/wishlist-context'
import { useAuth } from '../hooks/useAuth'
import { getProduct } from '../services/catalogue'
import type { ProductSummaryResponse } from '../services/catalogue'
import {
  createAddress, deleteAddress, getAddresses, getCustomerReviews, getEligibleReviews,
  getWishlist, submitCustomerReview, updateAddress,
} from '../services/customer'
import type {
  CustomerAddress, CustomerAddressInput, CustomerReview, CustomerWishlistItem, EligibleReview,
} from '../services/customer'
import { GoogleIdentityButton } from '../components/auth/GoogleIdentityButton'
import { linkGoogle } from '../services/auth'
import { loadWishlistProducts } from '../services/wishlist-products'

async function fetchWishlistProducts() {
  const saved = await getWishlist()
  return loadWishlistProducts(saved, async (item) => {
    const detail = await getProduct(item.productSlug, new AbortController().signal)
    return detail.product
  })
}

function AccountPageHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header className="mb-7 border-b border-[#e5d8c8] pb-5"><p className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-[#806b5b]">{eyebrow}</p><h2 className="mt-2 font-display text-3xl text-[#38271f] sm:text-4xl">{title}</h2><p className="mt-2 text-sm leading-6 text-[#806b5b]">{description}</p></header>
}

export function CustomerProfilePage() {
  const { user } = useAuth()
  return <section className="py-8 sm:py-10"><PageContainer><AccountPageHeader eyebrow="My account" title="My profile" description="The account details associated with your Slayed By Sharline sign-in."/><div className="max-w-2xl rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5 sm:p-7"><dl className="divide-y divide-[#eee4d9]"><div className="py-4 first:pt-0"><dt className="text-xs uppercase tracking-[0.12em] text-[#806b5b]">Full name</dt><dd className="mt-1 text-base font-semibold text-[#38271f]">{user?.fullName ?? 'Unavailable'}</dd></div><div className="py-4 last:pb-0"><dt className="text-xs uppercase tracking-[0.12em] text-[#806b5b]">Email address</dt><dd className="mt-1 break-all text-base font-semibold text-[#38271f]">{user?.email ?? 'Unavailable'}</dd></div></dl><Link to="/account/security" className="mt-6 inline-flex min-h-10 items-center border-b border-[#c6a77b] text-sm font-semibold text-[#604735]">Change password <span className="ml-2" aria-hidden="true">→</span></Link><GoogleAccountLink/></div></PageContainer></section>
}

function GoogleAccountLink(){const[notice,setNotice]=useState('');const[error,setError]=useState('');const[busy,setBusy]=useState(false);const credential=async(value:string)=>{setBusy(true);setError('');setNotice('');try{await linkGoogle(value);setNotice('Google is now linked to this SBS account.')}catch(failure:unknown){setError(failure instanceof Error?failure.message:'Google could not be linked.')}finally{setBusy(false)}};return <div className="mt-7 border-t border-[#eee4d9] pt-5"><h3 className="text-sm font-semibold text-[#49372b]">Link Google sign-in</h3><p className="mt-1 text-sm text-[#806b5b]">Sign in to this SBS account first, then link a verified Google identity using the same email address.</p><div className="mt-3"><GoogleIdentityButton onCredential={(value)=>void credential(value)} onError={setError} disabled={busy}/></div>{notice&&<p role="status" className="mt-2 text-sm text-emerald-800">{notice}</p>}{error&&<p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}</div>}

const blankAddress: CustomerAddressInput = { label: '', customerPhone: '', streetAddress: '', areaEstate: '', buildingOrLandmark: '', isDefault: false }

export function CustomerAddressesPage() {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([])
  const [form, setForm] = useState<CustomerAddressInput>(blankAddress)
  const [editing, setEditing] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const reload = async () => { try { setAddresses(await getAddresses()); setError('') } catch (failure) { setError(failure instanceof Error ? failure.message : 'Saved addresses could not load.') } finally { setLoading(false) } }
  useEffect(() => {
    let active = true
    getAddresses().then((result) => { if (active) { setAddresses(result); setError('') } })
      .catch((failure: unknown) => { if (active) setError(failure instanceof Error ? failure.message : 'Saved addresses could not load.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try {
      if (editing) await updateAddress(editing, form)
      else await createAddress(form)
      setForm(blankAddress); setEditing(null); setNotice('Your delivery address has been saved.'); await reload()
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Address could not be saved.') } finally { setBusy(false) }
  }
  const edit = (address: CustomerAddress) => { setEditing(address.id); setForm({ label: address.label, customerPhone: address.customerPhone, streetAddress: address.streetAddress, areaEstate: address.areaEstate, buildingOrLandmark: address.buildingOrLandmark, isDefault: address.isDefault }); setNotice('') }
  const remove = async (address: CustomerAddress) => { if (!window.confirm(`Remove the ${address.label} delivery address?`)) return; setError(''); try { await deleteAddress(address.id); await reload() } catch (failure) { setError(failure instanceof Error ? failure.message : 'Address could not be removed.') } }
  const inputClass = 'mt-1 w-full rounded-lg border border-[#d8c8b6] bg-[#fffdf9] px-3 py-2.5 text-sm text-[#38271f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b]'
  return <section className="py-8 sm:py-10"><PageContainer><AccountPageHeader eyebrow="My account" title="My addresses" description="Keep your Nairobi delivery details ready for your next order."/>{error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
    <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]"><form onSubmit={(event) => void save(event)} className="order-2 rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5 lg:order-1"><h3 className="font-display text-xl text-[#38271f]">{editing ? 'Edit address' : 'Add a delivery address'}</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">{([['label','Address label',60],['customerPhone','Phone',30],['streetAddress','Street address',200],['areaEstate','Area or estate',120],['buildingOrLandmark','Building or landmark',160]] as const).map(([key,label,maxLength])=><label key={key} className={`text-xs font-semibold text-[#665449] ${key==='buildingOrLandmark'?'sm:col-span-2':''}`}>{label}<input required type="text" maxLength={maxLength} value={form[key]} onChange={(event)=>setForm((current)=>({...current,[key]:event.currentTarget.value}))} className={inputClass}/></label>)}</div><label className="mt-4 flex items-center gap-2 text-sm text-[#604735]"><input type="checkbox" checked={form.isDefault} onChange={(event)=>setForm((current)=>({...current,isDefault:event.currentTarget.checked}))}/>Make this my default address</label><div className="mt-5 flex flex-wrap gap-3"><button disabled={busy} className="min-h-10 rounded-full bg-[#38271f] px-5 text-sm font-semibold text-[#f8f2e9] disabled:opacity-50">{busy ? 'Saving…' : editing ? 'Save changes' : 'Save address'}</button>{editing && <button type="button" onClick={()=>{setEditing(null);setForm(blankAddress)}} className="min-h-10 rounded-full border border-[#c9b8a5] px-5 text-sm font-semibold">Cancel</button>}</div></form>
      <div className="order-1 space-y-3 lg:order-2">{loading ? <p role="status" className="py-8 text-sm text-[#806b5b]">Loading saved addresses…</p> : addresses.length===0 ? <div className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5"><p className="font-display text-xl text-[#38271f]">No saved addresses yet</p><p className="mt-2 text-sm leading-6 text-[#806b5b]">Add a delivery address here for easier checkout. Delivery availability and final fees are confirmed before an order is finalised.</p></div> : addresses.map((address)=><article key={address.id} className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-[#38271f]">{address.label}{address.isDefault && <span className="ml-2 rounded-full bg-[#f2e8d9] px-2 py-1 text-[0.6rem] uppercase text-[#684c31]">Default</span>}</h3><p className="mt-2 text-sm leading-6 text-[#665449]">{address.customerPhone}<br/>{address.streetAddress}<br/>{address.areaEstate}<br/>{address.buildingOrLandmark}</p></div><div className="flex shrink-0 gap-3 text-xs font-semibold"><button onClick={()=>edit(address)} className="underline">Edit</button><button onClick={()=>void remove(address)} className="text-red-800 underline">Remove</button></div></div></article>)}</div>
    </div></PageContainer></section>
}

export function CustomerWishlistPage() {
  const { isLoading: wishlistLoading, toggleProduct } = useWishlist()
  const [products, setProducts] = useState<ProductSummaryResponse[]>([])
  const [unavailable, setUnavailable] = useState<CustomerWishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState<string | null>(null)
  const load = async () => {
    setError('')
    try {
      const result = await fetchWishlistProducts()
      setProducts(result.products)
      setUnavailable(result.unavailable)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Your wishlist could not load.')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    let active = true
    fetchWishlistProducts()
      .then((result) => {
        if (active) {
          setProducts(result.products)
          setUnavailable(result.unavailable)
        }
      })
      .catch((failure: unknown) => {
        if (active) setError(failure instanceof Error ? failure.message : 'Your wishlist could not load.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const removeUnavailable = async (item: CustomerWishlistItem) => {
    setRemovingId(item.productId)
    setError('')
    try {
      await toggleProduct(item.productId)
      setUnavailable((current) => current.filter((saved) => saved.productId !== item.productId))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'This saved item could not be removed.')
    } finally {
      setRemovingId(null)
    }
  }
  const handleProductWishlistChanged = (productId: string, saved: boolean) => {
    if (!saved) setProducts((current) => current.filter((product) => product.id !== productId))
  }
  const hasSavedItems = products.length > 0 || unavailable.length > 0
  return <section className="py-8 sm:py-10"><PageContainer><AccountPageHeader eyebrow="My shop" title="My wishlist" description="The shoes and handbags you have saved for later."/>{error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error} <button onClick={()=>{setLoading(true);void load()}} className="ml-2 font-semibold underline">Try again</button></p>}{loading ? <p role="status" className="py-10 text-sm text-[#806b5b]">Loading your saved pieces…</p> : !hasSavedItems ? <div className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-7 text-center"><p className="font-display text-2xl text-[#38271f]">Keep the pieces you love close.</p><p className="mt-2 text-sm text-[#806b5b]">Tap the heart on a product to save it here.</p><Link to="/shop" className="mt-5 inline-flex min-h-10 items-center rounded-full bg-[#38271f] px-5 text-sm font-semibold text-[#f8f2e9]">Explore the collection</Link></div> : <>{products.length > 0 && <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">{products.map((product)=><CustomerProductCard key={product.id} product={product} onWishlistChanged={handleProductWishlistChanged}/>)}</div>}{unavailable.length > 0 && <section className="mt-8 rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5" aria-labelledby="unavailable-wishlist-items"><h3 id="unavailable-wishlist-items" className="font-display text-xl text-[#38271f]">Saved items that could not be loaded</h3><p className="mt-1 text-sm leading-6 text-[#806b5b]">These catalogue items may no longer be available. You can remove them from your saved list.</p><ul className="mt-3 divide-y divide-[#eee4d9]">{unavailable.map((item) => <li key={item.productId} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="text-sm font-medium text-[#49372b]">{item.productName}</span><button type="button" disabled={wishlistLoading || removingId === item.productId} onClick={() => void removeUnavailable(item)} className="text-sm font-semibold text-[#604735] underline disabled:cursor-wait disabled:opacity-50">{removingId === item.productId ? 'Removing…' : 'Remove saved item'}</button></li>)}</ul></section>}</>}</PageContainer></section>
}

export function CustomerReviewsPage() {
  const [eligible, setEligible] = useState<EligibleReview[]>([])
  const [reviews, setReviews] = useState<CustomerReview[]>([])
  const [selected, setSelected] = useState('')
  const [rating, setRating] = useState('5')
  const [title, setTitle] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const reload = async () => { try { const [canReview, mine] = await Promise.all([getEligibleReviews(), getCustomerReviews()]); setEligible(canReview); setReviews(mine); setSelected((current)=>canReview.some((item)=>`${item.orderReference}:${item.productId}`===current)?current:canReview[0]?`${canReview[0].orderReference}:${canReview[0].productId}`:'') } catch (failure) { setError(failure instanceof Error ? failure.message : 'Reviews could not load.') } finally { setLoading(false) } }
  useEffect(() => {
    let active = true
    Promise.all([getEligibleReviews(), getCustomerReviews()]).then(([canReview, mine]) => {
      if (!active) return
      setEligible(canReview); setReviews(mine)
      setSelected(canReview[0] ? `${canReview[0].orderReference}:${canReview[0].productId}` : '')
    }).catch((failure: unknown) => { if (active) setError(failure instanceof Error ? failure.message : 'Reviews could not load.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const selectedReview = eligible.find((item)=>`${item.orderReference}:${item.productId}`===selected)
  const submit = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!selectedReview) return; setBusy(true); setError(''); setNotice(''); try { await submitCustomerReview({ orderReference:selectedReview.orderReference, productId:selectedReview.productId, rating:Number(rating), title, reviewText }); setTitle(''); setReviewText(''); setNotice('Thank you. Your review has been submitted for moderation.'); await reload() } catch (failure) { setError(failure instanceof Error ? failure.message : 'Your review could not be submitted.') } finally { setBusy(false) } }
  return <section className="py-8 sm:py-10"><PageContainer><AccountPageHeader eyebrow="My services" title="My reviews" description="Share feedback on products from orders marked as delivered. Reviews are checked before publication."/>{error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}{loading ? <p role="status" className="py-8 text-sm text-[#806b5b]">Loading your reviews…</p> : <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]"><div>{eligible.length>0 ? <form onSubmit={(event)=>void submit(event)} className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5"><h3 className="font-display text-xl text-[#38271f]">Review a delivered purchase</h3><label className="mt-4 block text-xs font-semibold text-[#665449]">Product and order<select value={selected} onChange={(event)=>setSelected(event.currentTarget.value)} className="mt-1 w-full rounded-lg border border-[#d8c8b6] bg-white px-3 py-2.5 text-sm">{eligible.map((item)=><option key={`${item.orderReference}:${item.productId}`} value={`${item.orderReference}:${item.productId}`}>{item.productName} · {item.orderReference}</option>)}</select></label><label className="mt-4 block text-xs font-semibold text-[#665449]">Rating<select value={rating} onChange={(event)=>setRating(event.currentTarget.value)} className="mt-1 w-full rounded-lg border border-[#d8c8b6] bg-white px-3 py-2.5 text-sm">{[5,4,3,2,1].map((value)=><option key={value} value={value}>{value} {value===1?'star':'stars'}</option>)}</select></label><label className="mt-4 block text-xs font-semibold text-[#665449]">Review title<input required maxLength={120} value={title} onChange={(event)=>setTitle(event.currentTarget.value)} className="mt-1 w-full rounded-lg border border-[#d8c8b6] bg-white px-3 py-2.5 text-sm"/></label><label className="mt-4 block text-xs font-semibold text-[#665449]">Your review<textarea required maxLength={2000} rows={4} value={reviewText} onChange={(event)=>setReviewText(event.currentTarget.value)} className="mt-1 w-full rounded-lg border border-[#d8c8b6] bg-white px-3 py-2.5 text-sm"/></label><button disabled={busy||!selectedReview} className="mt-5 min-h-10 rounded-full bg-[#38271f] px-5 text-sm font-semibold text-[#f8f2e9] disabled:opacity-50">{busy?'Submitting…':'Submit review'}</button></form> : <div className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5"><h3 className="font-display text-xl text-[#38271f]">No eligible purchases to review yet</h3><p className="mt-2 text-sm leading-6 text-[#806b5b]">Products become available to review after an order is marked delivered.</p></div>}</div><div className="space-y-3">{reviews.length===0 ? <p className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-5 text-sm text-[#806b5b]">Reviews you submit will appear here with their moderation status.</p> : reviews.map((review)=><article key={review.id} className="rounded-xl border border-[#e7d9ca] bg-[#fffdf9] p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-display text-lg text-[#38271f]">{review.productName}</h3><span className="rounded-full bg-[#f2e8d9] px-2 py-1 text-[0.62rem] font-semibold uppercase text-[#684c31]">{review.moderationStatus.toLowerCase()}</span></div><p className="mt-1 text-sm text-[#9b702c]" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</p><p className="mt-2 text-sm font-semibold text-[#49372b]">{review.title}</p><p className="mt-1 text-sm leading-6 text-[#665449]">{review.reviewText}</p><p className="mt-2 text-xs text-[#806b5b]">Order {review.orderReference}</p></article>)}</div></div>}</PageContainer></section>
}

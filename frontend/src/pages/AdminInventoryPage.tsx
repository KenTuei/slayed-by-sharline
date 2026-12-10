import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { getAdminProducts, getLowStockThreshold } from '../services/admin'
import type { AdminProduct } from '../services/admin'
import { getAdminProductCollections } from '../services/admin-product-display'

function formatKes(amount: number | null) {
  return amount === null ? 'Price not set' : new Intl.NumberFormat('en-KE', {
    style: 'currency', currency: 'KES', maximumFractionDigits: 2,
  }).format(amount)
}

export function AdminInventoryPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [threshold, setThreshold] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    let active = true
    getAdminProducts().then((rows) => { if (active) setProducts(rows) })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load inventory.') })
      .finally(() => { if (active) setIsLoading(false) })
    getLowStockThreshold().then((value) => { if (active) setThreshold(value) })
      .catch(() => { if (active) setThreshold(null) })
    return () => { active = false }
  }, [])

  const categories = useMemo(() => Array.from(new Map(products.map((product) => [product.category.slug, product.category.name])), ([slug, name]) => ({ slug, name })), [products])
  const filtered = products.filter((product) => {
    const query = search.trim().toLowerCase()
    const { variants } = getAdminProductCollections(product)
    const matchesQuery = !query || product.name.toLowerCase().includes(query)
      || product.category.name.toLowerCase().includes(query)
      || variants.some((variant) => variant.sku.toLowerCase().includes(query))
    return matchesQuery && (!category || product.category.slug === category)
      && (!status || product.status === status)
  })
  const totalStock = products.reduce((sum, product) => sum + product.totalAvailableStock, 0)
  const outOfStock = products.filter((product) => product.totalAvailableStock === 0).length
  const lowStock = threshold === null ? null : products.filter((product) => product.totalAvailableStock > 0 && product.totalAvailableStock <= threshold).length

  return <section className="py-8 sm:px-5 sm:py-10"><PageContainer>
    <AdminPageHeader eyebrow="Stock overview" title="Products & inventory" description="Review catalogue availability and stock at a glance. Product details and changes are managed in Product Management." action={<Link to="/admin/product-management" className="inline-flex min-h-11 items-center rounded-lg bg-[#38271f] px-5 text-sm font-semibold text-[#f5efe5] hover:bg-[#554034]">Open Product Management</Link>} />
    {error && <p role="alert" className="mt-5 border border-error/30 bg-white p-4 text-sm text-error">{error}</p>}
    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        ['Products', isLoading ? '…' : String(products.length)],
        ['Total available stock', isLoading ? '…' : String(totalStock)],
        ['Low-stock products', isLoading || lowStock === null ? '—' : String(lowStock)],
        ['Out of stock', isLoading ? '…' : String(outOfStock)],
      ].map(([label, value]) => <article key={label} className="rounded-xl border border-[#e4d8ca] bg-[#fffdfa] p-4 shadow-sm"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#806b5b]">{label}</p><p className="mt-2 font-display text-3xl text-[#38271f]">{value}</p></article>)}
    </div>
    <section className="admin-surface mt-6 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-4 shadow-sm sm:p-6" aria-labelledby="inventory-products-heading">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="inventory-products-heading" className="font-display text-2xl text-[#38271f]">Stock by product</h2><Link to="/admin/product-management" className="text-sm font-semibold text-[#6f5b4d] underline">Manage products</Link></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-xs font-semibold text-[#6f5b4d]">Search<input value={search} onChange={(event) => { const value = event.target.value; setSearch(value); const next = new URLSearchParams(searchParams); if (value.trim()) next.set('search', value); else next.delete('search'); setSearchParams(next, { replace: true }) }} placeholder="Name or SKU" className="min-h-10 rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm font-normal text-[#38271f]" /></label>
        <label className="grid gap-1 text-xs font-semibold text-[#6f5b4d]">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className="min-h-10 rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm font-normal text-[#38271f]"><option value="">All categories</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
        <label className="grid gap-1 text-xs font-semibold text-[#6f5b4d]">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-10 rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm font-normal text-[#38271f]"><option value="">All statuses</option><option value="DRAFT">Draft</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="ARCHIVED">Archived</option></select></label>
      </div>
      {isLoading ? <p role="status" className="py-10 text-sm text-[#806b5b]">Loading inventory…</p> : error ? null : filtered.length === 0 ? <p className="mt-4 rounded-lg border border-[#eadfd2] bg-[#f8f3ec] p-4 text-sm text-[#806b5b]">No products match these filters.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[44rem] text-left text-sm"><thead className="border-b border-[#eadfd2] text-xs uppercase tracking-wide text-[#806b5b]"><tr><th className="pb-3 pr-3">Product</th><th className="pb-3 pr-3">Category</th><th className="pb-3 pr-3">Price</th><th className="pb-3 pr-3">Stock</th><th className="pb-3 pr-3">Status</th><th className="pb-3">Action</th></tr></thead><tbody className="divide-y divide-[#efe7de]">{filtered.map((product) => { const image = getAdminProductCollections(product).primaryImage; return <tr key={product.id}><td className="py-3 pr-3"><div className="flex items-center gap-3">{image ? <img src={image.location} alt="" className="size-12 rounded-md bg-[#eee5da] object-cover" /> : <span className="grid size-12 place-items-center rounded-md bg-[#eee5da] text-[0.55rem] font-semibold uppercase text-[#806b5b]">No image</span>}<span className="min-w-0"><span className="block truncate font-semibold text-[#38271f]">{product.name}</span><span className="block text-xs text-[#806b5b]">{getAdminProductCollections(product).variants.length} variants</span></span></div></td><td className="py-3 pr-3 text-[#6f5b4d]">{product.category.name}</td><td className="py-3 pr-3 text-[#38271f]">{formatKes(product.priceFromKes)}</td><td className="py-3 pr-3"><span className="font-semibold text-[#38271f]">{product.totalAvailableStock}</span>{product.totalAvailableStock === 0 ? <span className="ml-2 rounded-full bg-[#f8e8e5] px-2 py-1 text-[0.65rem] font-semibold text-error">OUT</span> : threshold !== null && product.totalAvailableStock <= threshold ? <span className="ml-2 rounded-full bg-[#f5ecd9] px-2 py-1 text-[0.65rem] font-semibold text-[#795728]">LOW</span> : null}</td><td className="py-3 pr-3 text-[#6f5b4d]">{product.status.toLowerCase()}</td><td className="py-3"><button type="button" onClick={() => navigate(`/admin/product-management/${product.id}`)} className="font-semibold text-[#49372b] underline underline-offset-4">Manage</button></td></tr>})}</tbody></table></div>}
    </section>
  </PageContainer></section>
}

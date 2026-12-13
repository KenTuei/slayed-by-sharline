import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { PageContainer } from '../components/common/PageContainer'
import {
  adjustOperationsStock,
  getOperationsLowStockThreshold,
  getOperationsProducts,
  setOperationsVariantAvailability,
  type OperationsProduct,
} from '../services/operations'

const money = (amount: number | null) =>
  amount === null
    ? 'Price not set'
    : new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        maximumFractionDigits: 0,
      }).format(amount)

export function OperationsProductsPage() {
  const [products, setProducts] = useState<OperationsProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [threshold, setThreshold] = useState<number | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => {
    getOperationsProducts()
      .then(setProducts)
      .catch((loadError: unknown) =>
        setError(loadError instanceof Error ? loadError.message : 'Catalogue could not load.'),
      )
      .finally(() => setLoading(false))
    getOperationsLowStockThreshold().then(setThreshold).catch(() => undefined)
  }

  useEffect(() => {
    load()
  }, [])

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.categoryName))].sort(),
    [products],
  )
  const visible = useMemo(
    () =>
      products.filter(
        (product) =>
          `${product.name} ${product.categoryName} ${product.variants.map((variant) => variant.sku).join(' ')}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (!categoryFilter || product.categoryName === categoryFilter) &&
          (!statusFilter || product.status === statusFilter),
      ),
    [products, query, categoryFilter, statusFilter],
  )

  const submitStock = async (
    event: FormEvent<HTMLFormElement>,
    product: OperationsProduct,
    variantId: string,
  ) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const updated = await adjustOperationsStock(
        variantId,
        Number(data.get('quantity')),
        String(data.get('reason')),
      )
      setProducts(updated)
      setMessage(`Stock adjustment for ${product.name} saved and recorded.`)
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Stock update failed.')
    } finally {
      setBusy(false)
    }
  }

  const toggleAvailability = async (
    product: OperationsProduct,
    variantId: string,
    available: boolean,
  ) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const updated = await setOperationsVariantAvailability(variantId, available)
      setProducts(updated)
      setMessage(`${product.name} option marked ${available ? 'available' : 'unavailable'}.`)
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Availability update failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="py-8 sm:px-5 sm:py-10">
      <PageContainer>
        <AdminPageHeader
          eyebrow="Sales & inventory"
          title="Products & stock"
          description="View the Admin-owned catalogue and photography. Operations can update stock and availability for each option; product details, images and prices remain protected."
        />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#806b5b]">
            {products.length} catalogue products ·{' '}
            {products.reduce((sum, product) => sum + product.totalAvailableStock, 0)} active stock units
            {threshold !== null ? ` · Low stock at ${threshold} or fewer` : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="ops-product-search">Search products</label>
            <input
              id="ops-product-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, category or SKU"
              className="min-h-11 w-full max-w-md rounded-lg border border-[#d9cec5] bg-white px-4 text-sm"
            />
            <label className="sr-only" htmlFor="ops-category">Filter category</label>
            <select id="ops-category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="min-h-11 rounded-lg border border-[#d9cec5] bg-white px-3 text-sm">
              <option value="">All categories</option>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <label className="sr-only" htmlFor="ops-status">Filter status</label>
            <select id="ops-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-11 rounded-lg border border-[#d9cec5] bg-white px-3 text-sm">
              <option value="">All statuses</option>
              {['ACTIVE', 'DRAFT', 'INACTIVE', 'ARCHIVED'].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
        </div>
        {message && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">{message}</p>}
        {error && (
          <div role="alert" className="mt-4 flex justify-between rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <span>{error}</span>
            <button onClick={() => { setLoading(true); setError(''); load() }} className="font-semibold underline">Retry</button>
          </div>
        )}
        {loading ? (
          <p role="status" className="py-12 text-center">Loading catalogue…</p>
        ) : (
          <div className="mt-5 space-y-3">
            {visible.map((product) => (
              <article key={product.id} className="overflow-hidden rounded-xl border border-[#e6d9d1] bg-white shadow-sm">
                <button type="button" aria-expanded={selected === product.id} onClick={() => setSelected(selected === product.id ? null : product.id)} className="grid w-full grid-cols-[5rem_1fr_auto] items-center gap-4 p-4 text-left sm:grid-cols-[6rem_1fr_auto]">
                  {product.images[0] ? <img src={product.images[0].location} alt={product.images[0].altText} className="size-20 rounded-lg bg-[#f5efe5] object-cover" /> : <span className="grid size-20 place-items-center rounded-lg bg-[#f5efe5] text-xs text-[#806b5b]">No image</span>}
                  <span className="min-w-0"><strong className="block truncate text-[#38271f]">{product.name}</strong><span className="mt-1 block text-xs text-[#806b5b]">{product.categoryName} · {product.variants.length} variants · {product.status}</span><span className="mt-1 block text-sm font-semibold">{money(product.priceFromKes)} · {product.totalAvailableStock} in stock</span></span>
                  <span className="text-sm font-semibold text-[#806b5b]">{selected === product.id ? 'Close' : 'Manage'} <span aria-hidden="true">⌄</span></span>
                </button>
                {selected === product.id && (
                  <div className="border-t border-[#eee5dc] p-4">
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{product.images.map((image) => <img key={image.id} src={image.location} alt={image.altText} className="aspect-square w-full rounded-lg bg-[#f5efe5] object-cover" />)}</div>
                    <p className="mt-4 max-w-4xl text-sm leading-6 text-[#665449]">{product.description}</p>
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[660px] text-left text-sm">
                        <thead className="text-xs uppercase tracking-wide text-[#806b5b]"><tr><th className="py-2">Variant</th><th>SKU</th><th>Price</th><th>Stock</th><th>Status</th><th>Operations controls</th></tr></thead>
                        <tbody>{product.variants.map((variant) => (
                          <tr key={variant.id} className="border-t border-[#eee5dc]">
                            <td className="py-3">{[variant.sizeLabel, variant.colorName].filter(Boolean).join(' · ') || 'Standard'}</td>
                            <td>{variant.sku}</td><td>{money(variant.priceKes)}</td><td>{variant.stockOnHand}</td>
                            <td>{variant.active ? (variant.stockOnHand ? 'Available' : 'Out of stock') : 'Unavailable'}</td>
                            <td><div className="flex flex-wrap gap-2">
                              <form onSubmit={(event) => void submitStock(event, product, variant.id)} className="flex items-center gap-1">
                                <input name="quantity" type="number" min="0" defaultValue={variant.stockOnHand} aria-label={`New stock ${variant.sku}`} className="w-20 rounded border px-2 py-1" />
                                <input name="reason" required maxLength={300} placeholder="Reason" aria-label={`Stock reason ${variant.sku}`} className="w-28 rounded border px-2 py-1" />
                                <button disabled={busy} className="rounded bg-[#38271f] px-2 py-1 text-xs text-white">Save stock</button>
                              </form>
                              <button type="button" disabled={busy} onClick={() => void toggleAvailability(product, variant.id, !variant.active)} aria-label={`${variant.active ? 'Mark unavailable' : 'Mark available'} ${variant.sku}`} className="rounded border border-[#c6a77b] px-2 py-1 text-xs disabled:opacity-50">Mark {variant.active ? 'unavailable' : 'available'}</button>
                            </div></td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                    <p className="mt-4 text-xs text-[#806b5b]">Catalogue photographs, product details and prices are managed by Admin. <Link to="/operations/stock-adjustments" className="underline">View adjustment history</Link></p>
                  </div>
                )}
              </article>
            ))}
            {visible.length === 0 && <p className="rounded-lg border border-[#e6d9d1] bg-white p-8 text-center text-sm text-[#806b5b]">No products match this search.</p>}
          </div>
        )}
      </PageContainer>
    </section>
  )
}

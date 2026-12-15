import { useEffect, useMemo, useState } from 'react'
import type { AdminProduct, AdminProductVariantFields } from '../../services/admin'
import { EU_SHOE_SIZES, isFootwearCategory } from '../../pages/admin-product-management'
import { hasUnreasonedStockChanges, previewVariantSku, uniqueValues, valueKey, variantRows } from './admin-product-variant-matrix-model'

export interface BulkVariantDraft extends AdminProductVariantFields {
  id: string | null
}

export function AdminProductVariantMatrix({
  product,
  categorySlug,
  onDraftChange,
  onSave,
  isSaving = false,
}: {
  product: AdminProduct | null
  categorySlug: string
  onDraftChange?: (variants: BulkVariantDraft[]) => void
  onSave?: (variants: BulkVariantDraft[]) => Promise<void>
  isSaving?: boolean
}) {
  const footwear = isFootwearCategory(categorySlug)
  const [sizes, setSizes] = useState<string[]>(() => uniqueValues([
    ...(footwear ? (product?.variants ?? []).map((variant) => variant.sizeLabel) : []),
  ]))
  const [colorText, setColorText] = useState(() => uniqueValues((product?.variants ?? []).map((variant) => variant.colorName)).join(', '))
  const [basePrice, setBasePrice] = useState(() => {
    const prices = (product?.variants ?? []).map((variant) => variant.priceKes)
    return prices.length ? String(Math.min(...prices)) : ''
  })
  const [baseUnitCost, setBaseUnitCost] = useState('')
  const [stockReason, setStockReason] = useState('')
  const [overrides, setOverrides] = useState<Record<string, { stock: string; price: string; cost: string; active: boolean }>>(() => Object.fromEntries(
    (product?.variants ?? []).map((variant) => [valueKey(variant.sizeLabel, variant.colorName), {
      stock: String(variant.stockOnHand), price: String(variant.priceKes),
      cost: variant.unitCostKes === null ? '' : String(variant.unitCostKes), active: variant.active,
    }]),
  ))

  const colors = useMemo(() => uniqueValues(colorText.split(',')), [colorText])
  const rows = useMemo(() => variantRows(product, categorySlug, sizes, colors), [product, categorySlug, sizes, colors])
  const drafts = useMemo(() => rows.flatMap((row) => {
    const current = overrides[row.key]
    const active = current?.active ?? row.existing?.active ?? true
    if (!active && !row.existing) return []
    return [{
      id: row.existing?.id ?? null,
      sku: row.existing?.sku ?? '',
      sizeLabel: row.sizeLabel,
      colorName: row.colorName,
      priceKes: Number(current?.price ?? row.existing?.priceKes ?? basePrice),
      unitCostKes: (current?.cost ?? (row.existing?.unitCostKes === null ? '' : String(row.existing?.unitCostKes ?? baseUnitCost))).trim()
        ? Number(current?.cost ?? row.existing?.unitCostKes ?? baseUnitCost) : null,
      stockOnHand: Number(current?.stock ?? row.existing?.stockOnHand ?? 0),
      preorderEnabled: row.existing?.preorderEnabled ?? false,
      active,
      stockAdjustmentReason: stockReason.trim() || null,
    }]
  }), [rows, overrides, basePrice, baseUnitCost, stockReason])
  const stockReasonRequired = hasUnreasonedStockChanges(product?.variants ?? [], drafts)
  const missingStockReason = stockReasonRequired && !stockReason.trim()

  useEffect(() => {
    onDraftChange?.(drafts)
  }, [drafts, onDraftChange])

  const updateRow = (key: string, field: 'stock' | 'price' | 'cost' | 'active', value: string | boolean) => {
    const row = rows.find((item) => item.key === key)
    if (!row) return
    const current = overrides[key] ?? {
      stock: String(row.existing?.stockOnHand ?? 0),
      price: String(row.existing?.priceKes ?? basePrice),
      cost: row.existing?.unitCostKes === null ? '' : String(row.existing?.unitCostKes ?? baseUnitCost),
      active: row.existing?.active ?? true,
    }
    setOverrides((state) => ({ ...state, [key]: { ...current, [field]: value } }))
  }

  const toggleSize = (size: string) => setSizes((selected) => selected.includes(size)
    ? selected.filter((item) => item !== size)
    : [...selected, size].sort((a, b) => Number(a) - Number(b)))

  return (
    <section aria-labelledby="variant-matrix-title" className="mt-6 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">Bulk options &amp; inventory</p>
          <h2 id="variant-matrix-title" className="mt-2 font-display text-2xl text-brown">Size and colour stock matrix</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-mocha">Select the options offered, then enter stock for each combination. Existing SKUs are retained; new combinations receive a unique SKU when saved.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {footwear && <fieldset className="md:col-span-2">
          <legend className="mb-2 text-sm font-semibold text-brown">EU shoe sizes</legend>
          <div className="flex flex-wrap gap-2">
            {uniqueValues([...EU_SHOE_SIZES, ...sizes]).map((size) => <label key={size} className={`flex min-h-10 cursor-pointer items-center gap-2 border px-3 text-sm ${sizes.includes(size) ? 'border-brown bg-beige/70 text-brown' : 'border-sand/60 text-mocha'}`}>
              <input type="checkbox" checked={sizes.includes(size)} onChange={() => toggleSize(size)} className="accent-brown" />{size}
            </label>)}
          </div>
        </fieldset>}
        <label className="grid gap-1.5 text-sm font-medium text-brown">
          {footwear ? 'Colours (comma separated)' : 'Colours (comma separated, optional)'}
          <input value={colorText} onChange={(event) => setColorText(event.target.value)} placeholder={footwear ? 'Black, Brown, White' : 'Black, Tan'} className="min-h-11 border border-sand bg-white px-3" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-brown">
          Default price for new combinations (KES)
          <input type="number" min="0.01" step="0.01" value={basePrice} onChange={(event) => setBasePrice(event.target.value)} className="min-h-11 border border-sand bg-white px-3" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-brown">
          Default unit cost for new combinations (KES, optional)
          <input type="number" min="0" step="0.01" value={baseUnitCost} onChange={(event) => setBaseUnitCost(event.target.value)} className="min-h-11 border border-sand bg-white px-3" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-brown">
          Reason for stock changes
          <input maxLength={300} value={stockReason} onChange={(event) => setStockReason(event.target.value)} placeholder="e.g. opening stock, supplier delivery, stock count" aria-invalid={missingStockReason || undefined} aria-describedby={missingStockReason ? 'stock-adjustment-reason-error' : undefined} className="min-h-11 border border-sand bg-white px-3" />
        </label>
        {missingStockReason && <p id="stock-adjustment-reason-error" role="alert" className="md:col-span-2 text-sm text-red-800">Enter a reason for the stock quantity changes before saving.</p>}
      </div>

      {footwear && sizes.length === 0 ? <p className="mt-5 border border-sand/60 bg-beige/30 p-4 text-sm text-mocha">Select one or more shoe sizes to create size and colour combinations.</p> : rows.length === 0 ? <p className="mt-5 border border-sand/60 bg-beige/30 p-4 text-sm text-mocha">Add a colour or choose a size to build the matrix.</p> : <div className="mt-5 overflow-x-auto rounded-xl border border-sand/60">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead className="bg-beige/50 text-xs uppercase tracking-wide text-mocha"><tr>
            <th className="px-3 py-3">Include</th><th className="px-3 py-3">Colour</th>{footwear && <th className="px-3 py-3">EU size</th>}
            <th className="px-3 py-3">SKU</th><th className="px-3 py-3">Price (KES)</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Unit cost</th>
          </tr></thead>
          <tbody className="divide-y divide-sand/40">
            {rows.map((row) => {
              const current = overrides[row.key]
              const included = current?.active ?? row.existing?.active ?? true
              return <tr key={row.key} className={included ? 'bg-white' : 'bg-beige/20 text-mocha'}>
                <td className="px-3 py-3"><input aria-label={`Include ${row.colorName ?? 'standard'} ${row.sizeLabel ?? ''}`} type="checkbox" checked={included} onChange={(event) => updateRow(row.key, 'active', event.target.checked)} className="size-4 accent-brown" /></td>
                <td className="px-3 py-3">{row.colorName ?? 'Standard'}</td>{footwear && <td className="px-3 py-3">{row.sizeLabel}</td>}
                <td className="px-3 py-3 font-mono text-xs">{row.existing?.sku ?? previewVariantSku(product?.slug ?? 'new-product', row.sizeLabel, row.colorName)}{!row.existing && <span className="ml-1 text-mocha">(auto)</span>}</td>
                <td className="px-3 py-3"><input aria-label={`Price ${row.colorName ?? 'standard'} ${row.sizeLabel ?? ''}`} type="number" min="0.01" step="0.01" required={included} disabled={!included} value={current?.price ?? String(row.existing?.priceKes ?? basePrice)} onChange={(event) => updateRow(row.key, 'price', event.target.value)} className="min-h-10 w-28 border border-sand bg-white px-2 disabled:opacity-50" /></td>
                <td className="px-3 py-3"><input aria-label={`Stock ${row.colorName ?? 'standard'} ${row.sizeLabel ?? ''}`} type="number" min="0" step="1" required={included} disabled={!included} value={current?.stock ?? String(row.existing?.stockOnHand ?? 0)} onChange={(event) => updateRow(row.key, 'stock', event.target.value)} className="min-h-10 w-24 border border-sand bg-white px-2 disabled:opacity-50" /></td>
                <td className="px-3 py-3"><input aria-label={`Unit cost ${row.colorName ?? 'standard'} ${row.sizeLabel ?? ''}`} type="number" min="0" step="0.01" disabled={!included} value={current?.cost ?? (row.existing?.unitCostKes === null ? '' : String(row.existing?.unitCostKes ?? baseUnitCost))} onChange={(event) => updateRow(row.key, 'cost', event.target.value)} className="min-h-10 w-28 border border-sand bg-white px-2 disabled:opacity-50" /></td>
              </tr>
            })}
          </tbody>
          <tfoot className="border-t border-sand/50 bg-beige/30"><tr><th colSpan={footwear ? 5 : 4} className="px-3 py-3 text-right text-sm font-semibold text-brown">Included total stock</th><td className="px-3 py-3 font-semibold text-brown">{drafts.filter((row) => row.active).reduce((sum, row) => sum + (Number.isFinite(row.stockOnHand) ? row.stockOnHand : 0), 0)}</td><td /></tr></tfoot>
        </table>
      </div>}

      {onSave ? <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" disabled={isSaving || missingStockReason || drafts.some((row) => !Number.isFinite(row.priceKes) || row.priceKes <= 0 || !Number.isInteger(row.stockOnHand) || row.stockOnHand < 0)} onClick={() => void onSave(drafts)} className="min-h-11 rounded-lg bg-[#38271f] px-5 text-sm font-semibold text-[#f5efe5] hover:bg-[#554034] disabled:cursor-not-allowed disabled:opacity-50">{isSaving ? 'Saving matrix…' : 'Save all variants and stock'}</button>
        <span className="text-xs text-mocha">Omitted existing options are marked unavailable and retained for order history.</span>
      </div> : <p className="mt-5 border-l-2 border-[#c6a77b] pl-3 text-sm text-mocha">{drafts.length} selected combinations will be saved with this product.</p>}
    </section>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { ProductSummaryResponse } from '../../services/catalogue'
import { ProductSummaryPrice } from '../storefront/ProductSummaryPrice'
import { saveWishlistProduct, removeWishlistProduct } from '../../services/customer'

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 2 }).format(amount)
}

export function CustomerProductCard({
  product,
  initialWishlisted = false,
  onWishlistChanged,
}: {
  product: ProductSummaryResponse
  initialWishlisted?: boolean
  onWishlistChanged?: (productId: string, saved: boolean) => void
}) {
  const [wishlistedOverride, setWishlistedOverride] = useState<boolean | null>(null)
  const wishlisted = wishlistedOverride ?? initialWishlisted
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const toggleWishlist = async () => {
    setBusy(true)
    setError('')
    try {
      if (wishlisted) await removeWishlistProduct(product.id)
      else await saveWishlistProduct(product.id)
      setWishlistedOverride(!wishlisted)
      onWishlistChanged?.(product.id, !wishlisted)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Wishlist could not be updated.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="group min-w-0">
      <div className="relative aspect-[4/5] overflow-hidden bg-[#eee5da]">
        <Link to={`/products/${product.slug}`} aria-label={`View ${product.name}`} className="block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b]">
          {product.primaryImage ? <img src={product.primaryImage.location} alt={product.primaryImage.altText} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]" /> : <span className="grid h-full place-items-center p-4 text-center text-sm text-[#806b5b]">Product photography coming soon</span>}
        </Link>
        <button type="button" disabled={busy} onClick={() => void toggleWishlist()} aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} aria-pressed={wishlisted} className="absolute right-3 top-3 grid size-10 place-items-center rounded-full border border-[#e3d6c8] bg-[#fffdf9]/95 text-xl text-[#684c31] shadow-sm hover:bg-white disabled:opacity-50">{wishlisted ? '♥' : '♡'}</button>
      </div>
      <div className="pt-3">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.17em] text-[#806b5b]">{product.category.name}</p>
        <Link to={`/products/${product.slug}`} className="mt-1 block font-display text-lg leading-snug text-[#38271f] hover:underline">{product.name}</Link>
        <ProductSummaryPrice product={product} formatPrice={formatKes} />
        <Link to={`/products/${product.slug}`} className="mt-3 inline-flex min-h-10 items-center border-b border-[#c6a77b] text-xs font-semibold uppercase tracking-[0.12em] text-[#604735]">View options <span aria-hidden="true" className="ml-2">→</span></Link>
        {error && <p role="status" className="mt-2 text-xs text-error">{error}</p>}
      </div>
    </article>
  )
}

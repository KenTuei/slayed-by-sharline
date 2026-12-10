import { useState } from 'react'
import { useWishlist } from '../../contexts/WishlistProvider'

export function WishlistButton({
  productId,
  productName,
  className = '',
}: {
  productId: string
  productName: string
  className?: string
}) {
  const { isCustomer, savedProductIds, toggleProduct } = useWishlist()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!isCustomer) return null

  const wishlisted = savedProductIds.has(productId)

  const handleClick = async () => {
    if (busy) return

    setBusy(true)
    setError('')

    try {
      await toggleProduct(productId)
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Your wishlist could not be updated. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleClick()}
        aria-label={
          wishlisted
            ? `Remove ${productName} from wishlist`
            : `Save ${productName} to wishlist`
        }
        aria-pressed={wishlisted}
        title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        className="grid size-10 place-items-center rounded-full border border-[#e3d6c8] bg-[#fffdf9]/95 text-xl text-[#684c31] shadow-sm transition hover:bg-white disabled:cursor-wait disabled:opacity-50"
      >
        {wishlisted ? '♥' : '♡'}
      </button>

      {error && (
        <span
          role="alert"
          className="absolute right-0 top-full z-20 mt-2 w-48 rounded bg-white p-2 text-xs text-red-700 shadow-lg"
        >
          {error}
        </span>
      )}
    </div>
  )
}

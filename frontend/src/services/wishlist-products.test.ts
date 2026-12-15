import { describe, expect, it } from 'vitest'
import { loadWishlistProducts } from './wishlist-products'
import type { CustomerWishlistItem } from './customer'
import type { ProductSummaryResponse } from './catalogue'

const savedItems: CustomerWishlistItem[] = [
  { productId: 'available-id', productSlug: 'available', productName: 'Available bag', createdAt: '2026-12-14T10:00:00Z' },
  { productId: 'missing-id', productSlug: 'missing', productName: 'Unavailable shoes', createdAt: '2026-12-14T10:01:00Z' },
]

const product = { id: 'available-id', name: 'Available bag' } as ProductSummaryResponse

describe('loadWishlistProducts', () => {
  it('keeps successfully loaded products and identifies failed saved items', async () => {
    const result = await loadWishlistProducts(savedItems, async (item) => {
      if (item.productId === 'missing-id') throw new Error('Not found')
      return product
    })

    expect(result.products).toEqual([product])
    expect(result.unavailable).toEqual([savedItems[1]])
  })

  it('returns an empty result for an empty wishlist', async () => {
    await expect(loadWishlistProducts([], async () => product)).resolves.toEqual({
      products: [],
      unavailable: [],
    })
  })
})

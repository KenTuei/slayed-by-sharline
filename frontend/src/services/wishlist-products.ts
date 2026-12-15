import type { CustomerWishlistItem } from './customer'
import type { ProductSummaryResponse } from './catalogue'

export interface WishlistProductLoadResult {
  products: ProductSummaryResponse[]
  unavailable: CustomerWishlistItem[]
}

/** Load saved product details independently so one missing catalogue item cannot
 * prevent the rest of the customer's wishlist from being displayed. */
export async function loadWishlistProducts(
  savedItems: CustomerWishlistItem[],
  loadProduct: (item: CustomerWishlistItem) => Promise<ProductSummaryResponse>,
): Promise<WishlistProductLoadResult> {
  const results = await Promise.all(savedItems.map(async (item) => {
    try {
      return { item, product: await loadProduct(item) }
    } catch {
      return { item, product: null }
    }
  }))

  return {
    products: results.flatMap(({ product }) => product ? [product] : []),
    unavailable: results.flatMap(({ item, product }) => product ? [] : [item]),
  }
}

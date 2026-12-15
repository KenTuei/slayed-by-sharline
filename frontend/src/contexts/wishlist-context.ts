import { createContext, useContext } from 'react'

export interface WishlistContextValue {
  isCustomer: boolean
  isLoading: boolean
  savedProductIds: Set<string>
  toggleProduct: (productId: string) => Promise<void>
}

export const WishlistContext = createContext<WishlistContextValue | undefined>(undefined)

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider.')
  }
  return context
}

import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import { WishlistContext } from './wishlist-context'
import {
  getWishlist,
  saveWishlistProduct,
  removeWishlistProduct,
} from '../services/customer'

const EMPTY_SAVED_PRODUCT_IDS = new Set<string>()

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth()
  const isCustomer = Boolean(user?.roles.includes('CUSTOMER'))
  const [savedProductIds, setSavedProductIds] = useState<Set<string>>(new Set())
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    if (authLoading || !isCustomer || !user?.id) return

    getWishlist()
      .then((items) => {
        if (active) {
          setSavedProductIds(new Set(items.map((item) => item.productId)))
          setLoadedForUserId(user.id)
        }
      })
      .catch(() => {
        if (active) {
          setSavedProductIds(new Set())
          setLoadedForUserId(user.id)
        }
      })

    return () => {
      active = false
    }
  }, [authLoading, isCustomer, user?.id])

  const currentSavedProductIds = isCustomer && loadedForUserId === user?.id
    ? savedProductIds
    : EMPTY_SAVED_PRODUCT_IDS
  const currentIsLoading = isCustomer && Boolean(user?.id)
    && loadedForUserId !== user?.id

  const toggleProduct = async (productId: string) => {
    if (!isCustomer || !user?.id) return

    const isSaved = currentSavedProductIds.has(productId)

    if (isSaved) {
      await removeWishlistProduct(productId)
      setSavedProductIds((current) => {
        const next = new Set(current)
        next.delete(productId)
        return next
      })
      setLoadedForUserId(user.id)
    } else {
      await saveWishlistProduct(productId)
      setSavedProductIds((current) => new Set(current).add(productId))
      setLoadedForUserId(user.id)
    }
  }

  return (
    <WishlistContext.Provider
      value={{
        isCustomer,
        isLoading: currentIsLoading,
        savedProductIds: currentSavedProductIds,
        toggleProduct,
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import {
  getWishlist,
  saveWishlistProduct,
  removeWishlistProduct,
} from '../services/customer'

interface WishlistContextValue {
  isCustomer: boolean
  isLoading: boolean
  savedProductIds: Set<string>
  toggleProduct: (productId: string) => Promise<void>
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth()
  const isCustomer = Boolean(user?.roles.includes('CUSTOMER'))
  const [savedProductIds, setSavedProductIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    let active = true

    if (authLoading) return

    if (!isCustomer) {
      setSavedProductIds(new Set())
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    getWishlist()
      .then((items) => {
        if (active) {
          setSavedProductIds(new Set(items.map((item) => item.productId)))
        }
      })
      .catch(() => {
        if (active) setSavedProductIds(new Set())
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [authLoading, isCustomer, user?.id])

  const toggleProduct = async (productId: string) => {
    if (!isCustomer) return

    const isSaved = savedProductIds.has(productId)

    if (isSaved) {
      await removeWishlistProduct(productId)
      setSavedProductIds((current) => {
        const next = new Set(current)
        next.delete(productId)
        return next
      })
    } else {
      await saveWishlistProduct(productId)
      setSavedProductIds((current) => new Set(current).add(productId))
    }
  }

  return (
    <WishlistContext.Provider
      value={{ isCustomer, isLoading, savedProductIds, toggleProduct }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider.')
  }
  return context
}

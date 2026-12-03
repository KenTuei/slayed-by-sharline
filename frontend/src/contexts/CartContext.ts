import { createContext } from 'react'
import type { Cart } from '../services/cart'

export interface CartContextValue {
  cart: Cart | null
  isLoading: boolean
  error: string | null
  itemCount: number
  refreshCart: () => Promise<void>
  addItem: (variantId: string, quantity: number) => Promise<void>
  updateItem: (variantId: string, quantity: number) => Promise<void>
  removeItem: (variantId: string) => Promise<void>
}

export const CartContext = createContext<CartContextValue | undefined>(undefined)

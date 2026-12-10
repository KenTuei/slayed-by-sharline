import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import { usePromotionRevalidation } from '../hooks/usePromotionRevalidation'
import {
  addCartItem,
  getCustomerCart,
  mergeGuestCart,
  previewCart,
  removeCartItem,
  updateCartItem,
} from '../services/cart'
import type { Cart, CartItemInput } from '../services/cart'
import { CartContext } from './CartContext'

const guestCartStorageKey = 'slayed-by-sharline:guest-cart:v2'

interface StoredGuestCart {
  mergeId: string | null
  items: CartItemInput[]
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isGuestCartItem(value: unknown): value is CartItemInput {
  if (!isRecord(value)) return false
  const item = value
  return (
    isUuid(item.variantId) &&
    typeof item.quantity === 'number' &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  )
}

function isGuestCartItems(value: unknown): value is CartItemInput[] {
  return Array.isArray(value) && value.every(isGuestCartItem)
}

function readGuestCart(): StoredGuestCart {
  const stored = window.localStorage.getItem(guestCartStorageKey)
  if (!stored) return { mergeId: null, items: [] }

  let parsed: unknown
  try {
    parsed = JSON.parse(stored)
  } catch {
    throw new Error('Your saved shopping bag could not be read.')
  }
  if (!isRecord(parsed) || !isGuestCartItems(parsed.items) || parsed.items.length > 100) {
    throw new Error('Your saved shopping bag has invalid data.')
  }
  const mergeId = parsed.mergeId
  if (
    (parsed.items.length > 0 && !isUuid(mergeId)) ||
    (parsed.items.length === 0 && mergeId !== null)
  ) {
    throw new Error('Your saved shopping bag has invalid data.')
  }
  return {
    mergeId: isUuid(mergeId) ? mergeId : null,
    items: parsed.items,
  }
}

function writeGuestCart(items: CartItemInput[], mergeId: string | null) {
  if (items.length > 100) {
    throw new Error('Your shopping bag can contain up to 100 different options.')
  }
  if (items.length === 0) {
    window.localStorage.removeItem(guestCartStorageKey)
    return
  }
  if (!isUuid(mergeId)) {
    throw new Error('Your shopping bag could not be saved securely.')
  }
  window.localStorage.setItem(guestCartStorageKey, JSON.stringify({ mergeId, items }))
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'We could not update your shopping bag.'
}

async function loadCartForUser(isCustomer: boolean) {
  const savedCart = readGuestCart()
  if (isCustomer) {
    if (savedCart.items.length > 0) {
      if (!savedCart.mergeId) {
        throw new Error('Your saved shopping bag could not be merged securely.')
      }
      await mergeGuestCart(savedCart.mergeId, savedCart.items)
      window.localStorage.removeItem(guestCartStorageKey)
    }
    return {
      cart: await getCustomerCart(),
      guestItems: [],
      guestMergeId: null,
    }
  }
  return {
    cart: await previewCart(savedCart.items),
    guestItems: savedCart.items,
    guestMergeId: savedCart.mergeId,
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: authLoading } = useAuth()
  const [cart, setCart] = useState<Cart | null>(null)
  const [guestItems, setGuestItems] = useState<CartItemInput[]>([])
  const [guestMergeId, setGuestMergeId] = useState<string | null>(null)
  const [loadedIdentity, setLoadedIdentity] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const identity = user
    ? `${user.id}:${user.roles.join(',')}`
    : 'guest'
  const isCustomer = user?.roles.includes('CUSTOMER') ?? false
  const isLoading = authLoading || loadedIdentity !== identity

  useEffect(() => {
    if (authLoading) return
    let active = true
    const syncCart = async () => {
      try {
        const result = await loadCartForUser(isCustomer)
        if (active) {
          setCart(result.cart)
          setGuestItems(result.guestItems)
          setGuestMergeId(result.guestMergeId)
          setError(null)
          setLoadedIdentity(identity)
        }
      } catch (loadError: unknown) {
        if (active) {
          setCart(null)
          setError(getErrorMessage(loadError))
          setLoadedIdentity(identity)
        }
      }
    }
    void syncCart()
    return () => {
      active = false
    }
  }, [authLoading, identity, isCustomer])

  const mutateGuestCart = async (
    nextItems: CartItemInput[],
    mergeId: string | null,
  ) => {
    try {
      const nextMergeId =
        nextItems.length === 0 ? null : mergeId ?? window.crypto.randomUUID()
      writeGuestCart(nextItems, nextMergeId)
      setGuestItems(nextItems)
      setGuestMergeId(nextMergeId)
      setError(null)
      setCart(await previewCart(nextItems))
    } catch (mutationError: unknown) {
      setError(getErrorMessage(mutationError))
      throw mutationError
    }
  }

  const addItem = async (variantId: string, quantity: number) => {
    setError(null)
    try {
      if (user?.roles.includes('CUSTOMER')) {
        setCart(await addCartItem({ variantId, quantity }))
        return
      }
      const existing = guestItems.find((item) => item.variantId === variantId)
      const nextItems = existing
        ? guestItems.map((item) =>
            item.variantId === variantId
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          )
        : [...guestItems, { variantId, quantity }]
      await mutateGuestCart(nextItems, guestMergeId)
    } catch (mutationError: unknown) {
      setError(getErrorMessage(mutationError))
      throw mutationError
    }
  }

  const updateItem = async (variantId: string, quantity: number) => {
    setError(null)
    try {
      if (user?.roles.includes('CUSTOMER')) {
        setCart(await updateCartItem({ variantId, quantity }))
        return
      }
      await mutateGuestCart(
        guestItems.map((item) =>
          item.variantId === variantId ? { ...item, quantity } : item,
        ),
        guestMergeId,
      )
    } catch (mutationError: unknown) {
      setError(getErrorMessage(mutationError))
      throw mutationError
    }
  }

  const removeItem = async (variantId: string) => {
    setError(null)
    try {
      if (user?.roles.includes('CUSTOMER')) {
        setCart(await removeCartItem(variantId))
        return
      }
      await mutateGuestCart(
        guestItems.filter((item) => item.variantId !== variantId),
        guestMergeId,
      )
    } catch (mutationError: unknown) {
      setError(getErrorMessage(mutationError))
      throw mutationError
    }
  }

  const itemCount =
    !isLoading && cart
      ? cart.items.reduce((count, item) => count + item.quantity, 0)
      : 0
  const refreshCart = async () => {
    if (authLoading) return
    try {
      const result = await loadCartForUser(
        isCustomer,
      )
      setCart(result.cart)
      setGuestItems(result.guestItems)
      setGuestMergeId(result.guestMergeId)
      setError(null)
      setLoadedIdentity(identity)
    } catch (loadError: unknown) {
      setCart(null)
      setError(getErrorMessage(loadError))
      setLoadedIdentity(identity)
    }
  }

  usePromotionRevalidation(
    cart ? cart.items.map((item) => item.promotionRevalidateAfterMs) : [],
    () => void refreshCart(),
    !isLoading && cart !== null,
  )

  return (
    <CartContext.Provider
      value={{
      cart,
      isLoading,
      error,
      itemCount,
      refreshCart,
      addItem,
      updateItem,
      removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

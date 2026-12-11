import { getApiUrl, getCsrfToken } from './api'

export type CartAvailability =
  | 'READY_STOCK'
  | 'PREORDER'
  | 'MIXED'
  | 'STOCK_CONFLICT'
  | 'UNAVAILABLE'
  | 'QUANTITY_LIMIT'

export interface CartItemInput {
  variantId: string
  quantity: number
}

export interface CartLine {
  variantId: string
  productSlug: string | null
  productName: string
  imageLocation: string | null
  imageAltText: string | null
  sizeLabel: string | null
  colorName: string | null
  unitPriceKes: number | null
  quantity: number
  lineTotalKes: number | null
  readyStockQuantity: number
  preorderQuantity: number
  availability: CartAvailability
  message: string
  promotionRevalidateAfterMs?: number | null
}

export interface Cart {
  items: CartLine[]
  itemSubtotalKes: number
  canCheckout: boolean
}

export interface DeliveryDetails {
  customerName: string
  customerEmail: string
  customerPhone: string
  streetAddress: string
  areaEstate: string
  buildingOrLandmark: string
}

export type OrderStatus =
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY_FOR_DISPATCH'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
export type OrderFulfillmentType = 'READY_STOCK' | 'PREORDER'

export interface OrderItem {
  productName: string
  sku: string
  sizeLabel: string | null
  colorName: string | null
  fulfillmentType: OrderFulfillmentType
  quantity: number
  unitPriceKes: number
  lineTotalKes: number
}

export interface CustomerOrder extends DeliveryDetails {
  orderReference: string
  status: OrderStatus
  createdAt: string
  deliveredAt: string | null
  itemSubtotalKes: number
  deliveryFeeKes: number | null
  orderTotalKes: number | null
  items: OrderItem[]
}

export interface CustomerOrderUpdate {
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  changedAt: string
}

export class CartApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'CartApiError'
    this.status = status
    this.code = code
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function request<T>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    const csrf = await getCsrfToken()
    headers[csrf.headerName] = csrf.token
  }

  let response: Response
  try {
    response = await fetch(getApiUrl(path), {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new CartApiError(
      'We could not reach the shop. Check your connection and try again.',
      0,
    )
  }

  if (!response.ok) {
    let message = 'We could not complete this shopping request. Please try again.'
    let code: string | undefined
    try {
      const problem: unknown = await response.json()
      if (isRecord(problem)) {
        if (typeof problem.code === 'string') code = problem.code
        if (typeof problem.detail === 'string') message = problem.detail
        else if (typeof problem.message === 'string') message = problem.message
      }
    } catch {
      message = 'We could not complete this shopping request. Please try again.'
    }
    throw new CartApiError(message, response.status, code)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new CartApiError('The shop returned an unreadable response.', response.status)
  }
}

export function getCustomerCart(): Promise<Cart> {
  return request('/api/cart')
}

export function previewCart(items: CartItemInput[]): Promise<Cart> {
  return request('/api/cart/preview', 'POST', { items })
}

export function mergeGuestCart(
  mergeId: string,
  items: CartItemInput[],
): Promise<Cart> {
  return request('/api/cart/merge', 'POST', { mergeId, items })
}

export function addCartItem(item: CartItemInput): Promise<Cart> {
  return request('/api/cart/items', 'POST', item)
}

export function updateCartItem(item: CartItemInput): Promise<Cart> {
  return request(
    `/api/cart/items/${encodeURIComponent(item.variantId)}`,
    'PUT',
    item,
  )
}

export function removeCartItem(variantId: string): Promise<Cart> {
  return request(`/api/cart/items/${encodeURIComponent(variantId)}`, 'DELETE')
}

export function placeOrder(details: DeliveryDetails): Promise<CustomerOrder> {
  return request('/api/orders', 'POST', details)
}

export function getCustomerOrders(): Promise<CustomerOrder[]> {
  return request('/api/orders')
}

export function getCustomerOrderUpdates(orderReference: string): Promise<CustomerOrderUpdate[]> {
  return request(`/api/orders/${encodeURIComponent(orderReference)}/updates`)
}

export function cancelCustomerOrder(orderReference: string): Promise<CustomerOrder> {
  return request(
    `/api/orders/${encodeURIComponent(orderReference)}/cancel`,
    'POST',
    {},
  )
}

import { getApiUrl, getCsrfToken } from './api'

export interface CustomerWishlistItem {
  productId: string
  productSlug: string
  productName: string
  createdAt: string
}

export interface CustomerAddress {
  id: string
  label: string
  customerPhone: string
  streetAddress: string
  areaEstate: string
  buildingOrLandmark: string
  isDefault: boolean
  createdAt: string
}

export type CustomerAddressInput = Omit<CustomerAddress, 'id' | 'createdAt'>

export interface EligibleReview {
  productId: string
  productSlug: string
  productName: string
  orderReference: string
}

export interface CustomerReview extends EligibleReview {
  id: string
  rating: number
  title: string
  reviewText: string
  moderationStatus: 'PENDING' | 'APPROVED' | 'REJECTED'
  createdAt: string
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && method !== 'DELETE') {
    const csrf = await getCsrfToken()
    headers[csrf.headerName] = csrf.token
  } else if (method === 'DELETE') {
    const csrf = await getCsrfToken()
    headers[csrf.headerName] = csrf.token
  }
  const response = await fetch(getApiUrl(path), {
    method,
    credentials: 'include',
    cache: 'no-store',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    let message = 'We could not complete that account request.'
    try {
      const problem: unknown = await response.json()
      if (typeof problem === 'object' && problem !== null) {
        const detail = Reflect.get(problem, 'detail')
        const messageValue = Reflect.get(problem, 'message')
        if (typeof detail === 'string') message = detail
        else if (typeof messageValue === 'string') message = messageValue
      }
    } catch { /* keep the generic error */ }
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const getWishlist = () => request<CustomerWishlistItem[]>('/api/customer/wishlist')
export const saveWishlistProduct = (productId: string) => request<CustomerWishlistItem[]>(`/api/customer/wishlist/${encodeURIComponent(productId)}`, 'PUT')
export const removeWishlistProduct = (productId: string) => request<CustomerWishlistItem[]>(`/api/customer/wishlist/${encodeURIComponent(productId)}`, 'DELETE')
export const getAddresses = () => request<CustomerAddress[]>('/api/customer/addresses')
export const createAddress = (input: CustomerAddressInput) => request<CustomerAddress>('/api/customer/addresses', 'POST', input)
export const updateAddress = (id: string, input: CustomerAddressInput) => request<CustomerAddress>(`/api/customer/addresses/${encodeURIComponent(id)}`, 'PUT', input)
export const deleteAddress = (id: string) => request<void>(`/api/customer/addresses/${encodeURIComponent(id)}`, 'DELETE')
export const getEligibleReviews = () => request<EligibleReview[]>('/api/customer/reviews/eligible')
export const getCustomerReviews = () => request<CustomerReview[]>('/api/customer/reviews')
export const submitCustomerReview = (input: Omit<CustomerReview, 'id' | 'createdAt' | 'moderationStatus' | 'productSlug' | 'productName'>) => request<CustomerReview>('/api/customer/reviews', 'POST', input)

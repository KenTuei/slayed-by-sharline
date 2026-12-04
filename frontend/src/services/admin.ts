import { getApiUrl, getCsrfToken } from './api'

export interface AdminOverview {
  activeProductCount: number
  draftProductCount: number
  inactiveProductCount: number
  availableReadyStockUnits: number
  ordersAwaitingConfirmationCount: number
}

export interface AdminCustomer {
  id: string
  fullName: string
  email: string
  enabled: boolean
  registeredAt: string
}

export interface AdminStaff {
  id: string
  fullName: string
  email: string
  enabled: boolean
  createdAt: string
}

export interface AdminStaffFields {
  fullName: string
  email: string
  password: string
}

export type AdminProductStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE'

export interface AdminProductVariant {
  id: string
  sku: string
  sizeLabel: string | null
  colorName: string | null
  priceKes: number
  stockOnHand: number
  preorderEnabled: boolean
  active: boolean
}

export interface AdminProduct {
  id: string
  slug: string
  name: string
  description: string
  status: AdminProductStatus
  category: {
    id: string
    slug: string
    name: string
    displayOrder: number
  }
  variants: AdminProductVariant[]
}

export interface AdminProductFields {
  name: string
  slug: string
  description: string
  categorySlug: string
}

export interface AdminProductVariantFields {
  sku: string
  sizeLabel: string | null
  colorName: string | null
  priceKes: number
  stockOnHand: number
  preorderEnabled: boolean
  active: boolean
}

export class AdminApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AdminApiError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readCount(value: Record<string, unknown>, field: string) {
  const count = value[field]
  return typeof count === 'number' &&
    Number.isSafeInteger(count) &&
    count >= 0
    ? count
    : undefined
}

async function requestJson<T>(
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
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new AdminApiError(
      'We could not reach the admin dashboard. Check your connection and try again.',
    )
  }

  if (!response.ok) {
    let message = 'We could not complete this admin request. Please try again.'
    try {
      const problem: unknown = await response.json()
      if (isRecord(problem)) {
        if (typeof problem.detail === 'string') message = problem.detail
        else if (typeof problem.message === 'string') message = problem.message
      }
    } catch {
      message = 'We could not complete this admin request. Please try again.'
    }
    throw new AdminApiError(message)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new AdminApiError('The admin API returned an unreadable response.')
  }
}

function parseOverview(value: unknown): AdminOverview {
  if (!isRecord(value)) {
    throw new AdminApiError('The dashboard returned invalid overview data.')
  }

  const activeProductCount = readCount(value, 'activeProductCount')
  const draftProductCount = readCount(value, 'draftProductCount')
  const inactiveProductCount = readCount(value, 'inactiveProductCount')
  const availableReadyStockUnits = readCount(value, 'availableReadyStockUnits')
  const ordersAwaitingConfirmationCount = readCount(
    value,
    'ordersAwaitingConfirmationCount',
  )

  if (
    activeProductCount === undefined ||
    draftProductCount === undefined ||
    inactiveProductCount === undefined ||
    availableReadyStockUnits === undefined ||
    ordersAwaitingConfirmationCount === undefined
  ) {
    throw new AdminApiError('The dashboard returned invalid overview data.')
  }

  return {
    activeProductCount,
    draftProductCount,
    inactiveProductCount,
    availableReadyStockUnits,
    ordersAwaitingConfirmationCount,
  }
}

export async function getAdminOverview(): Promise<AdminOverview> {
  return parseOverview(await requestJson<unknown>('/api/admin/overview'))
}

export function getAdminCustomers(): Promise<AdminCustomer[]> {
  return requestJson('/api/admin/customers')
}

export function getAdminStaff(): Promise<AdminStaff[]> {
  return requestJson('/api/admin/staff')
}

export function createAdminStaff(staff: AdminStaffFields): Promise<AdminStaff> {
  return requestJson('/api/admin/staff', 'POST', staff)
}

export function getAdminProducts(): Promise<AdminProduct[]> {
  return requestJson('/api/admin/products')
}

export function createAdminProduct(
  product: AdminProductFields,
): Promise<AdminProduct> {
  return requestJson('/api/admin/products', 'POST', product)
}

export function updateAdminProduct(
  productId: string,
  product: AdminProductFields,
  status: AdminProductStatus,
): Promise<AdminProduct> {
  return requestJson(
    `/api/admin/products/${encodeURIComponent(productId)}`,
    'PUT',
    { product, status },
  )
}

export function createAdminProductVariant(
  productId: string,
  variant: AdminProductVariantFields,
): Promise<AdminProduct> {
  return requestJson(
    `/api/admin/products/${encodeURIComponent(productId)}/variants`,
    'POST',
    variant,
  )
}

export function updateAdminProductVariant(
  productId: string,
  variantId: string,
  variant: AdminProductVariantFields,
): Promise<AdminProduct> {
  return requestJson(
    `/api/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
    'PUT',
    variant,
  )
}

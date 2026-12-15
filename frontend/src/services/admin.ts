import { getApiUrl, getCsrfToken } from './api'
import { normalizeAdminProduct } from './admin-product-display'
import type { CustomerOrder } from './cart'

export interface AdminOverview {
  activeProductCount: number
  draftProductCount: number
  inactiveProductCount: number
  availableReadyStockUnits: number
  ordersAwaitingConfirmationCount: number
  personalOrderRequestsCount: number
}

export interface AdminPeriodSummary {
  salesValueKes: number
  previousSalesValueKes: number
  collectionsKes: number
  previousCollectionsKes: number
  deliveredOrderCount: number
  previousDeliveredOrderCount: number
}

export interface AdminReports {
  today: AdminPeriodSummary
  thisWeek: AdminPeriodSummary
  thisMonth: AdminPeriodSummary
  dailySales: Array<{
    date: string
    salesValueKes: number
    deliveredOrderCount: number
  }>
  bestSellingProducts: Array<{
    productName: string
    quantitySold: number
    salesValueKes: number
  }>
  bestSellingCategories: Array<{
    categoryName: string
    quantitySold: number
    salesValueKes: number
  }>
  grossProfit: {
    grossProfitKes: number
    fullyCostedOrderCount: number
    missingCostOrderCount: number
  }
  customerActivity: {
    customersWithDeliveredOrders: number
    repeatCustomers: number
  }
  operatorActivity: Array<{
    operatorId: string
    operatorName: string
    deliveredOrderCount: number
  }>
}

export interface AdminPersonalOrderRequest {
  id: string
  fullName: string
  phoneNumber: string
  email: string | null
  description: string
  referenceUrl: string | null
  submittedAt: string
  reviewedAt: string | null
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

export interface AdminPendingReview {
  id: string
  productId: string
  productSlug: string
  productName: string
  orderReference: string
  rating: number
  title: string
  reviewText: string
  moderationStatus: 'PENDING' | 'APPROVED' | 'REJECTED'
  createdAt: string
}

export type AdminProductStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'

export interface AdminProductImage {
  id: string
  location: string
  altText: string
  displayOrder: number
}

export interface AdminProductVariant {
  id: string
  sku: string
  sizeLabel: string | null
  colorName: string | null
  priceKes: number
  unitCostKes: number | null
  stockOnHand: number
  preorderEnabled: boolean
  active: boolean
  stockAdjustmentReason?: string
}

export interface AdminProduct {
  id: string
  slug: string
  name: string
  description: string
  shortDescription: string | null
  material: string | null
  productColour: string | null
  design: string | null
  fit: string | null
  occasion: string | null
  careInstructions: string | null
  status: AdminProductStatus
  newArrival: boolean
  featured: boolean
  storefrontVisible: boolean
  category: {
    id: string
    slug: string
    name: string
    displayOrder: number
  }
  variants: AdminProductVariant[]
  images: AdminProductImage[]
  priceFromKes: number | null
  totalAvailableStock: number
}

type AdminProductPayload = Omit<AdminProduct, 'images' | 'variants'> & {
  images?: AdminProductImage[] | null
  variants?: AdminProductVariant[] | null
}

export interface AdminProductFields {
  name: string
  slug: string
  description: string
  categorySlug: string
  shortDescription?: string | null
  material?: string | null
  productColour?: string | null
  design?: string | null
  fit?: string | null
  occasion?: string | null
  careInstructions?: string | null
  newArrival?: boolean
  featured?: boolean
  storefrontVisible?: boolean
}

export interface AdminProductVariantFields {
  sku: string
  sizeLabel: string | null
  colorName: string | null
  priceKes: number
  unitCostKes: number | null
  stockOnHand: number
  preorderEnabled: boolean
  active: boolean
  stockAdjustmentReason?: string | null
}

export type AdminBulkProductVariantFields = AdminProductVariantFields & {
  id: string | null
}

export class AdminApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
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

function readMoney(value: Record<string, unknown>, field: string) {
  const amount = value[field]
  return typeof amount === 'number' && Number.isFinite(amount)
    ? amount
    : undefined
}

async function requestJson<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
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
      signal,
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
    throw new AdminApiError(message, response.status)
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
  const personalOrderRequestsCount = readCount(
    value,
    'personalOrderRequestsCount',
  )

  if (
    activeProductCount === undefined ||
    draftProductCount === undefined ||
    inactiveProductCount === undefined ||
    availableReadyStockUnits === undefined ||
    ordersAwaitingConfirmationCount === undefined ||
    personalOrderRequestsCount === undefined
  ) {
    throw new AdminApiError('The dashboard returned invalid overview data.')
  }

  return {
    activeProductCount,
    draftProductCount,
    inactiveProductCount,
    availableReadyStockUnits,
    ordersAwaitingConfirmationCount,
    personalOrderRequestsCount,
  }
}

export async function getAdminOverview(): Promise<AdminOverview> {
  return parseOverview(await requestJson<unknown>('/api/admin/overview'))
}

function parsePeriodSummary(value: unknown): AdminPeriodSummary {
  if (!isRecord(value)) {
    throw new AdminApiError('The reports API returned invalid period data.')
  }
  const salesValueKes = readMoney(value, 'salesValueKes')
  const previousSalesValueKes = readMoney(value, 'previousSalesValueKes')
  const collectionsKes = readMoney(value, 'collectionsKes')
  const previousCollectionsKes = readMoney(value, 'previousCollectionsKes')
  const deliveredOrderCount = readCount(value, 'deliveredOrderCount')
  const previousDeliveredOrderCount = readCount(
    value,
    'previousDeliveredOrderCount',
  )

  if (
    salesValueKes === undefined ||
    previousSalesValueKes === undefined ||
    collectionsKes === undefined ||
    previousCollectionsKes === undefined ||
    deliveredOrderCount === undefined ||
    previousDeliveredOrderCount === undefined
  ) {
    throw new AdminApiError('The reports API returned invalid period totals.')
  }

  return {
    salesValueKes,
    previousSalesValueKes,
    collectionsKes,
    previousCollectionsKes,
    deliveredOrderCount,
    previousDeliveredOrderCount,
  }
}

function parseAdminReports(value: unknown): AdminReports {
  if (!isRecord(value) || !Array.isArray(value.dailySales)) {
    throw new AdminApiError('The reports API returned invalid data.')
  }
  const grossProfit = value.grossProfit
  const customerActivity = value.customerActivity
  if (!isRecord(grossProfit) || !isRecord(customerActivity)) {
    throw new AdminApiError('The reports API returned invalid business metrics.')
  }

  const grossProfitKes = readMoney(grossProfit, 'grossProfitKes')
  const fullyCostedOrderCount = readCount(grossProfit, 'fullyCostedOrderCount')
  const missingCostOrderCount = readCount(grossProfit, 'missingCostOrderCount')
  const customersWithDeliveredOrders = readCount(
    customerActivity,
    'customersWithDeliveredOrders',
  )
  const repeatCustomers = readCount(customerActivity, 'repeatCustomers')
  if (
    grossProfitKes === undefined ||
    fullyCostedOrderCount === undefined ||
    missingCostOrderCount === undefined ||
    customersWithDeliveredOrders === undefined ||
    repeatCustomers === undefined
  ) {
    throw new AdminApiError('The reports API returned invalid business metrics.')
  }

  const dailySales = value.dailySales.map((point) => {
    if (!isRecord(point)) {
      throw new AdminApiError('The reports API returned invalid daily sales.')
    }
    const salesValueKes = readMoney(point, 'salesValueKes')
    const deliveredOrderCount = readCount(point, 'deliveredOrderCount')
    if (
      typeof point.date !== 'string' ||
      salesValueKes === undefined ||
      deliveredOrderCount === undefined
    ) {
      throw new AdminApiError('The reports API returned invalid daily sales.')
    }
    return { date: point.date, salesValueKes, deliveredOrderCount }
  })

  const salesRows = parseSalesRows(value.bestSellingProducts, 'productName')
  const categoryRows = parseSalesRows(
    value.bestSellingCategories,
    'categoryName',
  )
  if (!Array.isArray(value.operatorActivity)) {
    throw new AdminApiError('The reports API returned invalid staff data.')
  }
  const operatorActivity = value.operatorActivity.map((item) => {
        if (!isRecord(item) || typeof item.operatorId !== 'string' || typeof item.operatorName !== 'string') {
          throw new AdminApiError('The reports API returned invalid staff data.')
        }
        const deliveredOrderCount = readCount(item, 'deliveredOrderCount')
        if (deliveredOrderCount === undefined) {
          throw new AdminApiError('The reports API returned invalid staff data.')
        }
        return { operatorId: item.operatorId, operatorName: item.operatorName, deliveredOrderCount }
      })

  return {
    today: parsePeriodSummary(value.today),
    thisWeek: parsePeriodSummary(value.thisWeek),
    thisMonth: parsePeriodSummary(value.thisMonth),
    dailySales,
    bestSellingProducts: salesRows.map((row) => ({
      productName: row.label,
      quantitySold: row.quantitySold,
      salesValueKes: row.salesValueKes,
    })),
    bestSellingCategories: categoryRows.map((row) => ({
      categoryName: row.label,
      quantitySold: row.quantitySold,
      salesValueKes: row.salesValueKes,
    })),
    grossProfit: {
      grossProfitKes,
      fullyCostedOrderCount,
      missingCostOrderCount,
    },
    customerActivity: {
      customersWithDeliveredOrders,
      repeatCustomers,
    },
    operatorActivity,
  }
}

function parseSalesRows(
  value: unknown,
  labelKey: 'productName' | 'categoryName',
): Array<{ label: string; quantitySold: number; salesValueKes: number }> {
  if (!Array.isArray(value)) {
    throw new AdminApiError('The reports API returned invalid top sellers.')
  }
  return value.map((item) => {
    if (!isRecord(item)) {
      throw new AdminApiError('The reports API returned invalid top sellers.')
    }
    const label = item[labelKey]
    const quantitySold = readCount(item, 'quantitySold')
    const salesValueKes = readMoney(item, 'salesValueKes')
    if (
      typeof label !== 'string' ||
      quantitySold === undefined ||
      salesValueKes === undefined
    ) {
      throw new AdminApiError('The reports API returned invalid top sellers.')
    }
    return {
      label,
      quantitySold,
      salesValueKes,
    }
  })
}

export async function getAdminReports(): Promise<AdminReports> {
  return parseAdminReports(await requestJson<unknown>('/api/admin/reports'))
}

export function getAdminCustomers(): Promise<AdminCustomer[]> {
  return requestJson('/api/admin/customers')
}

export function getAdminPendingReviews(): Promise<AdminPendingReview[]> {
  return requestJson('/api/admin/reviews/pending')
}

export function moderateAdminReview(
  reviewId: string,
  status: 'APPROVED' | 'REJECTED',
): Promise<AdminPendingReview> {
  return requestJson(
    `/api/admin/reviews/${encodeURIComponent(reviewId)}/moderation`,
    'PATCH',
    { status },
  )
}

export function getAdminPersonalOrderRequests(): Promise<AdminPersonalOrderRequest[]> {
  return requestJson('/api/admin/personal-orders')
}

export function markAdminPersonalOrderReviewed(
  requestId: string,
): Promise<AdminPersonalOrderRequest> {
  return requestJson(
    `/api/admin/personal-orders/${encodeURIComponent(requestId)}/reviewed`,
    'POST',
  )
}

export function setAdminOrderDeliveryFee(
  orderReference: string,
  deliveryFeeKes: number,
): Promise<CustomerOrder> {
  return requestJson(
    `/api/admin/orders/${encodeURIComponent(orderReference)}/delivery-fee`,
    'PUT',
    { deliveryFeeKes },
  )
}

export function getAdminStaff(): Promise<AdminStaff[]> {
  return requestJson('/api/admin/staff')
}

export function createAdminStaff(staff: AdminStaffFields): Promise<AdminStaff> {
  return requestJson('/api/admin/staff', 'POST', staff)
}

export function getAdminProducts(): Promise<AdminProduct[]> {
  return requestJson<AdminProductPayload[]>('/api/admin/products').then((products) => {
    if (!Array.isArray(products)) {
      throw new AdminApiError('The product API returned an invalid list.')
    }
    return products.map(normalizeAdminProduct)
  })
}

export function getLowStockThreshold(): Promise<number> {
  return requestJson('/api/admin/products/inventory-settings/low-stock-threshold')
}

export function updateLowStockThreshold(threshold: number): Promise<number> {
  return requestJson('/api/admin/products/inventory-settings/low-stock-threshold', 'PATCH', { threshold })
}

export function getAdminProductPreview(slug: string, signal?: AbortSignal): Promise<import('./catalogue').ProductDetailResponse> {
  return requestJson(`/api/admin/products/preview?slug=${encodeURIComponent(slug)}`, 'GET', undefined, signal)
}

export function createAdminProduct(
  product: AdminProductFields,
): Promise<AdminProduct> {
  return requestJson<AdminProductPayload>('/api/admin/products', 'POST', product)
    .then(normalizeAdminProduct)
}

export function createAdminProductWithVariants(
  product: AdminProductFields,
  variants: AdminBulkProductVariantFields[],
): Promise<AdminProduct> {
  return requestJson<AdminProductPayload>('/api/admin/products/bulk', 'POST', {
    product,
    variants: variants.map((variant) => {
      const payload = { ...variant }
      Reflect.deleteProperty(payload, 'id')
      return payload
    }),
  }).then(normalizeAdminProduct)
}

export function updateAdminProduct(
  productId: string,
  product: AdminProductFields,
  status: AdminProductStatus,
): Promise<AdminProduct> {
  return requestJson<AdminProductPayload>(
    `/api/admin/products/${encodeURIComponent(productId)}`,
    'PUT',
    { product, status },
  ).then(normalizeAdminProduct)
}

export function createAdminProductVariant(
  productId: string,
  variant: AdminProductVariantFields,
): Promise<AdminProduct> {
  return requestJson<AdminProductPayload>(
    `/api/admin/products/${encodeURIComponent(productId)}/variants`,
    'POST',
    variant,
  ).then(normalizeAdminProduct)
}

export function updateAdminProductVariant(
  productId: string,
  variantId: string,
  variant: AdminProductVariantFields,
): Promise<AdminProduct> {
  return requestJson<AdminProductPayload>(
    `/api/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
    'PUT',
    variant,
  ).then(normalizeAdminProduct)
}

export function updateAdminProductVariantsInBulk(
  productId: string,
  variants: AdminBulkProductVariantFields[],
): Promise<AdminProduct> {
  return requestJson<AdminProductPayload>(
    `/api/admin/products/${encodeURIComponent(productId)}/variants/bulk`,
    'PUT',
    { variants: variants.map(({ id, ...variant }) => ({ id, variant })) },
  ).then(normalizeAdminProduct)
}

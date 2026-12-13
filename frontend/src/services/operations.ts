import { getApiUrl, getCsrfToken } from './api'
import type { CustomerOrder } from './cart'

export class OperationsApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OperationsApiError'
  }
}

export type OperationsOrderStatus =
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY_FOR_DISPATCH'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'

export type ManualPaymentMethod =
  | 'CASH_ON_DELIVERY'
  | 'MPESA_MANUAL'
  | 'BANK_TRANSFER'
  | 'OTHER'

export interface ManualPaymentRecord {
  id: string
  method: ManualPaymentMethod
  amountKes: number
  transactionReference: string | null
  recordedBy: string
  confirmedAt: string
}

export interface OrderPaymentSummary {
  orderReference: string
  orderTotalKes: number | null
  collectedKes: number
  outstandingKes: number | null
  payments: ManualPaymentRecord[]
}

export interface OperationsOverview {
  ordersAwaitingConfirmationCount: number
  confirmedOrdersCount: number
  ordersInPreparationCount: number
  ordersReadyForDispatchCount: number
  ordersOutForDeliveryCount: number
  deliveredOrdersCount: number
}

export interface OperationsProduct {
  id: string; slug: string; name: string; description: string; shortDescription: string | null
  material: string | null; productColour: string | null; design: string | null; fit: string | null
  occasion: string | null; careInstructions: string | null; status: string; categoryName: string
  categorySlug: string; priceFromKes: number | null; totalAvailableStock: number
  images: Array<{id:string; location:string; altText:string; displayOrder:number}>
  variants: Array<{id:string;sku:string;sizeLabel:string|null;colorName:string|null;priceKes:number;stockOnHand:number;active:boolean;preorderEnabled:boolean}>
}
export interface OperationsOffer { id:string; name:string; discountType:'PERCENT'|'FIXED'; discountValue:number; productId:string|null; productName:string|null; variantId:string|null; sku:string|null; startsAt:string; endsAt:string; active:boolean; state:'ACTIVE'|'SCHEDULED'|'INACTIVE'|'EXPIRED'; createdBy:string; createdAt:string }
export interface OperationsStockHistory {id:string;productName:string;sku:string;sizeLabel:string|null;colorName:string|null;previousStock:number;newStock:number;reason:string;staffName:string;changedAt:string}
export interface OperationsPriceHistory {id:string;productName:string;sku:string;sizeLabel:string|null;colorName:string|null;previousPriceKes:number;newPriceKes:number;staffName:string;changedAt:string}
export interface OperationsIssue {id:string;orderReference:string|null;title:string;details:string;status:'OPEN'|'RESOLVED';createdBy:string;resolvedBy:string|null;createdAt:string;updatedAt:string}
export interface OperationsOfferEvent {id:string;offerName:string;productName:string;sku:string|null;action:string;staffName:string;changedAt:string}
export interface OperationsIssueEvent {id:string;title:string;orderReference:string|null;action:string;staffName:string;changedAt:string}
export interface OperationsOrderEvent {id:string;orderReference:string;fromStatus:string;toStatus:string;staffName:string;changedAt:string}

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
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new OperationsApiError(
      'We could not reach order management. Check your connection and try again.',
    )
  }

  if (!response.ok) {
    let message = 'We could not complete this order update. Please try again.'
    try {
      const problem: unknown = await response.json()
      if (typeof problem === 'object' && problem !== null) {
        const detail = Reflect.get(problem, 'detail')
        const responseMessage = Reflect.get(problem, 'message')
        if (typeof detail === 'string') message = detail
        else if (typeof responseMessage === 'string') message = responseMessage
      }
    } catch {
      message = 'We could not complete this order update. Please try again.'
    }
    throw new OperationsApiError(message)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new OperationsApiError('Order management returned an unreadable response.')
  }
}

export function getOperationsOrders(): Promise<CustomerOrder[]> {
  return request('/api/operations/orders')
}
export function setOperationsOrderDeliveryFee(
  orderReference: string,
  deliveryFeeKes: number,
): Promise<CustomerOrder> {
  return request(
    `/api/operations/orders/${encodeURIComponent(orderReference)}/delivery-fee`,
    'PUT',
    { deliveryFeeKes },
  )
}

export function getOperationsOverview(): Promise<OperationsOverview> {
  return request('/api/operations/overview')
}

export function getOperationsProducts(): Promise<OperationsProduct[]> { return request('/api/operations/products') }
export function getOperationsLowStockThreshold():Promise<number>{return request('/api/operations/products/inventory-settings/low-stock-threshold')}
export function adjustOperationsStock(variantId:string, quantity:number, reason:string):Promise<OperationsProduct[]> { return request(`/api/operations/products/variants/${variantId}/stock`,'PATCH',{quantity,reason}) }
export function setOperationsVariantAvailability(variantId:string, available:boolean):Promise<OperationsProduct[]> { return request(`/api/operations/products/variants/${variantId}/availability`,'PATCH',{available}) }
export function getOperationsStockHistory():Promise<OperationsStockHistory[]> { return request('/api/operations/products/stock-adjustments') }
export function getOperationsPriceHistory():Promise<OperationsPriceHistory[]> { return request('/api/operations/products/price-changes') }
export function getOperationsOffers():Promise<OperationsOffer[]> { return request('/api/operations/offers') }
export function createOperationsOffer(offer:{name:string;discountType:'PERCENT'|'FIXED';discountValue:number;productId:string;variantId:string|null;startsAt:string;endsAt:string}):Promise<OperationsOffer> { return request('/api/operations/offers','POST',offer) }
export function setOperationsOfferActive(id:string,active:boolean):Promise<OperationsOffer> { return request(`/api/operations/offers/${id}/active?active=${active}`,'PATCH') }
export function getOperationsOfferHistory():Promise<OperationsOfferEvent[]> { return request('/api/operations/offers/history') }
export function getOperationsIssues():Promise<OperationsIssue[]> { return request('/api/operations/issues') }
export function getOperationsIssueHistory():Promise<OperationsIssueEvent[]> { return request('/api/operations/issues/history') }
export function getOperationsOrderHistory():Promise<OperationsOrderEvent[]> { return request('/api/operations/activity/orders') }
export function createOperationsIssue(data:{orderReference:string|null;title:string;details:string}):Promise<OperationsIssue> { return request('/api/operations/issues','POST',data) }
export function updateOperationsIssue(id:string,resolved:boolean):Promise<OperationsIssue> { return request(`/api/operations/issues/${id}?resolved=${resolved}`,'PATCH') }

export function updateOperationsOrderStatus(
  orderReference: string,
  status: OperationsOrderStatus,
): Promise<CustomerOrder> {
  return request(
    `/api/operations/orders/${encodeURIComponent(orderReference)}/status`,
    'POST',
    { status },
  )
}

export function getOrderPaymentSummary(
  orderReference: string,
): Promise<OrderPaymentSummary> {
  return request(
    `/api/operations/orders/${encodeURIComponent(orderReference)}/payments`,
  )
}

export function recordManualOrderPayment(
  orderReference: string,
  payment: {
    amountKes: number
    method: ManualPaymentMethod
    transactionReference: string | null
    idempotencyKey: string
  },
): Promise<OrderPaymentSummary> {
  return request(
    `/api/operations/orders/${encodeURIComponent(orderReference)}/payments`,
    'POST',
    payment,
  )
}

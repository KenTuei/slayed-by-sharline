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

export function getOperationsOverview(): Promise<OperationsOverview> {
  return request('/api/operations/overview')
}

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

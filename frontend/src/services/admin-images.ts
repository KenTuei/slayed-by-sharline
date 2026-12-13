import { getApiUrl, getCsrfToken } from './api'

export class AdminImagesApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'AdminImagesApiError'
    this.status = status
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function readErrorBody(response: Response): Promise<string> {
  let message = 'We could not complete this image request. Please try again.'
  try {
    const body: unknown = await response.json()
    if (isRecord(body)) {
      if (typeof body.detail === 'string') message = body.detail
      else if (typeof body.message === 'string') message = body.message
    }
  } catch {
    // ignore parse errors
  }
  return message
}

async function request(
  path: string,
  method: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<Response> {
  const allHeaders: Record<string, string> = { Accept: 'application/json', ...headers }
  if (method !== 'GET') {
    const csrf = await getCsrfToken()
    allHeaders[csrf.headerName] = csrf.token
  }

  let response: Response
  try {
    response = await fetch(getApiUrl(path), {
      method,
      credentials: 'include',
      headers: allHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new AdminImagesApiError(
      'We could not reach the image server. Check your connection and try again.',
    )
  }

  if (!response.ok) {
    throw new AdminImagesApiError(await readErrorBody(response), response.status)
  }
  return response
}

export interface ProductImage {
  id: string
  location: string
  altText: string
  displayOrder: number
}

export interface ProductImageUploadResult {
  id: string
  location: string
  altText: string
  displayOrder: number
}

export async function getProductImages(
  productId: string,
): Promise<ProductImage[]> {
  const response = await request(
    `/api/admin/products/${encodeURIComponent(productId)}/images`,
    'GET',
  )
  const body = (await response.json()) as unknown
  if (!Array.isArray(body)) {
    throw new AdminImagesApiError('The image API returned an invalid response.')
  }
  return body.map((item) => {
    if (!isRecord(item)) {
      throw new AdminImagesApiError('The image API returned an invalid response.')
    }
    return {
      id: String(item.id ?? ''),
      location: String(item.location ?? ''),
      altText: String(item.altText ?? ''),
      displayOrder: Number(item.displayOrder ?? 0),
    }
  })
}

export async function uploadProductImage(
  productId: string,
  file: File,
  altText: string,
  onProgress?: (progress: number) => void,
): Promise<ProductImageUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  if (altText) {
    formData.append('altText', altText)
  }

  const csrf = await getCsrfToken()
  const body = await new Promise<unknown>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', getApiUrl(`/api/admin/products/${encodeURIComponent(productId)}/images`))
    xhr.withCredentials = true
    xhr.setRequestHeader('Accept', 'application/json')
    xhr.setRequestHeader(csrf.headerName, csrf.token)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onerror = () => reject(new AdminImagesApiError(
      'We could not reach the image server. Check your connection and try again.',
    ))
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        try {
          const error = JSON.parse(xhr.responseText) as unknown
          if (isRecord(error)) {
            const message =
              typeof error.detail === 'string' ? error.detail :
                typeof error.message === 'string' ? error.message :
                  'We could not complete this image request. Please try again.'
            reject(new AdminImagesApiError(message, xhr.status))
            return
          }
        } catch {
          // Use a clear fallback when the server does not return JSON.
        }
        reject(new AdminImagesApiError('We could not complete this image request. Please try again.', xhr.status))
        return
      }
      try {
        resolve(JSON.parse(xhr.responseText) as unknown)
      } catch {
        reject(new AdminImagesApiError('The image API returned an unreadable response.'))
      }
    }
    xhr.send(formData)
  })

  if (!isRecord(body)) {
    throw new AdminImagesApiError('The image API returned an invalid response.')
  }
  return {
    id: String(body.id ?? ''),
    location: String(body.location ?? ''),
    altText: String(body.altText ?? ''),
    displayOrder: Number(body.displayOrder ?? 0),
  }
}

export async function deleteProductImage(
  productId: string,
  imageId: string,
): Promise<void> {
  await request(
    `/api/admin/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
    'DELETE',
  )
}

export async function reorderProductImages(
  productId: string,
  imageIds: string[],
): Promise<void> {
  const query = imageIds.map((id) => `imageIds=${encodeURIComponent(id)}`).join('&')
  await request(
    `/api/admin/products/${encodeURIComponent(productId)}/images/order?${query}`,
    'PUT',
  )
}

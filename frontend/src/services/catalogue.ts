export interface CategoryResponse {
  id: string
  slug: string
  name: string
  displayOrder: number
}

export interface ProductImageResponse {
  location: string
  altText: string
  displayOrder: number
}

export interface ProductSummaryResponse {
  id: string
  slug: string
  name: string
  category: CategoryResponse
  priceFromKes: number
  primaryImage: ProductImageResponse | null
  readyStockAvailable: boolean
  preorderAvailable: boolean
}

interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export class CatalogueApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CatalogueApiError'
  }
}

async function getJson<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ?? ''
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}${path}`, { signal })
  } catch {
    if (signal.aborted) {
      throw new DOMException('The request was cancelled.', 'AbortError')
    }

    throw new CatalogueApiError(
      'We could not connect to the shop. Please try again.',
    )
  }

  if (!response.ok) {
    throw new CatalogueApiError(
      'We could not load the catalogue. Please try again.',
    )
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new CatalogueApiError(
      'The catalogue returned an unreadable response. Please try again.',
    )
  }
}

export function getCategories(
  signal: AbortSignal,
): Promise<CategoryResponse[]> {
  return getJson('/api/categories', signal)
}

export async function getProducts(
  categorySlug: string | undefined,
  signal: AbortSignal,
): Promise<ProductSummaryResponse[]> {
  const query = new URLSearchParams({ page: '0', size: '20' })
  if (categorySlug) {
    query.set('category', categorySlug)
  }

  const page = await getJson<PageResponse<ProductSummaryResponse>>(
    `/api/products?${query.toString()}`,
    signal,
  )

  return page.content
}

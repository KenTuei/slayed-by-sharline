export interface CategoryResponse {
  id: string
  slug: string
  name: string
  displayOrder: number
}

export interface ProductImageResponse {
  id: string
  location: string
  altText: string
  displayOrder: number
}

export interface ProductSummaryResponse {
  id: string
  slug: string
  name: string
  shortDescription: string | null
  category: CategoryResponse
  priceFromKes: number
  priceFromOriginalKes: number
  priceFromOnOffer: boolean
  hasPromotionalVariants: boolean
  promotionRevalidateAfterMs: number | null
  promotionalPriceFromKes: number | null
  promotionalPriceFromOriginalKes: number | null
  primaryImage: ProductImageResponse | null
  readyStockAvailable: boolean
  preorderAvailable: boolean
  newArrival: boolean
  featured: boolean
}

export interface ProductVariantResponse {
  id: string
  sku: string
  sizeLabel: string | null
  colorName: string | null
  priceKes: number
  originalPriceKes: number
  onOffer: boolean
  promotionRevalidateAfterMs: number | null
  stockOnHand: number
  active: boolean
  readyStockAvailable: boolean
  preorderAvailable: boolean
}

export interface ProductDetailResponse {
  product: ProductSummaryResponse
  description: string
  material: string | null
  productColour: string | null
  design: string | null
  fit: string | null
  occasion: string | null
  careInstructions: string | null
  images: ProductImageResponse[]
  variants: ProductVariantResponse[]
}

export interface CuratedCombinationResponse {
  id: string
  title: string
  description: string | null
  displayOrder: number
  shoe: ProductSummaryResponse
  handbag: ProductSummaryResponse
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ProductFilters {
  search?: string
  size?: string
  color?: string
  minPrice?: string
  maxPrice?: string
  availability?: string
  sort?: string
  page?: string
  featured?: boolean
  newArrival?: boolean
}

export class CatalogueApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CatalogueApiError'
  }
}

export class CatalogueNotFoundError extends CatalogueApiError {
  constructor(message: string) {
    super(message)
    this.name = 'CatalogueNotFoundError'
  }
}

async function getJson<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ?? ''
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}${path}`, { signal, cache: 'no-store' })
  } catch {
    if (signal.aborted) {
      throw new DOMException('The request was cancelled.', 'AbortError')
    }

    throw new CatalogueApiError(
      'We could not connect to the shop. Please try again.',
    )
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new CatalogueNotFoundError(
        'We could not find that product. It may have been removed from the collection.',
      )
    }

    let message = 'We could not load the catalogue. Please try again.'
    try {
      const problem: unknown = await response.json()
      if (typeof problem === 'object' && problem !== null) {
        const detail = Reflect.get(problem, 'detail')
        const responseMessage = Reflect.get(problem, 'message')
        if (typeof detail === 'string') {
          message = detail
        } else if (typeof responseMessage === 'string') {
          message = responseMessage
        }
      }
    } catch {
      message = 'We could not load the catalogue. Please try again.'
    }

    throw new CatalogueApiError(message)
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

export function getProducts(
  categorySlug: string | undefined,
  filters: ProductFilters,
  signal: AbortSignal,
): Promise<PageResponse<ProductSummaryResponse>> {
  const query = new URLSearchParams({
    page: filters.page || '0',
    size: '20',
    sort: filters.sort || 'newest',
  })
  if (categorySlug) {
    query.set('category', categorySlug)
  }
  if (filters.featured !== undefined) query.set('featured', String(filters.featured))
  if (filters.newArrival !== undefined) query.set('newArrival', String(filters.newArrival))
  for (const key of [
    'search',
    'color',
    'minPrice',
    'maxPrice',
    'availability',
  ] as const) {
    const value = filters[key]?.trim()
    if (value) {
      query.set(key, value)
    }
  }
  if (filters.size?.trim()) {
    query.set('variantSize', filters.size.trim())
  }

  return getJson<PageResponse<ProductSummaryResponse>>(
    `/api/products?${query.toString()}`,
    signal,
  )
}

export function getProduct(
  slug: string,
  signal: AbortSignal,
): Promise<ProductDetailResponse> {
  return getJson(`/api/products/${encodeURIComponent(slug)}`, signal)
}

export function getCuratedCombinations(
  signal: AbortSignal,
): Promise<CuratedCombinationResponse[]> {
  return getJson('/api/curated-combinations', signal)
}

import type { CategoryResponse } from '../services/catalogue'

export const EU_SHOE_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'] as const

export const FOOTWEAR_CATEGORY_SLUGS = new Set([
  'womens-shoes',
  'mens-shoes',
  'sporty-footwear',
])

export function isFootwearCategory(categorySlug: string) {
  return FOOTWEAR_CATEGORY_SLUGS.has(categorySlug)
}

export function initialProductCategory(categories: CategoryResponse[]) {
  return categories[0]?.slug ?? ''
}

export function canStartProductCreation(categories: CategoryResponse[], isCategoryLoading: boolean) {
  return !isCategoryLoading && categories.some((category) => category.slug.trim().length > 0)
}

export async function settleCatalogueRequest<T>(request: Promise<T>): Promise<PromiseSettledResult<T>> {
  try {
    return { status: 'fulfilled', value: await request }
  } catch (reason) {
    return { status: 'rejected', reason }
  }
}

import type { AdminProductImage, AdminProductVariant } from './admin'

type ProductCollectionFields = {
  images?: unknown
  variants?: unknown
}

export function getAdminProductCollections(product: ProductCollectionFields) {
  const images = Array.isArray(product.images)
    ? product.images as AdminProductImage[]
    : []
  const variants = Array.isArray(product.variants)
    ? product.variants as AdminProductVariant[]
    : []

  return {
    images,
    variants,
    primaryImage: images[0] ?? null,
    hasImage: images.length > 0,
  }
}

export function normalizeAdminProduct<T extends ProductCollectionFields>(
  product: T,
): Omit<T, 'images' | 'variants'> & { images: AdminProductImage[]; variants: AdminProductVariant[] } {
  const { images, variants } = getAdminProductCollections(product)
  return { ...product, images, variants }
}

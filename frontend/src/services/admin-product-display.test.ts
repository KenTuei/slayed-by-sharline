import { describe, expect, it } from 'vitest'
import { getAdminProductCollections, normalizeAdminProduct } from './admin-product-display'

describe('admin product response collections', () => {
  it('uses empty collections and keeps the missing-image state when fields are absent', () => {
    const product = normalizeAdminProduct({
      id: 'product-1',
      images: undefined,
      variants: undefined,
    })

    expect(product.images).toEqual([])
    expect(product.variants).toEqual([])
    expect(getAdminProductCollections(product)).toMatchObject({
      primaryImage: null,
      hasImage: false,
    })
  })

  it('uses the first real image as the primary thumbnail', () => {
    const image = {
      id: 'image-1',
      location: '/approved-product-image.webp',
      altText: 'Approved product photo',
      displayOrder: 0,
    }

    expect(getAdminProductCollections({ images: [image] }).primaryImage).toEqual(image)
    expect(getAdminProductCollections({ images: [] }).hasImage).toBe(false)
  })
})

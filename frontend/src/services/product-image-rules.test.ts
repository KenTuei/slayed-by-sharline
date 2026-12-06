import { describe, expect, it } from 'vitest'
import {
  MAX_PRODUCT_IMAGE_BYTES,
  makePrimaryImageOrder,
  moveImageInOrder,
  sortProductImages,
  validateProductImageSelection,
} from './product-image-rules'

describe('product image selection rules', () => {
  it('accepts JPEG, PNG and WebP files up to the size limit', () => {
    const result = validateProductImageSelection([
      { name: 'shoe.jpg', type: 'image/jpeg', size: MAX_PRODUCT_IMAGE_BYTES },
      { name: 'shoe.png', type: 'image/png', size: 100 },
      { name: 'shoe.webp', type: 'image/webp', size: 100 },
      { name: 'script.svg', type: 'image/svg+xml', size: 100 },
      { name: 'large.jpg', type: 'image/jpeg', size: MAX_PRODUCT_IMAGE_BYTES + 1 },
    ], 5)

    expect(result.selected.map((file) => file.name)).toEqual([
      'shoe.jpg', 'shoe.png', 'shoe.webp',
    ])
    expect(result.unsupportedCount).toBe(1)
    expect(result.oversizedCount).toBe(1)
  })

  it('limits selection to the remaining slots', () => {
    const result = validateProductImageSelection(
      Array.from({ length: 4 }, (_, index) => ({
        name: `photo-${index}.jpg`,
        type: 'image/jpeg',
        size: 100,
      })),
      2,
    )

    expect(result.selected).toHaveLength(2)
    expect(result.excessCount).toBe(2)
  })
})

describe('product gallery order rules', () => {
  it('sorts gallery images by their display order', () => {
    expect(sortProductImages([
      { id: 'side', displayOrder: 1 },
      { id: 'front', displayOrder: 0 },
    ]).map((image) => image.id)).toEqual(['front', 'side'])
  })

  it('moves an image within bounds and makes the selected image primary', () => {
    expect(moveImageInOrder(['front', 'side', 'back'], 'side', 1))
      .toEqual(['front', 'back', 'side'])
    expect(moveImageInOrder(['front', 'side'], 'front', -1))
      .toEqual(['front', 'side'])
    expect(makePrimaryImageOrder(['front', 'side', 'back'], 'back'))
      .toEqual(['back', 'front', 'side'])
  })
})

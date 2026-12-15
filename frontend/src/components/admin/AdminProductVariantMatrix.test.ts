import { describe, expect, it } from 'vitest'
import { generateVariantCombinations, hasUnreasonedStockChanges, previewVariantSku } from './admin-product-variant-matrix-model'

describe('product variant matrix generation', () => {
  it('creates every selected footwear size and colour combination', () => {
    expect(generateVariantCombinations('womens-shoes', ['36', '37'], ['Black', 'Brown'])).toEqual([
      { sizeLabel: '36', colorName: 'Black' },
      { sizeLabel: '36', colorName: 'Brown' },
      { sizeLabel: '37', colorName: 'Black' },
      { sizeLabel: '37', colorName: 'Brown' },
    ])
  })

  it('does not apply shoe sizes to handbag combinations', () => {
    expect(generateVariantCombinations('handbags', ['36', '37'], ['Tan', 'Black'])).toEqual([
      { sizeLabel: null, colorName: 'Tan' },
      { sizeLabel: null, colorName: 'Black' },
    ])
    expect(generateVariantCombinations('handbags', [], [])).toEqual([
      { sizeLabel: null, colorName: null },
    ])
  })

  it('previews a stable SKU label for each combination', () => {
    expect(previewVariantSku('classic-brown-shoe', '38', 'Black'))
      .toBe('SBS-CLASSIC-BROWN-SHOE-BLACK-38')
  })

  it('requires a reason when existing stock changes or a new variant starts with stock', () => {
    const existing = [{ id: 'variant-1', stockOnHand: 4 }]

    expect(hasUnreasonedStockChanges(existing, [{ id: 'variant-1', stockOnHand: 5 }])).toBe(true)
    expect(hasUnreasonedStockChanges(existing, [{ id: 'variant-1', stockOnHand: 4 }])).toBe(false)
    expect(hasUnreasonedStockChanges(existing, [{ id: null, stockOnHand: 1 }])).toBe(true)
    expect(hasUnreasonedStockChanges(existing, [{ id: null, stockOnHand: 0 }])).toBe(false)
  })
})

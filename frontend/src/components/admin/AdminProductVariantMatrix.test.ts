import { describe, expect, it } from 'vitest'
import { generateVariantCombinations, previewVariantSku } from './admin-product-variant-matrix-model'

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
})

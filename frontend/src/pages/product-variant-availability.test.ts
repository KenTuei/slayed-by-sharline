import { describe, expect, it } from 'vitest'
import { isProductVariantOrderable } from './product-variant-availability'
import type { ProductVariantResponse } from '../services/catalogue'

const variant = (readyStockAvailable: boolean, preorderAvailable: boolean) => ({
  id: 'variant', sku: 'SKU', sizeLabel: '38', colorName: 'Black', priceKes: 1200,
  originalPriceKes: 1200, onOffer: false, readyStockAvailable, preorderAvailable,
}) as ProductVariantResponse

describe('product variant storefront availability', () => {
  it('allows ready stock and explicitly enabled preorders', () => {
    expect(isProductVariantOrderable(variant(true, false))).toBe(true)
    expect(isProductVariantOrderable(variant(false, true))).toBe(true)
  })

  it('keeps a zero stock option unavailable unless preorder is enabled', () => {
    expect(isProductVariantOrderable(variant(false, false))).toBe(false)
  })
})

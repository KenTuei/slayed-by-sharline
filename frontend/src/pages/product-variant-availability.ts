import type { ProductVariantResponse } from '../services/catalogue'

export function isProductVariantOrderable(variant: ProductVariantResponse) {
  return variant.readyStockAvailable || variant.preorderAvailable
}

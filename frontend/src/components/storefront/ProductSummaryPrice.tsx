import type { ProductSummaryResponse } from '../../services/catalogue'
import { PromotionPrice } from './PromotionPrice'

interface ProductSummaryPriceProps {
  product: ProductSummaryResponse
  formatPrice: (amount: number) => string
}

export function ProductSummaryPrice({ product, formatPrice }: ProductSummaryPriceProps) {
  if (product.priceFromOnOffer) {
    return (
      <PromotionPrice
        prefix="From"
        priceKes={product.priceFromKes}
        originalPriceKes={product.priceFromOriginalKes}
        onOffer
        formatPrice={formatPrice}
      />
    )
  }

  return (
    <div>
      <PromotionPrice
        prefix="From"
        priceKes={product.priceFromKes}
        originalPriceKes={product.priceFromOriginalKes}
        onOffer={false}
        formatPrice={formatPrice}
      />
      {product.hasPromotionalVariants &&
        product.promotionalPriceFromKes !== null &&
        product.promotionalPriceFromOriginalKes !== null && (
          <PromotionPrice
            prefix="Offer from · selected options"
            priceKes={product.promotionalPriceFromKes}
            originalPriceKes={product.promotionalPriceFromOriginalKes}
            onOffer
            formatPrice={formatPrice}
          />
        )}
    </div>
  )
}

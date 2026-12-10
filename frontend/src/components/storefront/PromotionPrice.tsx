interface PromotionPriceProps {
  priceKes: number
  originalPriceKes: number
  onOffer: boolean
  selectedOptionsOnOffer?: boolean
  prefix?: string
  formatPrice: (amount: number) => string
}

export function PromotionPrice({
  priceKes,
  originalPriceKes,
  onOffer,
  selectedOptionsOnOffer = false,
  prefix,
  formatPrice,
}: PromotionPriceProps) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {prefix && <span className="font-normal text-mocha">{prefix}</span>}
      <strong className="font-semibold text-brown">{formatPrice(priceKes)}</strong>
      {onOffer && originalPriceKes > priceKes && (
        <span className="text-xs text-mocha line-through" aria-label={`Was ${formatPrice(originalPriceKes)}`}>
          {formatPrice(originalPriceKes)}
        </span>
      )}
      {(onOffer || selectedOptionsOnOffer) && (
        <span className="sbs-offer-badge rounded-full border border-[#16A34A] bg-[#16A34A] px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-white">
          {onOffer ? 'On offer' : 'Selected options on offer'}
        </span>
      )}
    </div>
  )
}

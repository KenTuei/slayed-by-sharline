import type { ChangeEvent, Dispatch, SetStateAction } from 'react'
import type { DeliveryDetails } from '../services/cart'

export function updateCheckoutFieldFromEvent(
  fieldKey: keyof DeliveryDetails,
  event: ChangeEvent<HTMLInputElement>,
  setDetails: Dispatch<SetStateAction<DeliveryDetails>>,
) {
  const value = event.currentTarget.value
  setDetails((current) => ({ ...current, [fieldKey]: value }))
}

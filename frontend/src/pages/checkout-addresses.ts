import type { DeliveryDetails } from '../services/cart'
import type { CustomerAddress } from '../services/customer'

export const checkoutFieldMaxLength: Record<keyof DeliveryDetails, number> = {
  customerName: 150,
  customerEmail: 254,
  customerPhone: 30,
  streetAddress: 200,
  areaEstate: 120,
  buildingOrLandmark: 160,
}

export function applySavedDeliveryAddress(
  details: DeliveryDetails,
  address: CustomerAddress,
): DeliveryDetails {
  return {
    ...details,
    customerPhone: address.customerPhone,
    streetAddress: address.streetAddress,
    areaEstate: address.areaEstate,
    buildingOrLandmark: address.buildingOrLandmark,
  }
}

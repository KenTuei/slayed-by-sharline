import { describe, expect, it } from 'vitest'
import type { DeliveryDetails } from '../services/cart'
import type { CustomerAddress } from '../services/customer'
import { applySavedDeliveryAddress, checkoutFieldMaxLength } from './checkout-addresses'

const details: DeliveryDetails = {
  customerName: 'A customer',
  customerEmail: 'customer@example.test',
  customerPhone: '',
  streetAddress: '',
  areaEstate: '',
  buildingOrLandmark: '',
}

const address: CustomerAddress = {
  id: 'address-id',
  label: 'Home',
  customerPhone: '+254712345678',
  streetAddress: '12 Example Road',
  areaEstate: 'Westlands',
  buildingOrLandmark: 'Example Apartments',
  isDefault: true,
  createdAt: '2026-12-14T10:00:00Z',
}

describe('checkout saved-address support', () => {
  it('fills the phone and delivery fields without replacing customer identity', () => {
    expect(applySavedDeliveryAddress(details, address)).toEqual({
      ...details,
      customerPhone: address.customerPhone,
      streetAddress: address.streetAddress,
      areaEstate: address.areaEstate,
      buildingOrLandmark: address.buildingOrLandmark,
    })
  })

  it('uses checkout-compatible address field limits', () => {
    expect(checkoutFieldMaxLength).toEqual({
      customerName: 150,
      customerEmail: 254,
      customerPhone: 30,
      streetAddress: 200,
      areaEstate: 120,
      buildingOrLandmark: 160,
    })
  })
})

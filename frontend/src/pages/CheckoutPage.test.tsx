import type { ChangeEvent, SetStateAction } from 'react'
import { describe, expect, it } from 'vitest'
import { updateCheckoutFieldFromEvent } from './checkout-field-change'
import type { DeliveryDetails } from '../services/cart'

describe('checkout delivery field changes', () => {
  it('captures the field value before the deferred state update runs', () => {
    let currentTarget: { value: string } | null = { value: 'Westlands' }
    const event = {
      get currentTarget() {
        if (currentTarget === null) {
          throw new Error('The event currentTarget is no longer available')
        }
        return currentTarget
      },
    } as unknown as ChangeEvent<HTMLInputElement>
    const updates: Array<SetStateAction<DeliveryDetails>> = []

    updateCheckoutFieldFromEvent('areaEstate', event, (update) => {
      updates.push(update)
    })
    currentTarget = null

    expect(updates).toHaveLength(1)
    const update = updates[0]
    expect(typeof update).toBe('function')
    if (typeof update !== 'function') throw new Error('Expected a functional update')

    expect(
      update({
        customerName: 'Test Customer',
        customerEmail: 'test@example.test',
        customerPhone: '',
        streetAddress: '',
        areaEstate: '',
        buildingOrLandmark: '',
      }),
    ).toEqual({
      customerName: 'Test Customer',
      customerEmail: 'test@example.test',
      customerPhone: '',
      streetAddress: '',
      areaEstate: 'Westlands',
      buildingOrLandmark: '',
    })
  })
})

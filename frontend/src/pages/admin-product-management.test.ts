import { describe, expect, it } from 'vitest'
import {
  EU_SHOE_SIZES,
  canStartProductCreation,
  initialProductCategory,
  isFootwearCategory,
  settleCatalogueRequest,
} from './admin-product-management'
import type { CategoryResponse } from '../services/catalogue'

const categories: CategoryResponse[] = [
  { id: 'shoes', slug: 'womens-shoes', name: "Women's Shoes", displayOrder: 1 },
  { id: 'bags', slug: 'handbags', name: 'Handbags', displayOrder: 2 },
]

describe('admin product management', () => {
  it('opens creation when a valid category is available and seeds its category', () => {
    expect(canStartProductCreation(categories, false)).toBe(true)
    expect(initialProductCategory(categories)).toBe('womens-shoes')
  })

  it('keeps creation disabled while categories load or when none are valid', () => {
    expect(canStartProductCreation(categories, true)).toBe(false)
    expect(canStartProductCreation([], false)).toBe(false)
    expect(canStartProductCreation([{ ...categories[0], slug: ' ' }], false)).toBe(false)
  })

  it('settles each request independently without waiting for the other request', async () => {
    let rejectProducts: (reason: Error) => void = () => undefined
    const products = settleCatalogueRequest(new Promise<never>((_resolve, reject) => { rejectProducts = reject }))
    const categoryResult = await settleCatalogueRequest(Promise.resolve(categories))
    expect(categoryResult).toEqual({ status: 'fulfilled', value: categories })
    rejectProducts(new Error('admin session expired'))
    expect(await products).toMatchObject({ status: 'rejected' })

    expect(await settleCatalogueRequest(Promise.reject(new Error('categories unavailable'))))
      .toMatchObject({ status: 'rejected' })
  })

  it('offers the full EU 36–45 run only for footwear categories', () => {
    expect(EU_SHOE_SIZES).toEqual(['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'])
    expect(isFootwearCategory('womens-shoes')).toBe(true)
    expect(isFootwearCategory('mens-shoes')).toBe(true)
    expect(isFootwearCategory('sporty-footwear')).toBe(true)
    expect(isFootwearCategory('handbags')).toBe(false)
  })
})

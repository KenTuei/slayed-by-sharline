import { describe, expect, it } from 'vitest'
import { parseQuantityInput } from './quantity-input'

describe('parseQuantityInput', () => {
  it('allows the input to be temporarily blank while the user retypes', () => {
    expect(parseQuantityInput('')).toBeNull()
    expect(parseQuantityInput('4')).toBe(4)
  })

  it('accepts only whole quantities from 1 through 99', () => {
    expect(parseQuantityInput('1')).toBe(1)
    expect(parseQuantityInput('99')).toBe(99)
    expect(parseQuantityInput('0')).toBeNull()
    expect(parseQuantityInput('100')).toBeNull()
    expect(parseQuantityInput('1.5')).toBeNull()
  })
})

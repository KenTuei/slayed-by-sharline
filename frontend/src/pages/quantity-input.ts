/** Returns a cart-safe quantity, or null while the value is blank/invalid. */
export function parseQuantityInput(value: string): number | null {
  if (!/^\d+$/.test(value)) return null
  const quantity = Number(value)
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= 99
    ? quantity
    : null
}

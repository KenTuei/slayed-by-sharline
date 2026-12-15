import type { AdminProduct, AdminProductVariant } from '../../services/admin'
import { EU_SHOE_SIZES, isFootwearCategory } from '../../pages/admin-product-management'

export function valueKey(size: string | null, color: string | null) {
  return `${(size ?? '').trim().toLocaleLowerCase()}|${(color ?? '').trim().toLocaleLowerCase()}`
}

export function uniqueValues(values: Array<string | null | undefined>) {
  const found = new Set<string>()
  return values.map((value) => value?.trim() ?? '').filter((value) => {
    const normalized = value.toLocaleLowerCase()
    if (!value || found.has(normalized)) return false
    found.add(normalized)
    return true
  })
}

export function previewVariantSku(slug: string, size: string | null, color: string | null) {
  const token = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'OPTION'
  return `SBS-${token(slug)}-${token(color ?? 'STD')}-${token(size ?? 'ONE')}`
}

export function generateVariantCombinations(categorySlug: string, sizes: string[], colors: string[]) {
  const sizeOptions: Array<string | null> = isFootwearCategory(categorySlug) ? sizes : [null]
  const colorOptions: Array<string | null> = colors.length > 0 ? colors : [null]
  return sizeOptions.flatMap((size) => colorOptions.map((color) => ({ sizeLabel: size, colorName: color })))
}

export type MatrixRow = {
  key: string
  sizeLabel: string | null
  colorName: string | null
  existing: AdminProductVariant | undefined
}

export function hasUnreasonedStockChanges(
	existingVariants: ReadonlyArray<Pick<AdminProductVariant, 'id' | 'stockOnHand'>>,
	drafts: ReadonlyArray<{ id: string | null; stockOnHand: number }>,
) {
	const existingById = new Map(existingVariants.map((variant) => [variant.id, variant.stockOnHand]))
	return drafts.some((draft) => {
		const existingStock = draft.id === null ? undefined : existingById.get(draft.id)
		return existingStock === undefined
			? draft.stockOnHand > 0
			: existingStock !== draft.stockOnHand
	})
}

export function variantRows(product: AdminProduct | null, categorySlug: string, sizes: string[], colors: string[]) {
  const footwear = isFootwearCategory(categorySlug)
  const existingByKey = new Map((product?.variants ?? []).map((variant) => [valueKey(variant.sizeLabel, variant.colorName), variant]))
  const rows: MatrixRow[] = generateVariantCombinations(categorySlug, sizes, colors)
    .map(({ sizeLabel, colorName }) => ({ key: valueKey(sizeLabel, colorName), sizeLabel, colorName, existing: existingByKey.get(valueKey(sizeLabel, colorName)) }))
  for (const variant of product?.variants ?? []) {
    const key = valueKey(variant.sizeLabel, variant.colorName)
    const selectedColor = !variant.colorName || colors.some((color) => color.toLocaleLowerCase() === variant.colorName?.toLocaleLowerCase())
    const legacySize = footwear
      ? !variant.sizeLabel || !EU_SHOE_SIZES.includes(variant.sizeLabel as typeof EU_SHOE_SIZES[number])
      : Boolean(variant.sizeLabel)
    if (selectedColor && legacySize && !rows.some((row) => row.key === key)) {
      rows.push({ key, sizeLabel: variant.sizeLabel, colorName: variant.colorName, existing: variant })
    }
  }
  return rows
}

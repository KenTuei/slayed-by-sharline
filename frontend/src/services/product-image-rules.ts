export const MAX_PRODUCT_IMAGES = 5
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024

export interface ImageFileCandidate {
  type: string
  size: number
}

export function validateProductImageSelection<T extends ImageFileCandidate>(
  files: readonly T[],
  remainingSlots: number,
) {
  const supported = files.filter((file) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
  )
  const acceptable = supported.filter((file) => file.size <= MAX_PRODUCT_IMAGE_BYTES)
  const slotLimit = Math.max(0, Math.floor(remainingSlots))
  const selected = acceptable.slice(0, slotLimit)

  return {
    selected,
    unsupportedCount: files.length - supported.length,
    oversizedCount: supported.length - acceptable.length,
    excessCount: acceptable.length - selected.length,
  }
}

export function sortProductImages<T extends { displayOrder: number }>(images: readonly T[]): T[] {
  return [...images].sort((first, second) => first.displayOrder - second.displayOrder)
}

export function moveImageInOrder(
  imageIds: readonly string[],
  imageId: string,
  direction: -1 | 1,
): string[] {
  const currentIndex = imageIds.indexOf(imageId)
  const nextIndex = currentIndex + direction
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= imageIds.length) return [...imageIds]

  const next = [...imageIds]
  ;[next[currentIndex], next[nextIndex]] = [next[nextIndex], next[currentIndex]]
  return next
}

export function makePrimaryImageOrder(imageIds: readonly string[], primaryId: string): string[] {
  if (!imageIds.includes(primaryId)) return [...imageIds]
  return [primaryId, ...imageIds.filter((id) => id !== primaryId)]
}

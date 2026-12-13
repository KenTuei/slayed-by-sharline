import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import {
  deleteProductImage,
  getProductImages,
  reorderProductImages,
  type ProductImage,
  uploadProductImage,
} from '../services/admin-images'
import { getAdminProducts } from '../services/admin'
import type { AdminProduct } from '../services/admin'
import {
  makePrimaryImageOrder,
  MAX_PRODUCT_IMAGES,
  moveImageInOrder,
  sortProductImages,
  validateProductImageSelection,
} from '../services/product-image-rules'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'

const MAX_IMAGES = MAX_PRODUCT_IMAGES
const STOCK_PHOTO_PREFIX = 'Representative stock photo:'

function isStockPhoto(image: ProductImage) {
  return image.altText.startsWith(STOCK_PHOTO_PREFIX)
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'We could not complete that image update.'
}

export function AdminProductImagesPage({ embedded = false, product }: { embedded?: boolean; product?: AdminProduct }) {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [selectedProductId, setSelectedProductId] = useState<string | null>(product?.id ?? null)
  const [images, setImages] = useState<ProductImage[]>([])
  const [isLoadingProducts, setIsLoadingProducts] = useState(!embedded)
  const [isLoadingImages, setIsLoadingImages] = useState(Boolean(embedded && product?.id))
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [filePreviews, setFilePreviews] = useState<string[]>([])
  const previewByFile = useRef(new WeakMap<File, string>())
  const previewUrls = useRef<string[]>([])
  const uploadedFiles = useRef(new Set<File>())
  const [reordering, setReordering] = useState(false)
  const [reorderDraft, setReorderDraft] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { productId: routeProductId } = useParams<{ productId: string }>()
  const productId = embedded ? product?.id : routeProductId

  const selectedProduct =
    product ?? products.find((item) => item.id === selectedProductId) ?? null
  const categories = Array.from(new Map(products.map((product) => [product.category.slug, product.category.name])))
  const visibleProducts = products.filter((product) => {
    const query = searchTerm.trim().toLowerCase()
    const matchesSearch = !query || product.name.toLowerCase().includes(query) ||
      product.category.name.toLowerCase().includes(query) ||
      product.variants.some((variant) => variant.sku.toLowerCase().includes(query))
    return matchesSearch && (!categoryFilter || product.category.slug === categoryFilter)
  })
  const displayImages = reordering
    ? reorderDraft.map((id) => images.find((image) => image.id === id)).filter((image): image is ProductImage => Boolean(image))
    : images

  useEffect(() => {
    let active = true
    if (embedded) {
      return () => { active = false }
    }
    getAdminProducts()
      .then((loadedProducts) => {
        if (active) setProducts(loadedProducts)
        if (productId) {
          if (active) setIsLoadingImages(true)
          setSelectedProductId(productId)
        }
      })
      .catch((loadError) => {
        if (active) setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false)
      })
    return () => {
      active = false
    }
  }, [productId, embedded, product?.id])

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  useEffect(() => {
    if (!selectedProductId) return
    let active = true
    getProductImages(selectedProductId)
      .then((loaded) => { if (active) setImages(sortProductImages(loaded)) })
      .catch((loadError) => { if (active) setError(getErrorMessage(loadError)) })
      .finally(() => { if (active) setIsLoadingImages(false) })
    return () => { active = false }
  }, [selectedProductId])

  const reloadImages = async () => {
    if (!selectedProductId) return
    setIsLoadingImages(true)
    setError('')
    try {
      setImages(sortProductImages(await getProductImages(selectedProductId)))
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setIsLoadingImages(false)
    }
  }

  const selectProduct = (product: AdminProduct) => {
    if (isUploading) return
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current = []
    uploadedFiles.current.clear()
    setSelectedFiles([])
    setFilePreviews([])
    setIsLoadingImages(true)
    setSelectedProductId(product.id)
    setReordering(false)
    setImages([])
    setError('')
    setNotice('')
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    const realImageCount = images.filter((image) => !isStockPhoto(image)).length
    const selection = validateProductImageSelection(files, MAX_IMAGES - realImageCount)
    const messages = [
      selection.unsupportedCount > 0 ? 'Only JPEG, PNG and WebP images are allowed.' : '',
      selection.oversizedCount > 0 ? 'Images must be 5 MB or smaller.' : '',
      selection.excessCount > 0 ? `This product has room for ${MAX_IMAGES - realImageCount} more image(s).` : '',
    ].filter(Boolean)
    setError(messages.join(' '))
    const withinLimit = selection.selected

    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current = withinLimit.map((file) => URL.createObjectURL(file))
    withinLimit.forEach((file, index) => previewByFile.current.set(file, previewUrls.current[index]))
    uploadedFiles.current.clear()

    setSelectedFiles(withinLimit)
    setFilePreviews([...previewUrls.current])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeSelectedFile = (file: File) => {
    const url = previewByFile.current.get(file)
    if (url) URL.revokeObjectURL(url)
    previewUrls.current = previewUrls.current.filter((item) => item !== url)
    const index = selectedFiles.indexOf(file)
    setFilePreviews((current) => current.filter((_, itemIndex) => itemIndex !== index))
    uploadedFiles.current.delete(file)
    setSelectedFiles((current) => current.filter((item) => item !== file))
  }

  const handleUpload = async () => {
    if (!selectedProductId || selectedFiles.length === 0) return

    setIsUploading(true)
    setError('')
    setNotice('')
    const progress: Record<string, number> = {}
    selectedFiles.forEach((file) => (progress[file.name] = uploadedFiles.current.has(file) ? 100 : 0))
    setUploadProgress(progress)

    let uploadedNow = 0
    let failedFileName = ''
    try {
      for (let index = 0; index < selectedFiles.length; index += 1) {
        const file = selectedFiles[index]
        if (uploadedFiles.current.has(file)) continue
        failedFileName = file.name
        const result = await uploadProductImage(
          selectedProductId,
          file,
          `Product view ${images.filter((image) => !isStockPhoto(image)).length + uploadedFiles.current.size + 1}`,
          (percent) => {
            window.dispatchEvent(new Event('sbs-user-activity'))
            setUploadProgress((current) => ({ ...current, [file.name]: percent }))
          },
        )
        uploadedNow += 1
        uploadedFiles.current.add(file)
        failedFileName = ''
        setUploadProgress((current) => ({ ...current, [file.name]: 100 }))
        setImages((current) => {
          const next = [...current.filter((image) => !isStockPhoto(image)), result]
          return sortProductImages(next)
        })
      }

      previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
      previewUrls.current = []
      uploadedFiles.current.clear()
      setSelectedFiles([])
      setFilePreviews([])
      setNotice(
        selectedFiles.length === 1
          ? 'Image uploaded successfully.'
          : `Uploaded ${selectedFiles.length} images.`,
      )
    } catch (uploadError) {
      const authenticationHint = uploadError instanceof Error && 'status' in uploadError && uploadError.status === 401
        ? ' Your sign-in may have expired. Sign in again before retrying; successful uploads are retained and will not be uploaded again.'
        : ''
      setError(`${uploadedNow ? `Uploaded ${uploadedNow} image${uploadedNow === 1 ? '' : 's'}. ` : ''}${failedFileName ? `${failedFileName} was not uploaded. ` : ''}${getErrorMessage(uploadError)}${authenticationHint}`)
    } finally {
      setIsUploading(false)
      if (uploadedFiles.current.size === 0) setUploadProgress({})
    }
  }

  const handleDelete = async (image: ProductImage) => {
    if (reordering || isUploading) return
    if (!confirm(`Delete this product photograph? This cannot be undone.`)) return
    if (!selectedProductId) return

    setError('')
    try {
      await deleteProductImage(selectedProductId, image.id)
      setImages((current) => current.filter((item) => item.id !== image.id))
      setNotice('Image deleted.')
    } catch (deleteError) {
      setError(getErrorMessage(deleteError))
    }
  }

  const startReorder = () => {
    setReordering(true)
    setReorderDraft(images.map((image) => image.id))
  }

  const cancelReorder = () => {
    setReordering(false)
    setReorderDraft(images.map((image) => image.id))
  }

  const moveImage = (id: string, direction: -1 | 1) => {
    setReorderDraft((current) => moveImageInOrder(current, id, direction))
  }

  const saveReorder = async () => {
    if (!selectedProductId) return
    setError('')
    try {
      await reorderProductImages(selectedProductId, reorderDraft)
      setImages(sortProductImages(images.map((image) => {
        const newOrder = reorderDraft.indexOf(image.id)
        return { ...image, displayOrder: newOrder }
      })))
      setNotice('Image order saved.')
      setReordering(false)
    } catch (reorderError) {
      setError(getErrorMessage(reorderError))
    }
  }

  const setPrimaryImage = async (image: ProductImage) => {
    if (!selectedProductId || reordering || isUploading || image.id === images[0]?.id) return
    setError('')
    try {
      const order = makePrimaryImageOrder(images.map((item) => item.id), image.id)
      await reorderProductImages(selectedProductId, order)
      setImages(sortProductImages(images.map((item) => ({
        ...item,
        displayOrder: order.indexOf(item.id),
      }))))
      setNotice('Primary photograph updated.')
    } catch (orderError) {
      setError(getErrorMessage(orderError))
    }
  }

  const occupiedSlots = images.filter((image) => !isStockPhoto(image)).length
  const remainingSlots = Math.max(0, MAX_IMAGES - occupiedSlots)

  return (
    <section className={embedded ? 'mt-6' : 'py-10 sm:px-6 sm:py-12'}>
      <PageContainer className={embedded ? '!max-w-none !px-0' : ''}>
        {!embedded && <AdminPageHeader eyebrow="Product images" title="Product photography" description="Upload up to five photographs per product. The first image is used as the product card cover; all images appear in the product detail gallery." />}

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => {
                setError('')
                if (selectedProductId) void reloadImages()
              }}
              className="font-semibold underline"
            >
              {selectedProductId ? 'Reload images' : 'Dismiss'}
            </button>
          </div>
        )}
        {notice && (
          <p
            role="status"
            className="mt-6 border border-mocha/30 bg-white/70 p-4 text-sm text-brown"
          >
            {notice}
          </p>
        )}

        <div className="mt-7 grid gap-6">
          {!embedded && <section aria-labelledby="product-list-title" className="admin-surface rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-4 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="product-list-title" className="font-display text-2xl text-brown">
                Catalogue
              </h2>
              <span className="text-xs text-mocha">
                {visibleProducts.length} of {products.length} products
              </span>
            </div>
            <label className="mt-4 block text-sm text-mocha">
              Search by product name or SKU
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search catalogue"
                className="mt-2 min-h-11 w-full rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm text-brown placeholder:text-mocha/60"
              />
            </label>
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter products by category">
              <button type="button" onClick={() => setCategoryFilter('')} aria-pressed={!categoryFilter} className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${!categoryFilter ? 'border-[#38271f] bg-[#38271f] text-[#f5efe5]' : 'border-[#dfd0bf] bg-white text-[#6f5b4d] hover:bg-[#f8f3ec]'}`}>All categories</button>
              {categories.map(([slug, name]) => <button key={slug} type="button" onClick={() => setCategoryFilter(slug)} aria-pressed={categoryFilter === slug} className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${categoryFilter === slug ? 'border-[#38271f] bg-[#38271f] text-[#f5efe5]' : 'border-[#dfd0bf] bg-white text-[#6f5b4d] hover:bg-[#f8f3ec]'}`}>{name}</button>)}
            </div>
            {isLoadingProducts ? (
              <p role="status" className="py-10 text-sm text-mocha">
                Loading products…
              </p>
            ) : products.length === 0 ? (
              <div className="mt-4 border border-sand/50 bg-white/60 p-5 text-sm leading-6 text-mocha">
                No products have been entered. Add products in the catalogue before
                uploading images.
              </div>
            ) : visibleProducts.length === 0 ? (
              <p className="mt-4 rounded-xl border border-[#eadfd2] bg-[#f8f3ec] p-4 text-sm text-mocha">No products match these filters.</p>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                {visibleProducts.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => selectProduct(product)}
                      disabled={isUploading || reordering}
                      aria-current={
                        product.id === selectedProductId ? 'true' : undefined
                      }
                      className={`group w-full overflow-hidden rounded-xl border text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] ${
                        product.id === selectedProductId
                          ? 'border-[#b29269] bg-[#f8f3ec] shadow-[0_8px_24px_rgba(56,39,31,0.12)] ring-1 ring-[#c6a77b]/35'
                          : 'border-[#eadfd2] bg-white hover:-translate-y-0.5 hover:border-[#c6a77b] hover:shadow-[0_10px_26px_rgba(56,39,31,0.08)]'
                      }`}
                    >
                      {product.images[0] ? <img src={product.images[0].location} alt={product.name} loading="lazy" className="aspect-[4/3] w-full bg-[#eee5da] object-cover" /> : <span role="img" aria-label="Missing product image" className="grid aspect-[4/3] w-full place-items-center bg-[#eee5da] px-1 text-center text-[0.62rem] font-semibold uppercase tracking-[0.15em] text-[#806b5b]">Missing image</span>}
                      <span className="block p-3">
                      <span className="flex items-start justify-between gap-2">
                        <span className="line-clamp-2 min-h-10 font-semibold text-brown">
                          {product.name}
                        </span>
                        <span className="shrink-0 rounded-full border border-[#dfd0bf] bg-[#f8f3ec] px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-wide text-[#6f5b4d]">
                          {product.status.toLowerCase()}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-xs text-mocha">
                        {product.category.name}
                      </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>}

          <div className="min-w-0">
            {!selectedProduct ? (
              <div className="flex min-h-64 items-center justify-center border border-dashed border-sand/70 p-8 text-center">
                <div>
                  <h2 className="font-display text-2xl text-brown">
                    Select a product
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-mocha">
                    Choose a catalogue entry to manage its photographs.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="admin-surface mb-6 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
                        {selectedProduct.name}
                      </p>
                      <h2 className="mt-2 font-display text-2xl text-brown">
                        Photographs
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-end gap-3">
                      <a href={`/products/${encodeURIComponent(selectedProduct.slug)}?adminPreview=1`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-lg border border-[#d8c8b6] px-3 text-xs font-semibold text-[#49372b] hover:bg-[#f2e9de] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b]">Preview storefront</a>
                      <span className="text-xs font-semibold text-mocha">
                        {occupiedSlots} of {MAX_IMAGES} slots used
                      </span>
                      <span className={`inline-flex min-h-9 items-center justify-center rounded-full px-2 text-[0.75rem] font-semibold ${
                        remainingSlots === 0
                          ? 'bg-error text-cream'
                          : 'bg-brown text-cream'
                      }`}>
                        {remainingSlots} remaining
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {isLoadingImages ? (
                      <p role="status" className="col-span-2 py-8 text-center text-sm text-mocha">Loading photographs…</p>
                    ) : images.length === 0 ? (
                      <div className="col-span-2 border border-dashed border-sand/70 rounded-soft bg-cream/40 py-10 text-center">
                        <p className="text-sm text-mocha">
                          No photographs yet. Upload images to display them on the
                          storefront.
                        </p>
                      </div>
                    ) : (
                      displayImages.map((image) => (
                        <div key={image.id} className="relative group">
                          {isStockPhoto(image) && (
                            <span className="absolute left-2 top-2 z-10 rounded-full bg-cream/95 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-brown">
                              Illustrative stock photo
                            </span>
                          )}
                          <img
                            src={image.location}
                            alt={image.altText}
                            className="aspect-[4/5] w-full rounded-soft overflow-hidden border border-sand/50 object-cover"
                          />
                          <div className="absolute inset-0 bg-brown/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => handleDelete(image)}
                              className="text-cream hover:text-brown"
                            >
                              Delete
                            </button>
                          </div>
                          <p className="mt-2 text-xs text-mocha">
                            {image.altText}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                {remainingSlots > 0 && (
                  <section
                    aria-labelledby="upload-title"
                    className="admin-surface mt-6 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
                        Upload photographs
                      </p>
                      <h3 id="upload-title" className="mt-2 font-display text-xl text-brown">
                        Select photos from your computer
                      </h3>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-mocha">
                      JPEG, PNG or WebP. Maximum 5 MB per image. Previews appear below
                      before you upload.
                    </p>

                    <label
                      className={`block border border-sand rounded-soft bg-white px-4 py-6 text-center transition-colors ${
                        isUploading ? 'opacity-60 cursor-not-allowed' : 'hover:border-brown hover:bg-beige/40 cursor-pointer'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        hidden
                        onChange={handleFileSelect}
                        disabled={isUploading || reordering}
                      />
                      {selectedFiles.length === 0 ? (
                        <span className="text-brown font-medium">Choose photographs</span>
                      ) : (
                        <span className="text-brown font-medium">
                          {selectedFiles.length} photograph{selectedFiles.length === 1 ? '' : 's'}
                          selected
                        </span>
                      )}
                    </label>

                    {selectedFiles.length > 0 && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {selectedFiles.map((file, index) => (
                          <div key={`${file.name}:${file.lastModified}:${index}`} className="relative group">
                            <img
                              src={filePreviews[index] ?? ''}
                              alt=""
                              className="aspect-square rounded-soft border border-sand/50 object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removeSelectedFile(file)}
                              className="absolute top-1 right-1 bg-brown text-cream rounded-full p-1 hover:bg-mocha"
                              aria-label={`Remove ${file.name}`}
                            >
                              ×
                            </button>
                            <p className="mt-2 text-xs text-mocha truncate">
                              {file.name}
                            </p>
                            {isUploading && (
                              <div className="mt-1 h-1 bg-sand/30 rounded overflow-hidden">
                                <div
                                  className="h-full bg-brown transition-all duration-300"
                                  style={{ width: `${Math.min(uploadProgress[file.name] ?? 0, 100)}%` }}
                                  role="progressbar"
                                  aria-label={`Upload progress for ${file.name}`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={uploadProgress[file.name] ?? 0}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => void handleUpload()}
                        disabled={isUploading || reordering || selectedFiles.length === 0}
                        className="inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-5 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
                      >
                        {isUploading ? 'Uploading…' : 'Upload photographs'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFiles([])
                          previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
                          previewUrls.current = []
                        }}
                        disabled={isUploading}
                        className="min-h-11 px-4 text-sm font-semibold text-mocha underline"
                      >
                        Clear
                      </button>
                    </div>
                  </section>
                )}
                {images.length > 0 && (
                  <section
                    aria-labelledby="manage-title"
                    className="admin-surface mt-6 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
                          Manage photographs
                        </p>
                        <h3 id="manage-title" className="mt-2 font-display text-xl text-brown">
                          Order & primary image
                        </h3>
                      </div>
                      <div className="flex items-end gap-3">
                        {reordering ? (
                          <>
                            <button
                              type="button"
                              onClick={saveReorder}
                              disabled={isUploading}
                              className="inline-flex min-h-10 items-center justify-center rounded-full bg-brown px-4 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
                            >
                              Save order
                            </button>
                            <button
                              type="button"
                              onClick={cancelReorder}
                              className="min-h-10 px-4 text-sm font-semibold text-mocha underline"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={startReorder}
                            disabled={isUploading || images.length < 2}
                            className="inline-flex min-h-10 items-center justify-center rounded-full border border-brown px-4 text-sm font-semibold text-brown hover:bg-brown hover:text-cream disabled:opacity-50"
                          >
                            Reorder
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 divide-y divide-sand/30">
                      {displayImages.map((image, index) => (
                        <div
                          key={image.id}
                          className="flex items-center gap-3 py-3"
                        >
                          {reordering ? (
                            <div className="flex items-center gap-1 text-mocha">
                              <button
                                type="button"
                                onClick={() => moveImage(image.id, -1)}
                                disabled={index === 0}
                                className="min-h-8 w-8 rounded border border-sand text-xs font-semibold text-brown disabled:opacity-40"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => moveImage(image.id, 1)}
                                disabled={index === images.length - 1}
                                className="min-h-8 w-8 rounded border border-sand text-xs font-semibold text-brown disabled:opacity-40"
                              >
                                ↓
                              </button>
                            </div>
                          ) : (
                            <span className="shrink-0 border border-sand/70 px-2 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-mocha">
                              {index + 1}
                            </span>
                          )}
                          <img
                            src={image.location}
                            alt={image.altText}
                            className="h-16 w-16 shrink-0 aspect-square rounded border border-sand/50 object-cover"
                          />
                          <span className="text-sm text-mocha truncate">
                            {image.altText}
                          </span>
                          {index === 0 && (
                            <span className="ml-auto shrink-0 border border-brown px-2 py-1 text-[0.65rem] font-semibold text-brown">
                              Primary
                            </span>
                          )}
                          {!reordering && index > 0 && (
                            <button
                              type="button"
                              onClick={() => void setPrimaryImage(image)}
                              className="ml-auto shrink-0 text-xs font-semibold text-brown underline"
                            >
                              Set as primary
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(image)}
                              disabled={reordering || isUploading}
                            className="ml-4 text-xs font-semibold text-error underline decoration-sand/50 hover:text-error decoration-error"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        </div>

      </PageContainer>
    </section>
  )
}

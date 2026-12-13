import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import {
  createAdminProduct,
  createAdminProductWithVariants,
  createAdminProductVariant,
  getAdminProducts,
  getLowStockThreshold,
  updateAdminProduct,
  updateAdminProductVariant,
  updateAdminProductVariantsInBulk,
  updateLowStockThreshold,
} from '../services/admin'
import type {
  AdminProduct,
  AdminProductFields,
  AdminProductStatus,
  AdminProductVariant,
  AdminBulkProductVariantFields,
} from '../services/admin'
import { getCategories } from '../services/catalogue'
import type { CategoryResponse } from '../services/catalogue'
import { getAdminProductCollections } from '../services/admin-product-display'
import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import { AdminProductImagesPage } from './AdminProductImagesPage'
import { AdminProductVariantMatrix, type BulkVariantDraft } from '../components/admin/AdminProductVariantMatrix'
import {
  canStartProductCreation,
  initialProductCategory,
  isFootwearCategory,
  EU_SHOE_SIZES,
  settleCatalogueRequest,
} from './admin-product-management'

interface ProductFormState extends AdminProductFields {
  status: AdminProductStatus
  shortDescription: string
  material: string
  productColour: string
  design: string
  fit: string
  occasion: string
  careInstructions: string
  newArrival: boolean
  featured: boolean
  storefrontVisible: boolean
}

interface VariantFormState {
  sku: string
  sizeLabel: string
  colorName: string
  priceKes: string
  unitCostKes: string
  stockOnHand: string
  preorderEnabled: boolean
  active: boolean
  stockAdjustmentReason: string
}

const emptyProductForm: ProductFormState = {
  name: '',
  slug: '',
  description: '',
  categorySlug: '',
  status: 'DRAFT',
  shortDescription: '', material: '', productColour: '', design: '', fit: '',
  occasion: '', careInstructions: '', newArrival: false, featured: false,
  storefrontVisible: true,
}

const emptyVariantForm: VariantFormState = {
  sku: '',
  sizeLabel: '',
  colorName: '',
  priceKes: '',
  unitCostKes: '',
  stockOnHand: '0',
  preorderEnabled: false,
  active: true,
  stockAdjustmentReason: '',
}

function getErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = Reflect.get(error, 'status')
    if (status === 401) return 'Your administrator session has expired. Sign in again, then reload the catalogue.'
    if (status === 403) return 'This account is not authorised to manage products. Sign in with an administrator account.'
  }
  return error instanceof Error
    ? error.message
    : 'We could not complete that catalogue update.'
}

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 2,
  }).format(amount)
}

function replaceProduct(products: AdminProduct[], updated: AdminProduct) {
  const found = products.some((product) => product.id === updated.id)
  return found
    ? products.map((product) => (product.id === updated.id ? updated : product))
    : [updated, ...products]
}

function formFromProduct(product: AdminProduct): ProductFormState {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    categorySlug: product.category.slug,
    status: product.status,
    shortDescription: product.shortDescription ?? '',
    material: product.material ?? '', productColour: product.productColour ?? '',
    design: product.design ?? '', fit: product.fit ?? '', occasion: product.occasion ?? '',
    careInstructions: product.careInstructions ?? '', newArrival: product.newArrival,
    featured: product.featured, storefrontVisible: product.storefrontVisible,
  }
}

function fieldsFromProduct(product: AdminProduct): AdminProductFields {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    categorySlug: product.category.slug,
    shortDescription: product.shortDescription,
    material: product.material,
    productColour: product.productColour,
    design: product.design,
    fit: product.fit,
    occasion: product.occasion,
    careInstructions: product.careInstructions,
    newArrival: product.newArrival,
    featured: product.featured,
    storefrontVisible: product.storefrontVisible,
  }
}

function formFromVariant(variant: AdminProductVariant): VariantFormState {
  return {
    sku: variant.sku,
    sizeLabel: variant.sizeLabel ?? '',
    colorName: variant.colorName ?? '',
    priceKes: String(variant.priceKes),
    unitCostKes:
      variant.unitCostKes === null ? '' : String(variant.unitCostKes),
    stockOnHand: String(variant.stockOnHand),
    preorderEnabled: variant.preorderEnabled,
    active: variant.active,
    stockAdjustmentReason: '',
  }
}

function toVariantFields(form: VariantFormState) {
  return {
    sku: form.sku.trim(),
    sizeLabel: form.sizeLabel.trim() || null,
    colorName: form.colorName.trim() || null,
    priceKes: Number(form.priceKes),
    unitCostKes: form.unitCostKes.trim()
      ? Number(form.unitCostKes)
      : null,
    stockOnHand: Number(form.stockOnHand),
    preorderEnabled: form.preorderEnabled,
    active: form.active,
    stockAdjustmentReason: form.stockAdjustmentReason.trim() || null,
  }
}

type ProductManagementMode = 'list' | 'create' | 'edit'

export function AdminProductsPage({ mode = 'list' }: { mode?: ProductManagementMode }) {
  const navigate = useNavigate()
  const { productId } = useParams<{ productId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(mode === 'create')
  const [productForm, setProductForm] =
    useState<ProductFormState>(emptyProductForm)
  const [variantForm, setVariantForm] =
    useState<VariantFormState>(emptyVariantForm)
  const [createVariantDrafts, setCreateVariantDrafts] = useState<BulkVariantDraft[]>([])
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null)
  const [isVariantEditorOpen, setIsVariantEditorOpen] = useState(false)
  const [isProductsLoading, setIsProductsLoading] = useState(true)
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true)
  const [productsLoadError, setProductsLoadError] = useState('')
  const [categoriesLoadError, setCategoriesLoadError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [lowStockThreshold, setLowStockThreshold] = useState(5)
  const [thresholdDraft, setThresholdDraft] = useState('5')
  const [thresholdError, setThresholdError] = useState('')

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    void settleCatalogueRequest(getAdminProducts()).then((productsResult) => {
      if (!active) return
      if (productsResult.status === 'fulfilled') {
        setProducts(productsResult.value)
        setProductsLoadError('')
        if (mode === 'edit' && productId) {
          const match = productsResult.value.find((product) => product.id === productId)
          if (match) {
            setSelectedProductId(match.id)
            setProductForm(formFromProduct(match))
          } else {
            setError('That product could not be found in the catalogue.')
          }
        }
      } else {
        setProductsLoadError(getErrorMessage(productsResult.reason))
      }
      setIsProductsLoading(false)
    })
    void settleCatalogueRequest(getCategories(controller.signal)).then((categoriesResult) => {
      if (!active) return
      if (categoriesResult.status === 'fulfilled') {
        setCategories(categoriesResult.value)
        setCategoriesLoadError('')
        setProductForm((current) => ({
          ...current,
          categorySlug: current.categorySlug || initialProductCategory(categoriesResult.value),
        }))
      } else if (!controller.signal.aborted) {
        setCategoriesLoadError(getErrorMessage(categoriesResult.reason))
      }
      setIsCategoriesLoading(false)
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [mode, productId])

  useEffect(() => {
    getLowStockThreshold().then((threshold) => {
      setLowStockThreshold(threshold)
      setThresholdDraft(String(threshold))
      setThresholdError('')
    }).catch((thresholdLoadError: unknown) => setThresholdError(getErrorMessage(thresholdLoadError)))
  }, [])

  const selectedProduct =
    products.find((product) => product.id === selectedProductId) ?? null
  const selectedVariants = selectedProduct
    ? getAdminProductCollections(selectedProduct).variants
    : []

  const handleCreateMatrixDraft = useCallback((variants: BulkVariantDraft[]) => {
    setCreateVariantDrafts(variants)
  }, [])

  const visibleProducts = useMemo(() => products.filter((product) => {
    const query = (searchParams.get('search') ?? search).trim().toLowerCase()
    const matchesSearch = !query || product.name.toLowerCase().includes(query)
      || getAdminProductCollections(product).variants.some((variant) => variant.sku.toLowerCase().includes(query))
      || product.category.name.toLowerCase().includes(query)
    return matchesSearch && (!categoryFilter || product.category.slug === categoryFilter)
      && (!statusFilter || product.status === statusFilter)
  }), [products, search, searchParams, categoryFilter, statusFilter])

  const refreshCatalogue = async () => {
    setIsProductsLoading(true)
    setProductsLoadError('')
    try { setProducts(await getAdminProducts()) }
    catch (loadError: unknown) { setProductsLoadError(getErrorMessage(loadError)) }
    finally { setIsProductsLoading(false) }
  }

  const refreshCategories = async () => {
    setIsCategoriesLoading(true)
    setCategoriesLoadError('')
    const controller = new AbortController()
    try {
      const loadedCategories = await getCategories(controller.signal)
      setCategories(loadedCategories)
      setProductForm((current) => ({ ...current, categorySlug: current.categorySlug || initialProductCategory(loadedCategories) }))
    } catch (loadError: unknown) {
      setCategoriesLoadError(getErrorMessage(loadError))
    } finally {
      setIsCategoriesLoading(false)
      controller.abort()
    }
  }

  const selectProduct = (product: AdminProduct) => {
    navigate(`/admin/product-management/${product.id}`)
  }

  const handleArchiveProduct = async (product: AdminProduct) => {
    if (product.status === 'ARCHIVED') return
    const selectedHasUnsavedEdits = selectedProductId === product.id
    const confirmed = window.confirm(
      `Archive “${product.name}” from the storefront? Its product, variants, images and order history will be retained.${selectedHasUnsavedEdits ? ' Unsaved editor changes will not be included.' : ''}`,
    )
    if (!confirmed) return

    setIsSaving(true)
    setError('')
    setNotice('')
    try {
      const archived = await updateAdminProduct(product.id, fieldsFromProduct(product), 'ARCHIVED')
      setProducts((current) => replaceProduct(current, archived))
      if (selectedProductId === product.id) {
        setSelectedProductId(null)
        setIsCreating(false)
        setIsVariantEditorOpen(false)
      }
      setNotice(`${product.name} has been archived and retained in the catalogue.`)
    } catch (archiveError: unknown) {
      setError(getErrorMessage(archiveError))
    } finally {
      setIsSaving(false)
    }
  }

  const handleProductSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isCreating && selectedProduct && productForm.status === 'ARCHIVED'
      && selectedProduct.status !== 'ARCHIVED'
      && !window.confirm(`Archive “${selectedProduct.name}” from the storefront? Its product, variants, images and order history will be retained.`)) return
    setIsSaving(true)
    setError('')
    setNotice('')
    const fields: AdminProductFields = {
      name: productForm.name.trim(),
      slug: productForm.slug.trim(),
      description: productForm.description.trim(),
      categorySlug: productForm.categorySlug,
      shortDescription: productForm.shortDescription.trim() || null,
      material: productForm.material.trim() || null,
      productColour: productForm.productColour.trim() || null,
      design: productForm.design.trim() || null,
      fit: productForm.fit.trim() || null,
      occasion: productForm.occasion.trim() || null,
      careInstructions: productForm.careInstructions.trim() || null,
      newArrival: productForm.newArrival,
      featured: productForm.featured,
      storefrontVisible: productForm.storefrontVisible,
    }

    try {
      const saved = isCreating
        ? createVariantDrafts.length > 0
          ? await createAdminProductWithVariants(fields, createVariantDrafts as AdminBulkProductVariantFields[])
          : await createAdminProduct(fields)
        : selectedProduct
          ? await updateAdminProduct(
              selectedProduct.id,
              fields,
              productForm.status,
            )
          : null
      if (!saved) return

      setProducts((current) => replaceProduct(current, saved))
      setSelectedProductId(saved.id)
      setProductForm(formFromProduct(saved))
      setIsCreating(false)
      setIsVariantEditorOpen(false)
      if (mode === 'create') navigate(`/admin/product-management/${saved.id}`, { replace: true })
      setNotice(
        saved.status === 'DRAFT' && getAdminProductCollections(saved).variants.length === 0
          ? 'Draft saved. Add at least one product option before publishing.'
          : 'Product details saved.',
      )
    } catch (saveError: unknown) {
      setError(getErrorMessage(saveError))
    } finally {
      setIsSaving(false)
    }
  }

  const startAddingVariant = () => {
    setEditingVariantId(null)
    setVariantForm(emptyVariantForm)
    setIsVariantEditorOpen(true)
    setError('')
    setNotice('')
  }

  const startEditingVariant = (variant: AdminProductVariant) => {
    setEditingVariantId(variant.id)
    setVariantForm(formFromVariant(variant))
    setIsVariantEditorOpen(true)
    setError('')
    setNotice('')
  }

  const handleVariantSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedProduct) return

    setIsSaving(true)
    setError('')
    setNotice('')
    try {
      const fields = toVariantFields(variantForm)
      const saved = editingVariantId
        ? await updateAdminProductVariant(
            selectedProduct.id,
            editingVariantId,
            fields,
          )
        : await createAdminProductVariant(selectedProduct.id, fields)
      setProducts((current) => replaceProduct(current, saved))
      setIsVariantEditorOpen(false)
      setEditingVariantId(null)
      setNotice('Product option saved.')
    } catch (saveError: unknown) {
      setError(getErrorMessage(saveError))
    } finally {
      setIsSaving(false)
    }
  }

  const handleBulkVariantSave = async (variants: BulkVariantDraft[]) => {
    if (!selectedProduct) return
    setIsSaving(true)
    setError('')
    setNotice('')
    try {
      const saved = await updateAdminProductVariantsInBulk(
        selectedProduct.id,
        variants as AdminBulkProductVariantFields[],
      )
      setProducts((current) => replaceProduct(current, saved))
      setNotice('All product variants and stock quantities were saved together.')
    } catch (saveError: unknown) {
      setError(getErrorMessage(saveError))
    } finally {
      setIsSaving(false)
    }
  }

  const stockChangeRequiresReason = editingVariantId
    ? selectedVariants.find((variant) => variant.id === editingVariantId)?.stockOnHand !== Number(variantForm.stockOnHand)
    : Number(variantForm.stockOnHand) > 0

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <AdminPageHeader
          eyebrow="Catalogue management"
          title={mode === 'list' ? 'Product Management' : isCreating ? 'Add product' : 'Edit product'}
          description={mode === 'list' ? 'Create and update product details, images, variants and storefront availability.' : 'Manage product details, images, pricing, variants and inventory.'}
          action={mode === 'list' ? <button
            type="button"
            onClick={() => navigate('/admin/product-management/new')}
            disabled={!canStartProductCreation(categories, isCategoriesLoading)}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#38271f] px-6 text-sm font-semibold text-[#f5efe5] shadow-sm transition-colors hover:bg-[#554034] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] disabled:cursor-not-allowed disabled:opacity-50"
          >Add product</button> : <Link to="/admin/product-management" className="inline-flex min-h-10 items-center text-sm font-semibold text-[#6f5b4d] underline">Back to products</Link>}
        />

        {productsLoadError && (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error">
            <span>{productsLoadError}</span>
            <button type="button" onClick={() => void refreshCatalogue()} className="font-semibold underline">Retry product loading</button>
          </div>
        )}
        {categoriesLoadError && (
          <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error">
            <span>{categoriesLoadError}</span>
            <button type="button" onClick={() => void refreshCategories()} className="font-semibold underline">Retry category loading</button>
          </div>
        )}
        {categories.length === 0 && !isCategoriesLoading && (
          <p role="status" className="mt-3 border border-[#dfd0bf] bg-[#f8f3ec] p-4 text-sm text-[#6f5b4d]">Product creation needs at least one active category. Reload categories after the category service is available.</p>
        )}
        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error"
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="font-semibold underline">Dismiss</button>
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

        <div className={`mt-7 ${mode === 'list' ? '' : 'grid gap-7'}`}>
          {mode === 'list' && <>
          <section aria-labelledby="product-list-title" className="admin-surface rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-4 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="product-list-title"
                className="font-display text-2xl text-[#38271f]"
              >
                Catalogue
              </h2>
              <span className="text-xs text-mocha">
                {visibleProducts.length} of {products.length} products
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="grid gap-1 text-xs font-semibold text-mocha">
                Search products
                <input value={searchParams.get('search') ?? search} onChange={(event) => { const value = event.target.value; setSearch(value); if (searchParams.has('search')) { const next = new URLSearchParams(searchParams); next.delete('search'); setSearchParams(next, { replace: true }) } }} placeholder="Name, SKU or category" className="min-h-10 rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm font-normal text-brown" />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-mocha">
                Category
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="min-h-10 rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm font-normal text-brown">
                  <option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-semibold text-mocha">
                Status
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-10 rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm font-normal text-brown">
                  <option value="">All statuses</option><option value="DRAFT">Draft</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="ARCHIVED">Archived</option>
                </select>
              </label>
            </div>
            <form className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border border-[#eadfD2] bg-[#f8f3ec] p-3" onSubmit={(event) => { event.preventDefault(); const value = Number(thresholdDraft); if (Number.isInteger(value) && value >= 0) void updateLowStockThreshold(value).then((threshold) => { setLowStockThreshold(threshold); setThresholdError('') }).catch((e: unknown) => setThresholdError(getErrorMessage(e))) }}>
              <label className="grid flex-1 gap-1 text-xs font-semibold text-mocha">Low stock alert at
                <input aria-label="Low stock threshold" type="number" min="0" max="100000" value={thresholdDraft} onChange={(event) => setThresholdDraft(event.target.value)} className="min-h-9 rounded-lg border border-[#dfd0bf] bg-white px-3 text-sm font-normal text-brown" />
              </label><button className="min-h-9 border border-brown px-3 text-xs font-semibold text-brown">Save</button>
              <span className="sr-only">Current threshold: {lowStockThreshold}</span>
            </form>
            {thresholdError && <p role="alert" className="mt-2 text-xs leading-5 text-error">Low-stock settings could not be loaded or saved: {thresholdError}</p>}
            {isProductsLoading ? (
              <p role="status" className="py-10 text-sm text-mocha">
                Loading products…
              </p>
            ) : productsLoadError ? (
              <div className="mt-4 border border-sand/50 bg-white/60 p-5 text-sm leading-6 text-mocha">Product records could not be loaded. You may still create a draft while categories are available.</div>
            ) : visibleProducts.length === 0 ? (
              <div className="mt-4 border border-sand/50 bg-white/60 p-5 text-sm leading-6 text-mocha">
                No products have been entered. Add approved product information
                when it is available.
              </div>
            ) : (
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {visibleProducts.map((product) => {
                  const { images, variants, primaryImage } = getAdminProductCollections(product)
                  return (
                  <li key={product.id} className={`group overflow-hidden rounded-xl border bg-white transition-all ${product.id === selectedProductId ? 'border-[#b29269] shadow-[0_8px_24px_rgba(56,39,31,0.12)] ring-1 ring-[#c6a77b]/35' : 'border-[#eadfD2] hover:-translate-y-0.5 hover:border-[#c6a77b] hover:shadow-[0_10px_26px_rgba(56,39,31,0.08)]'}`}>
                      <button type="button" onClick={() => selectProduct(product)} aria-current={product.id === selectedProductId ? 'true' : undefined} className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#c6a77b]">
                      {primaryImage ? <img src={primaryImage.location} alt={`${product.name} product`} loading="lazy" className="aspect-[4/3] w-full bg-[#f0e8de] object-cover transition-transform duration-300 group-hover:scale-[1.015]" /> : <span role="img" aria-label="Missing product image" className="grid aspect-[4/3] w-full place-items-center bg-[#eee5da] text-xs font-semibold uppercase tracking-[0.15em] text-[#806b5b]">Missing image</span>}
                    </button>
                    <div className={`flex gap-3 p-4 ${
                        product.id === selectedProductId
                          ? 'bg-[#f8f3ec]'
                          : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                        <span className="truncate font-semibold text-[#38271f]">
                          {product.name}
                        </span>
                        <span className="shrink-0 rounded-full border border-[#dfd0bf] bg-[#f8f3ec] px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-wide text-[#6f5b4d]">{product.status.toLowerCase()}</span>
                      </span>
                      <span className="mt-1 block truncate text-xs text-[#806b5b]">
                        SKU {variants.map((variant) => variant.sku).join(', ') || 'not assigned'} · {product.category.name}
                      </span>
                      <span className="mt-2 flex flex-wrap items-baseline gap-x-2 text-sm text-[#38271f]"><strong>{product.priceFromKes === null ? 'Price not set' : formatKes(product.priceFromKes)}</strong><span className="text-xs text-[#806b5b]">{variants.length} variants · {product.totalAvailableStock} units</span></span>
                      <span className="mt-3 flex min-h-6 flex-wrap gap-1.5">{product.totalAvailableStock === 0 && <span className="rounded-full bg-[#f8e8e5] px-2 py-1 text-[0.6rem] font-semibold text-error">OUT OF STOCK</span>}{product.totalAvailableStock > 0 && product.totalAvailableStock <= lowStockThreshold && <span className="rounded-full bg-[#f5ecd9] px-2 py-1 text-[0.6rem] font-semibold text-[#795728]">LOW STOCK</span>}{images.length === 0 && <span className="rounded-full bg-[#eee5da] px-2 py-1 text-[0.6rem] font-semibold text-[#6f5b4d]">MISSING IMAGE</span>}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => selectProduct(product)}
                        className="min-h-10 rounded-lg bg-[#38271f] px-3 py-2 text-sm font-semibold text-[#f5efe5] transition-colors hover:bg-[#554034] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b]"
                      >
                        Edit product
                      </button>
                      <button
                        type="button"
                        disabled={isSaving || product.status === 'ARCHIVED'}
                        onClick={() => void handleArchiveProduct(product)}
                        className="min-h-10 rounded-lg border border-[#d8c8b6] px-3 py-2 text-sm font-semibold text-[#806b5b] transition-colors hover:bg-[#f2e9de] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6a77b] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {product.status === 'ARCHIVED' ? 'Archived' : 'Archive'}
                      </button>
                    </div>
                  </li>
                  )
                })}
              </ul>
            )}
          </section>
          </>}

          {mode !== 'list' && <div className="min-w-0">
            {isCreating || selectedProduct ? (
              <>
                <form
                  onSubmit={handleProductSubmit}
                  className="admin-surface rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
                        {isCreating ? 'New catalogue entry' : 'Product details'}
                      </p>
                      <h2 className="mt-2 font-display text-2xl text-brown">
                        {isCreating ? 'Add a product' : productForm.name}
                      </h2>
                    </div>
                    {!isCreating && (
                      <label className="grid gap-1 text-xs font-semibold text-mocha">
                        Status
                        <select
                          value={productForm.status}
                          onChange={(event) =>
                            setProductForm((current) => ({
                              ...current,
                              status: event.target.value as AdminProductStatus,
                            }))
                          }
                          className="min-h-10 border border-sand bg-cream px-3 text-sm text-brown"
                        >
                          <option value="DRAFT">Draft</option>
                          <option value="ACTIVE">Active</option>
                          <option value="INACTIVE">Inactive</option>
                          <option value="ARCHIVED">Archived</option>
                        </select>
                      </label>
                    )}
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-sm font-medium text-brown">
                      Product name
                      <input
                        required
                        maxLength={200}
                        value={productForm.name}
                        onChange={(event) =>
                          setProductForm((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                        className="min-h-11 border border-sand bg-white px-3"
                      />
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium text-brown">
                      URL slug
                      <input
                        required
                        maxLength={180}
                        pattern="[a-z0-9]+(-[a-z0-9]+)*"
                        value={productForm.slug}
                        onChange={(event) =>
                          setProductForm((current) => ({
                            ...current,
                            slug: event.target.value,
                          }))
                        }
                        className="min-h-11 border border-sand bg-white px-3"
                      />
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium text-brown sm:col-span-2">
                      Category
                      <select
                        required
                        value={productForm.categorySlug}
                        onChange={(event) =>
                          setProductForm((current) => ({
                            ...current,
                            categorySlug: event.target.value,
                          }))
                        }
                        className="min-h-11 border border-sand bg-white px-3"
                      >
                        <option value="" disabled>
                          Select a category
                        </option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.slug}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium text-brown sm:col-span-2">
                      Short description
                      <input maxLength={500} value={productForm.shortDescription} onChange={(event) => setProductForm((current) => ({ ...current, shortDescription: event.target.value }))} className="min-h-11 border border-sand bg-white px-3" />
                    </label>
                    <label className="grid gap-1.5 text-sm font-medium text-brown sm:col-span-2">
                      Product description
                      <textarea
                        required
                        maxLength={5000}
                        rows={4}
                        value={productForm.description}
                        onChange={(event) =>
                          setProductForm((current) => ({
                            ...current,
                            description: event.target.value,
                          }))
                        }
                        className="border border-sand bg-white px-3 py-2"
                      />
                    </label>
                    {([
                      ['material', 'Material'], ['productColour', 'Colour'], ['design', 'Design'],
                      ['fit', 'Fit'], ['occasion', 'Occasion'], ['careInstructions', 'Care instructions'],
                    ] as const).map(([key, label]) => (
                      <label key={key} className="grid gap-1.5 text-sm font-medium text-brown">
                        {label}<input maxLength={key === 'careInstructions' ? 1000 : 160} value={productForm[key]} onChange={(event) => setProductForm((current) => ({ ...current, [key]: event.target.value }))} className="min-h-11 border border-sand bg-white px-3" />
                      </label>
                    ))}
                    <div className="flex flex-wrap gap-5 sm:col-span-2">
                      {([
                        ['newArrival', 'New arrival'], ['featured', 'Featured'], ['storefrontVisible', 'Visible in storefront'],
                      ] as const).map(([key, label]) => <label key={key} className="flex min-h-10 items-center gap-2 text-sm text-brown"><input type="checkbox" checked={productForm[key]} onChange={(event) => setProductForm((current) => ({ ...current, [key]: event.target.checked }))} className="size-4 accent-brown" />{label}</label>)}
                    </div>
                  </div>

                  {isCreating && (
                    <p className="mt-4 text-xs leading-5 text-mocha">
                      New products are saved as drafts. Add at least one active
                      option before publishing.
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-5 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
                    >
                      {isSaving ? 'Saving…' : 'Save product'}
                    </button>
                    {isCreating && (
                      <button
                        type="button"
                        onClick={() => navigate('/admin/product-management')}
                        className="min-h-11 px-4 text-sm font-semibold text-mocha underline"
                      >
                        Cancel
                      </button>
                    )}
                    {!isCreating && selectedProduct && <>
                      <Link to={`/products/${encodeURIComponent(selectedProduct.slug)}?adminPreview=1`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center border border-sand px-5 text-sm font-semibold text-brown">Storefront preview</Link>
                    </>}
                  </div>
                </form>

                {isCreating && (
                  <AdminProductVariantMatrix
                    product={null}
                    categorySlug={productForm.categorySlug}
                    onDraftChange={handleCreateMatrixDraft}
                  />
                )}

                {selectedProduct && (
                  <AdminProductVariantMatrix
                    key={`${selectedProduct.id}-${selectedProduct.variants.map((variant) => `${variant.id}:${variant.sku}:${variant.priceKes}:${variant.unitCostKes}:${variant.stockOnHand}:${variant.active}:${variant.preorderEnabled}`).join('|')}`}
                    product={selectedProduct}
                    categorySlug={selectedProduct.category.slug}
                    onSave={handleBulkVariantSave}
                    isSaving={isSaving}
                  />
                )}

                {selectedProduct && (
                  <section
                    aria-labelledby="variants-title"
                    className="admin-surface mt-6 rounded-2xl border border-[#e4d8ca] bg-[#fffdfa] p-5 shadow-[0_12px_36px_rgba(56,39,31,0.06)] sm:p-7"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
                          Pricing &amp; inventory
                        </p>
                        <h2
                          id="variants-title"
                          className="mt-2 font-display text-2xl text-brown"
                        >
                          Product options
                        </h2>
                      </div>
                      {!isVariantEditorOpen && (
                        <button
                          type="button"
                          onClick={startAddingVariant}
                          className="min-h-10 border border-brown px-4 text-sm font-semibold text-brown hover:bg-brown hover:text-cream"
                        >
                          Add option
                        </button>
                      )}
                    </div>

                    {selectedVariants.length === 0 ? (
                      <p className="mt-4 text-sm leading-6 text-mocha">
                        Add a size/colour option and its approved price and stock
                        before publishing this product.
                      </p>
                    ) : (
                      <div className="mt-5 overflow-x-auto">
                        <table className="w-full min-w-[42rem] text-left text-sm">
                          <thead className="border-b border-sand/50 text-xs uppercase tracking-wide text-mocha">
                            <tr>
                              <th className="pb-3 pr-3 font-semibold">SKU</th>
                              <th className="pb-3 pr-3 font-semibold">Option</th>
                              <th className="pb-3 pr-3 font-semibold">Price</th>
                              <th className="pb-3 pr-3 font-semibold">Unit cost</th>
                              <th className="pb-3 pr-3 font-semibold">
                                Ready stock
                              </th>
                              <th className="pb-3 pr-3 font-semibold">
                                Availability
                              </th>
                              <th className="pb-3 font-semibold">
                                <span className="sr-only">Edit</span>
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-sand/30">
                            {selectedVariants.map((variant) => (
                              <tr key={variant.id}>
                                <td className="py-3 pr-3 font-medium text-brown">
                                  {variant.sku}
                                </td>
                                <td className="py-3 pr-3 text-mocha">
                                  {[variant.sizeLabel, variant.colorName]
                                    .filter(Boolean)
                                    .join(' · ') || 'Standard'}
                                </td>
                                <td className="py-3 pr-3 text-brown">
                                  {formatKes(variant.priceKes)}
                                </td>
                                <td className="py-3 pr-3 text-brown">
                                  {variant.unitCostKes === null
                                    ? 'Not entered'
                                    : formatKes(variant.unitCostKes)}
                                </td>
                                <td className="py-3 pr-3 text-brown">
                                  {variant.stockOnHand}
                                </td>
                                <td className="py-3 pr-3 text-mocha">
                                  {!variant.active ? 'Unavailable — hidden from customers' : variant.stockOnHand === 0 && !variant.preorderEnabled ? 'Out of stock' : variant.stockOnHand === 0 ? 'Pre-order only' : variant.preorderEnabled ? 'Ready stock / pre-order' : 'Ready stock only'}
                                </td>
                                <td className="py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => startEditingVariant(variant)}
                                    className="font-semibold text-brown underline underline-offset-4"
                                  >
                                    Edit
                                  </button>
                                  {variant.stockOnHand > 0 && <button type="button" onClick={() => { startEditingVariant(variant); setVariantForm((current) => ({ ...current, stockOnHand: '0' })) }} className="ml-3 font-semibold text-error underline underline-offset-4">Mark out of stock</button>}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {isVariantEditorOpen && (
                      <form
                        onSubmit={handleVariantSubmit}
                        className="mt-6 border-t border-sand/40 pt-5"
                      >
                        <h3 className="font-display text-xl text-brown">
                          {editingVariantId ? 'Edit option' : 'New option'}
                        </h3>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          <label className="grid gap-1.5 text-sm font-medium text-brown">
                            SKU
                            <input
                              required
                              maxLength={100}
                              value={variantForm.sku}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  sku: event.target.value,
                                }))
                              }
                              className="min-h-11 border border-sand bg-white px-3"
                            />
                          </label>
                          <label className="grid gap-1.5 text-sm font-medium text-brown sm:col-span-2">
                            Stock adjustment reason
                            <input required={stockChangeRequiresReason} maxLength={300} value={variantForm.stockAdjustmentReason} onChange={(event) => setVariantForm((current) => ({ ...current, stockAdjustmentReason: event.target.value }))} placeholder="e.g. supplier delivery, count correction, damaged stock" className="min-h-11 border border-sand bg-white px-3" />
                          </label>
                          <label className="grid gap-1.5 text-sm font-medium text-brown">
                            {isFootwearCategory(productForm.categorySlug) ? 'EU shoe size' : 'Option label / colourway'}
                            {isFootwearCategory(productForm.categorySlug) ? (
                              <select
                                required
                                value={variantForm.sizeLabel}
                                onChange={(event) => setVariantForm((current) => ({ ...current, sizeLabel: event.target.value }))}
                                className="min-h-11 border border-sand bg-white px-3"
                              >
                                <option value="">Select EU size</option>
                                {variantForm.sizeLabel && !EU_SHOE_SIZES.includes(variantForm.sizeLabel as typeof EU_SHOE_SIZES[number]) && <option value={variantForm.sizeLabel}>Existing size: {variantForm.sizeLabel}</option>}
                                {EU_SHOE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                              </select>
                            ) : (
                              <input
                                maxLength={50}
                                value={variantForm.sizeLabel}
                                onChange={(event) => setVariantForm((current) => ({ ...current, sizeLabel: event.target.value }))}
                                placeholder="e.g. Small, medium, or colour name"
                                className="min-h-11 border border-sand bg-white px-3"
                              />
                            )}
                          </label>
                          <label className="grid gap-1.5 text-sm font-medium text-brown">
                            Colour
                            <input
                              maxLength={80}
                              value={variantForm.colorName}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  colorName: event.target.value,
                                }))
                              }
                              className="min-h-11 border border-sand bg-white px-3"
                            />
                          </label>
                          <label className="grid gap-1.5 text-sm font-medium text-brown">
                            Price (KES)
                            <input
                              required
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={variantForm.priceKes}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  priceKes: event.target.value,
                                }))
                              }
                              className="min-h-11 border border-sand bg-white px-3"
                            />
                          </label>
                          <label className="grid gap-1.5 text-sm font-medium text-brown">
                            Unit cost (KES)
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={variantForm.unitCostKes}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  unitCostKes: event.target.value,
                                }))
                              }
                              className="min-h-11 border border-sand bg-white px-3"
                            />
                            <span className="text-xs font-normal text-mocha">
                              Purchase cost used for gross profit reporting.
                            </span>
                          </label>
                          <label className="grid gap-1.5 text-sm font-medium text-brown">
                            Ready stock quantity
                            <input
                              required
                              type="number"
                              min="0"
                              step="1"
                              value={variantForm.stockOnHand}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  stockOnHand: event.target.value,
                                }))
                              }
                              className="min-h-11 border border-sand bg-white px-3"
                            />
                          </label>
                          <label className="flex min-h-11 items-center gap-2 self-end text-sm text-brown">
                            <input
                              type="checkbox"
                              checked={variantForm.preorderEnabled}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  preorderEnabled: event.target.checked,
                                }))
                              }
                              className="size-4 accent-brown"
                            />
                            Allow pre-orders
                          </label>
                          <label className="flex min-h-11 items-center gap-2 text-sm text-brown">
                            <input
                              type="checkbox"
                              checked={variantForm.active}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  active: event.target.checked,
                                }))
                              }
                              className="size-4 accent-brown"
                            />
                            Available to customers
                          </label>
                        </div>
                        {isFootwearCategory(productForm.categorySlug) && <p className="mt-3 text-xs leading-5 text-mocha">Add each EU size as its own option with its own SKU, price and stock. Inactive sizes are hidden from customers. Only sizes you add will be listed.</p>}
                        <div className="mt-5 flex flex-wrap gap-3">
                          <button
                            type="submit"
                            disabled={isSaving}
                            className="inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-5 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
                          >
                            {isSaving ? 'Saving…' : 'Save option'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsVariantEditorOpen(false)}
                            className="min-h-11 px-4 text-sm font-semibold text-mocha underline"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </section>
                )}
                {selectedProduct && <div id="product-photographs"><AdminProductImagesPage embedded product={selectedProduct} /></div>}
              </>
            ) : (
              <div className="flex min-h-64 items-center justify-center border border-dashed border-sand/70 p-8 text-center">
                <div>
                  <h2 className="font-display text-2xl text-brown">
                    {isProductsLoading ? 'Loading product…' : mode === 'edit' ? 'Product unavailable' : 'Preparing product editor'}
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-mocha">
                    Choose an existing catalogue entry to update its details,
                    pricing and inventory, or add a new product.
                  </p>
                  {(isProductsLoading || isCategoriesLoading) && (
                    <p className="mt-4 text-xs text-mocha">
                      Loading product records…
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>}
        </div>

        {mode === 'list' && <p className="mt-8 border-l-2 border-mocha/50 pl-4 text-sm leading-6 text-mocha">Open a product to edit its details, images, variants and stock together.</p>}
      </PageContainer>
    </section>
  )
}

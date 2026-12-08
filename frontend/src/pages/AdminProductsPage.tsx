import { Link } from 'react-router-dom'
import { useEffect, useState, type FormEvent } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import {
  createAdminProduct,
  createAdminProductVariant,
  getAdminProducts,
  updateAdminProduct,
  updateAdminProductVariant,
} from '../services/admin'
import type {
  AdminProduct,
  AdminProductFields,
  AdminProductStatus,
  AdminProductVariant,
} from '../services/admin'
import { getCategories } from '../services/catalogue'
import type { CategoryResponse } from '../services/catalogue'

interface ProductFormState extends AdminProductFields {
  status: AdminProductStatus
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
}

const emptyProductForm: ProductFormState = {
  name: '',
  slug: '',
  description: '',
  categorySlug: '',
  status: 'DRAFT',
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
}

function getErrorMessage(error: unknown) {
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
  }
}

async function loadAdminCatalogue() {
  const controller = new AbortController()
  try {
    const [products, categories] = await Promise.all([
      getAdminProducts(),
      getCategories(controller.signal),
    ])
    return { products, categories }
  } finally {
    controller.abort()
  }
}

export function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [productForm, setProductForm] =
    useState<ProductFormState>(emptyProductForm)
  const [variantForm, setVariantForm] =
    useState<VariantFormState>(emptyVariantForm)
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null)
  const [isVariantEditorOpen, setIsVariantEditorOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    loadAdminCatalogue()
      .then(({ products: loadedProducts, categories: loadedCategories }) => {
        if (active) {
          setProducts(loadedProducts)
          setCategories(loadedCategories)
          setProductForm((current) => ({
            ...current,
            categorySlug:
              current.categorySlug || loadedCategories[0]?.slug || '',
          }))
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const selectedProduct =
    products.find((product) => product.id === selectedProductId) ?? null

  const refreshCatalogue = async () => {
    setIsLoading(true)
    setError('')
    try {
      const { products: loadedProducts, categories: loadedCategories } =
        await loadAdminCatalogue()
      setProducts(loadedProducts)
      setCategories(loadedCategories)
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError))
    } finally {
      setIsLoading(false)
    }
  }

  const startCreatingProduct = () => {
    setSelectedProductId(null)
    setIsCreating(true)
    setProductForm({
      ...emptyProductForm,
      categorySlug: categories[0]?.slug ?? '',
    })
    setIsVariantEditorOpen(false)
    setNotice('')
    setError('')
  }

  const selectProduct = (product: AdminProduct) => {
    setSelectedProductId(product.id)
    setIsCreating(false)
    setProductForm(formFromProduct(product))
    setIsVariantEditorOpen(false)
    setNotice('')
    setError('')
  }

  const handleProductSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    setNotice('')
    const fields: AdminProductFields = {
      name: productForm.name.trim(),
      slug: productForm.slug.trim(),
      description: productForm.description.trim(),
      categorySlug: productForm.categorySlug,
    }

    try {
      const saved = isCreating
        ? await createAdminProduct(fields)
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
      setNotice(
        saved.status === 'DRAFT' && saved.variants.length === 0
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

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-sand/50 pb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
              Catalogue management
            </p>
            <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
              Products &amp; options
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
              Create product records, manage sizes and colours, and set
              availability and ready stock.
            </p>
          </div>
          <button
            type="button"
            onClick={startCreatingProduct}
            disabled={isLoading || categories.length === 0}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-6 text-sm font-semibold text-cream transition-colors hover:bg-mocha disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add product
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void refreshCatalogue()}
              className="font-semibold underline"
            >
              Reload catalogue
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

        <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(17rem,0.75fr)_minmax(0,1.5fr)]">
          <section aria-labelledby="product-list-title">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="product-list-title"
                className="font-display text-2xl text-brown"
              >
                Catalogue
              </h2>
              <span className="text-xs text-mocha">
                {products.length} {products.length === 1 ? 'product' : 'products'}
              </span>
            </div>
            {isLoading ? (
              <p role="status" className="py-10 text-sm text-mocha">
                Loading products…
              </p>
            ) : products.length === 0 ? (
              <div className="mt-4 border border-sand/50 bg-white/60 p-5 text-sm leading-6 text-mocha">
                No products have been entered. Add approved product information
                when it is available.
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-sand/40 border-y border-sand/50">
                {products.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => selectProduct(product)}
                      aria-current={
                        product.id === selectedProductId ? 'true' : undefined
                      }
                      className={`w-full px-3 py-4 text-left transition-colors ${
                        product.id === selectedProductId
                          ? 'bg-beige/60'
                          : 'hover:bg-white/60'
                      }`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="font-semibold text-brown">
                          {product.name}
                        </span>
                        <span className="shrink-0 border border-sand/70 px-2 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-mocha">
                          {product.status.toLowerCase()}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs text-mocha">
                        {product.category.name} · {product.variants.length}{' '}
                        {product.variants.length === 1 ? 'option' : 'options'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="min-w-0">
            {isCreating || selectedProduct ? (
              <>
                <form
                  onSubmit={handleProductSubmit}
                  className="border border-sand/50 bg-white/60 p-5 sm:p-7"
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
                        onClick={() => setIsCreating(false)}
                        className="min-h-11 px-4 text-sm font-semibold text-mocha underline"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                {selectedProduct && (
                  <section
                    aria-labelledby="variants-title"
                    className="mt-6 border border-sand/50 bg-white/60 p-5 sm:p-7"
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

                    {selectedProduct.variants.length === 0 ? (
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
                            {selectedProduct.variants.map((variant) => (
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
                                  {variant.active
                                    ? variant.preorderEnabled
                                      ? 'Ready stock / pre-order'
                                      : 'Ready stock only'
                                    : 'Inactive'}
                                </td>
                                <td className="py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => startEditingVariant(variant)}
                                    className="font-semibold text-brown underline underline-offset-4"
                                  >
                                    Edit
                                  </button>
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
                          <label className="grid gap-1.5 text-sm font-medium text-brown">
                            Size
                            <input
                              maxLength={50}
                              value={variantForm.sizeLabel}
                              onChange={(event) =>
                                setVariantForm((current) => ({
                                  ...current,
                                  sizeLabel: event.target.value,
                                }))
                              }
                              className="min-h-11 border border-sand bg-white px-3"
                            />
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
                            Option is active
                          </label>
                        </div>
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
              </>
            ) : (
              <div className="flex min-h-64 items-center justify-center border border-dashed border-sand/70 p-8 text-center">
                <div>
                  <h2 className="font-display text-2xl text-brown">
                    Select a product
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-mocha">
                    Choose an existing catalogue entry to update its details,
                    pricing and inventory, or add a new product.
                  </p>
                  {isLoading && (
                    <p className="mt-4 text-xs text-mocha">
                      Loading product records…
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="mt-8 border-l-2 border-mocha/50 pl-4 text-sm leading-6 text-mocha">
          Manage product photographs{' '}
          <Link
            to="/admin/products/images"
            className="font-semibold underline hover:text-brown"
          >
            in Product Images
          </Link>
          . Products without approved images continue to use the storefront
          fallback.
        </p>
      </PageContainer>
    </section>
  )
}

import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { RequireRole } from '../components/auth/RequireRole'
import { PlaceholderPage } from '../components/common/PlaceholderPage'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { CustomerPortalLayout } from '../layouts/CustomerPortalLayout'
import { StorefrontLayout } from '../layouts/StorefrontLayout'
import { AuthPage } from '../pages/AuthPage'
import { VerifyEmailPage } from '../pages/VerifyEmailPage'
import { GooglePhoneCompletionPage } from '../pages/GooglePhoneCompletionPage'
import { AdminDashboardPage } from '../pages/AdminDashboardPage'
import { AdminCustomersPage } from '../pages/AdminCustomersPage'
import { AdminStaffPage } from '../pages/AdminStaffPage'
import { AdminPersonalOrdersPage } from '../pages/AdminPersonalOrdersPage'
import { AdminReportsPage } from '../pages/AdminReportsPage'
import { ChangePasswordPage } from '../pages/ChangePasswordPage'
import { CataloguePage } from '../pages/CataloguePage'
import { CartPage } from '../pages/CartPage'
import { CheckoutPage } from '../pages/CheckoutPage'
import { CuratedCombinationsPage } from '../pages/CuratedCombinationsPage'
import { CustomerDashboardPage } from '../pages/CustomerDashboardPage'
import { CustomerOrdersPage } from '../pages/CustomerOrdersPage'
import { CustomerProfilePage, CustomerAddressesPage, CustomerWishlistPage, CustomerReviewsPage } from '../pages/CustomerAccountPages'
import { AdminProductsPage } from '../pages/AdminProductsPage'
import { AdminInventoryPage } from '../pages/AdminInventoryPage'
import { OperationsOrdersPage } from '../pages/OperationsOrdersPage'
import { OperationsDashboardPage } from '../pages/OperationsDashboardPage'
import { OperationsProductsPage } from '../pages/OperationsProductsPage'
import { OperationsOffersPage } from '../pages/OperationsOffersPage'
import { OperationsHistoryPage } from '../pages/OperationsHistoryPage'
import { OperationsIssuesPage } from '../pages/OperationsIssuesPage'
import { OperationsCommunicationPage } from '../pages/OperationsCommunicationPage'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PersonalOrdersPage } from '../pages/PersonalOrdersPage'
import { ProductDetailPage } from '../pages/ProductDetailPage'
import { ContactPage } from '../pages/ContactPage'

function StorefrontPlaceholder({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return <PlaceholderPage title={title} description={description} />
}

function ArchivedImageRouteRedirect() {
  const { productId } = useParams<{ productId: string }>()
  return <Navigate to={productId ? `/admin/product-management/${productId}` : '/admin/product-management'} replace />
}

function AdminProductEditorRoute() {
  const { productId } = useParams<{ productId: string }>()
  return <AdminProductsPage key={productId} mode="edit" />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RequireRole roles={['CUSTOMER']} />}>
          <Route path="/account" element={<CustomerPortalLayout />}>
            <Route index element={<CustomerDashboardPage />} />
            <Route path="orders" element={<CustomerOrdersPage />} />
            <Route path="security" element={<ChangePasswordPage />} />
            <Route path="profile" element={<CustomerProfilePage />} />
            <Route path="addresses" element={<CustomerAddressesPage />} />
            <Route path="wishlist" element={<CustomerWishlistPage />} />
            <Route path="reviews" element={<CustomerReviewsPage />} />
            <Route path="complete-profile" element={<GooglePhoneCompletionPage />} />
          </Route>
        </Route>

        <Route element={<RequireRole roles={['ADMIN']} />}>
          <Route
            path="/admin"
            element={
              <DashboardLayout
                title="Admin dashboard"
                basePath="/admin"
                theme="admin"
                links={[
                  { label: 'Products & Inventory', to: '/admin/products' },
                  { label: 'Product Management', to: '/admin/product-management' },
                  { label: 'Orders', to: '/admin/orders' },
                  { label: 'Customers', to: '/admin/customers' },
                  { label: 'Operations staff', to: '/admin/staff' },
                  { label: 'Sales & reports', to: '/admin/reports' },
                  { label: 'Personal Orders enquiries', to: '/admin/personal-orders' },
                  { label: 'Change password', to: '/admin/security' },
                ]}
              />
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminInventoryPage />} />
            <Route path="product-management" element={<AdminProductsPage key="product-list" mode="list" />} />
            <Route path="product-management/new" element={<AdminProductsPage key="new-product" mode="create" />} />
            <Route path="product-management/:productId" element={<AdminProductEditorRoute />} />
            <Route path="products/images" element={<Navigate to="/admin/product-management" replace />} />
            <Route path="products/:productId/images" element={<ArchivedImageRouteRedirect />} />
            <Route path="inventory" element={<Navigate to="/admin/products" replace />} />
            <Route path="orders" element={<OperationsOrdersPage mode="admin" />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="staff" element={<AdminStaffPage />} />
            <Route path="personal-orders" element={<AdminPersonalOrdersPage />} />
            <Route path="security" element={<ChangePasswordPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>
        </Route>

        <Route element={<RequireRole roles={['OPERATIONS']} />}>
          <Route
            path="/operations"
            element={
              <DashboardLayout
                title="Operations"
                basePath="/operations"
                theme="admin"
                links={[
                    { label: 'All Orders', to: '/operations/orders' },
                    { label: 'Incoming Orders', to: '/operations/orders?status=PENDING_CONFIRMATION' },
                    { label: 'Confirmed Orders', to: '/operations/orders?status=CONFIRMED' },
                    { label: 'Preparation & Packing', to: '/operations/orders?status=PROCESSING' },
                    { label: 'Ready for Dispatch', to: '/operations/orders?status=READY_FOR_DISPATCH' },
                    { label: 'Out for Delivery', to: '/operations/orders?status=OUT_FOR_DELIVERY' },
                    { label: 'Delivered', to: '/operations/orders?status=DELIVERED' },
                    { label: 'Products & Stock', to: '/operations/products' },
                    { label: 'Stock Adjustments', to: '/operations/stock-adjustments' },
                    { label: 'Pricing & Offers', to: '/operations/pricing-offers' },
                    { label: 'Issues & Follow-ups', to: '/operations/issues' },
                    { label: 'Customer Communication', to: '/operations/communication' },
                    { label: 'Activity History', to: '/operations/activity' },
                  { label: 'Change password', to: '/operations/security' },
                ]}
              />
            }
          >
            <Route index element={<OperationsDashboardPage />} />
            <Route path="orders" element={<OperationsOrdersPage mode="operations" />} />
              <Route path="products" element={<OperationsProductsPage />} />
              <Route path="stock-adjustments" element={<OperationsHistoryPage kind="stock" />} />
              <Route path="pricing-offers" element={<OperationsOffersPage />} />
              <Route path="issues" element={<OperationsIssuesPage />} />
              <Route path="communication" element={<OperationsCommunicationPage />} />
              <Route path="activity" element={<OperationsHistoryPage kind="activity" />} />
            <Route path="security" element={<ChangePasswordPage />} />
            <Route path="dispatch" element={<PlaceholderPage title="Dispatch" description="Ready-for-dispatch and delivery workflow." />} />
            <Route path="returns" element={<PlaceholderPage title="Returns & Exchanges" description="Operations returns and exchange handling." />} />
          </Route>
        </Route>

        <Route element={<StorefrontLayout />}>
          <Route index element={<HomePage />} />
          <Route path="personal-orders" element={<PersonalOrdersPage />} />
          <Route path="shop" element={<CataloguePage />} />
          <Route
            path="shop/sporty-unisex"
            element={<Navigate to="/shop/sporty-footwear" replace />}
          />
          <Route path="shop/:categorySlug" element={<CataloguePage />} />
          <Route path="products/:slug" element={<ProductDetailPage />} />
          <Route path="combos" element={<CuratedCombinationsPage />} />
          <Route path="new-arrivals" element={<CataloguePage mode="new-arrivals" />} />
          <Route path="search" element={<CataloguePage mode="search" />} />
          <Route path="cart" element={<CartPage />} />
          <Route element={<RequireRole roles={['CUSTOMER']} />}>
            <Route path="checkout" element={<CheckoutPage />} />
          </Route>
          <Route path="delivery" element={<StorefrontPlaceholder title="Delivery" description="Nairobi delivery information." />} />
          <Route path="returns" element={<StorefrontPlaceholder title="Returns & Exchanges" description="Returns and exchange policy information." />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="policies" element={<StorefrontPlaceholder title="Policies" description="Important store policies." />} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="register" element={<AuthPage mode="register" />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

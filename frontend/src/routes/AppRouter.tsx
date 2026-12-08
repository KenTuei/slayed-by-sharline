import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireRole } from '../components/auth/RequireRole'
import { PlaceholderPage } from '../components/common/PlaceholderPage'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { StorefrontLayout } from '../layouts/StorefrontLayout'
import { AuthPage } from '../pages/AuthPage'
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
import { AdminProductsPage } from '../pages/AdminProductsPage'
import { AdminProductImagesPage } from '../pages/AdminProductImagesPage'
import { OperationsOrdersPage } from '../pages/OperationsOrdersPage'
import { OperationsDashboardPage } from '../pages/OperationsDashboardPage'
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

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RequireRole roles={['CUSTOMER']} />}>
          <Route
            path="/account"
            element={
              <DashboardLayout
                title="My Account"
                basePath="/account"
                links={[
                  { label: 'Orders', to: '/account/orders' },
                  { label: 'Change password', to: '/account/security' },
                ]}
              />
            }
          >
            <Route index element={<CustomerDashboardPage />} />
            <Route path="orders" element={<CustomerOrdersPage />} />
            <Route path="security" element={<ChangePasswordPage />} />
            <Route path="profile" element={<PlaceholderPage title="Profile" description="Customer profile settings." />} />
            <Route path="addresses" element={<PlaceholderPage title="Delivery Addresses" description="Customer delivery addresses." />} />
            <Route path="wishlist" element={<PlaceholderPage title="Wishlist" description="Saved footwear and handbags." />} />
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
                  { label: 'Product Images', to: '/admin/products/images' },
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
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/images" element={<AdminProductImagesPage />} />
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
                links={[
                  { label: 'Incoming Orders', to: '/operations/orders' },
                  { label: 'Change password', to: '/operations/security' },
                ]}
              />
            }
          >
            <Route index element={<OperationsDashboardPage />} />
            <Route path="orders" element={<OperationsOrdersPage mode="operations" />} />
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
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireRole } from '../components/auth/RequireRole'
import { PlaceholderPage } from '../components/common/PlaceholderPage'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { StorefrontLayout } from '../layouts/StorefrontLayout'
import { AuthPage } from '../pages/AuthPage'
import { CataloguePage } from '../pages/CataloguePage'
import { CartPage } from '../pages/CartPage'
import { CheckoutPage } from '../pages/CheckoutPage'
import { CuratedCombinationsPage } from '../pages/CuratedCombinationsPage'
import { CustomerOrdersPage } from '../pages/CustomerOrdersPage'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PersonalOrdersPage } from '../pages/PersonalOrdersPage'
import { ProductDetailPage } from '../pages/ProductDetailPage'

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
                  { label: 'Profile', to: '/account/profile' },
                  { label: 'Addresses', to: '/account/addresses' },
                  { label: 'Wishlist', to: '/account/wishlist' },
                ]}
              />
            }
          >
            <Route index element={<PlaceholderPage title="Account Overview" description="Customer account overview." />} />
            <Route path="orders" element={<CustomerOrdersPage />} />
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
                title="Admin"
                basePath="/admin"
                links={[
                  { label: 'Products', to: '/admin/products' },
                  { label: 'Inventory', to: '/admin/inventory' },
                  { label: 'Orders', to: '/admin/orders' },
                  { label: 'Customers', to: '/admin/customers' },
                  { label: 'Reports', to: '/admin/reports' },
                ]}
              />
            }
          >
            <Route index element={<PlaceholderPage title="Admin Overview" description="Business dashboard foundation." />} />
            <Route path="products" element={<PlaceholderPage title="Products" description="Shoes and handbag product management." />} />
            <Route path="inventory" element={<PlaceholderPage title="Inventory" description="Variant and stock management." />} />
            <Route path="orders" element={<PlaceholderPage title="Orders" description="Administrative order management." />} />
            <Route path="customers" element={<PlaceholderPage title="Customers" description="Customer account management." />} />
            <Route path="reports" element={<PlaceholderPage title="Reports" description="Sales and business reporting." />} />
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
                  { label: 'Dispatch', to: '/operations/dispatch' },
                  { label: 'Returns', to: '/operations/returns' },
                ]}
              />
            }
          >
            <Route index element={<PlaceholderPage title="Operations Overview" description="Daily fulfilment dashboard foundation." />} />
            <Route path="orders" element={<PlaceholderPage title="Incoming Orders" description="Prepare and process customer orders." />} />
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
          <Route path="contact" element={<StorefrontPlaceholder title="Contact" description="Customer support and contact information." />} />
          <Route path="policies" element={<StorefrontPlaceholder title="Policies" description="Important store policies." />} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="register" element={<AuthPage mode="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

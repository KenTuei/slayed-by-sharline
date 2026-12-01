import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { PlaceholderPage } from '../components/common/PlaceholderPage'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { StorefrontLayout } from '../layouts/StorefrontLayout'
import { NotFoundPage } from '../pages/NotFoundPage'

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
          <Route path="orders" element={<PlaceholderPage title="My Orders" description="Customer order history." />} />
          <Route path="profile" element={<PlaceholderPage title="Profile" description="Customer profile settings." />} />
          <Route path="addresses" element={<PlaceholderPage title="Delivery Addresses" description="Customer delivery addresses." />} />
          <Route path="wishlist" element={<PlaceholderPage title="Wishlist" description="Saved footwear and handbags." />} />
        </Route>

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

        <Route element={<StorefrontLayout />}>
          <Route
            index
            element={
              <StorefrontPlaceholder
                title="Slayed By Sharline"
                description="The premium Nairobi storefront foundation is ready for the editorial homepage."
              />
            }
          />
          <Route path="shop" element={<StorefrontPlaceholder title="Shop" description="Browse women's shoes, men's shoes, sporty and unisex footwear, and handbags." />} />
          <Route path="shop/womens-shoes" element={<StorefrontPlaceholder title="Women's Shoes" description="Women's footwear catalogue and filters." />} />
          <Route path="shop/mens-shoes" element={<StorefrontPlaceholder title="Men's Shoes" description="Men's footwear catalogue and filters." />} />
          <Route path="shop/sporty-unisex" element={<StorefrontPlaceholder title="Sporty & Unisex" description="Unisex sporty footwear catalogue and sizing guidance." />} />
          <Route path="shop/handbags" element={<StorefrontPlaceholder title="Handbags" description="Handbag catalogue and category-specific filters." />} />
          <Route path="combos" element={<StorefrontPlaceholder title="Curated Combos" description="Complementary shoe-and-handbag combinations." />} />
          <Route path="new-arrivals" element={<StorefrontPlaceholder title="New Arrivals" description="Recently added shoes and handbags." />} />
          <Route path="search" element={<StorefrontPlaceholder title="Search" description="Search the Slayed By Sharline catalogue." />} />
          <Route path="cart" element={<StorefrontPlaceholder title="Shopping Bag" description="Shopping bag foundation." />} />
          <Route path="checkout" element={<StorefrontPlaceholder title="Checkout" description="Nairobi delivery checkout foundation." />} />
          <Route path="delivery" element={<StorefrontPlaceholder title="Delivery" description="Nairobi delivery information." />} />
          <Route path="returns" element={<StorefrontPlaceholder title="Returns & Exchanges" description="Returns and exchange policy information." />} />
          <Route path="contact" element={<StorefrontPlaceholder title="Contact" description="Customer support and contact information." />} />
          <Route path="policies" element={<StorefrontPlaceholder title="Policies" description="Important store policies." />} />
          <Route path="login" element={<StorefrontPlaceholder title="Sign In" description="Customer authentication foundation." />} />
          <Route path="register" element={<StorefrontPlaceholder title="Create Account" description="Customer registration foundation." />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

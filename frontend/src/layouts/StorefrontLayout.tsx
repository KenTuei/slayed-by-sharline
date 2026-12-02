import { Outlet, useLocation } from 'react-router-dom'
import { StorefrontFooter } from '../components/layout/StorefrontFooter'
import { AnnouncementBar } from '../components/navigation/AnnouncementBar'
import { StorefrontHeader } from '../components/navigation/StorefrontHeader'

export function StorefrontLayout() {
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen bg-cream text-brown">
      <AnnouncementBar />
      <StorefrontHeader overlay={pathname === '/'} />
      <main id="main-content">
        <Outlet />
      </main>
      <StorefrontFooter />
    </div>
  )
}

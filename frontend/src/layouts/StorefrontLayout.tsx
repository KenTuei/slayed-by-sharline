import { Outlet } from 'react-router-dom'
import { StorefrontFooter } from '../components/layout/StorefrontFooter'
import { AnnouncementBar } from '../components/navigation/AnnouncementBar'
import { StorefrontHeader } from '../components/navigation/StorefrontHeader'

export function StorefrontLayout() {
  return (
    <div className="min-h-screen bg-cream text-brown">
      <AnnouncementBar />
      <StorefrontHeader />
      <main id="main-content">
        <Outlet />
      </main>
      <StorefrontFooter />
    </div>
  )
}

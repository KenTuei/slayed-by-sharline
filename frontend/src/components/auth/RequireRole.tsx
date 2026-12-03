import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { UserRole } from '../../services/auth'

function getHomePath(roles: UserRole[]): string {
  if (roles.includes('ADMIN')) return '/admin'
  if (roles.includes('OPERATIONS')) return '/operations'
  return '/account'
}

export function RequireRole({ roles }: { roles: UserRole[] }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-[32rem] max-w-3xl items-center justify-center px-6 text-center">
        <p role="status" className="text-sm text-mocha">
          Checking your account…
        </p>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!roles.some((role) => user.roles.includes(role))) {
    return <Navigate to={getHomePath(user.roles)} replace />
  }

  return <Outlet />
}

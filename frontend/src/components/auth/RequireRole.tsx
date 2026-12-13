import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { UserRole } from '../../services/auth'
import { shouldRedirectToLogin } from '../../contexts/auth-session-policy'

function getHomePath(roles: UserRole[]): string {
  if (roles.includes('ADMIN')) return '/admin'
  if (roles.includes('OPERATIONS')) return '/operations'
  return '/account'
}

export function RequireRole({ roles }: { roles: UserRole[] }) {
  const { user, isLoading, initializationError, retrySession } = useAuth()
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

  if (initializationError) {
    return (
      <main className="mx-auto flex min-h-[32rem] max-w-3xl flex-col items-center justify-center gap-4 px-6 text-center">
        <p role="alert" className="max-w-xl text-sm leading-6 text-mocha">
          We could not confirm your sign-in because the server could not be reached. Your account has not been signed out.
        </p>
        <button type="button" onClick={() => void retrySession()} className="min-h-11 rounded-full bg-brown px-5 text-sm font-semibold text-cream hover:bg-mocha">
          Retry connection
        </button>
        <p className="text-xs text-mocha">{initializationError}</p>
      </main>
    )
  }

  if (shouldRedirectToLogin({ loading: isLoading, initializationError, hasUser: Boolean(user) })) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!roles.some((role) => user!.roles.includes(role))) {
    return <Navigate to={getHomePath(user!.roles)} replace />
  }

  return <Outlet />
}

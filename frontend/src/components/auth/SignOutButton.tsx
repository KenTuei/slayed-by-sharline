import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export function SignOutButton() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isSigningOut, setIsSigningOut] = useState(false)

  const handleSignOut = async () => {
    setError('')
    setIsSigningOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (signOutError: unknown) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : 'We could not sign you out. Please try again.',
      )
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        disabled={isSigningOut}
        onClick={handleSignOut}
        className="rounded-full border border-brown px-4 py-2 text-sm font-semibold text-brown transition-colors hover:bg-beige disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSigningOut ? 'Signing out…' : 'Sign out'}
      </button>
      {error && (
        <p role="alert" className="mt-2 max-w-xs text-right text-xs text-error">
          {error}
        </p>
      )}
    </div>
  )
}

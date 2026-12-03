import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from '../services/auth'
import type {
  AuthUser,
  Credentials,
  RegistrationDetails,
} from '../services/auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [initializationError, setInitializationError] = useState<string | null>(
    null,
  )

  useEffect(() => {
    let active = true

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch((error: unknown) => {
        if (active) {
          setInitializationError(
            error instanceof Error
              ? error.message
              : 'We could not check your sign-in status.',
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = async (credentials: Credentials) => {
    const authenticatedUser = await loginRequest(credentials)
    setUser(authenticatedUser)
    setInitializationError(null)
    return authenticatedUser
  }

  const register = async (details: RegistrationDetails) => {
    const registeredUser = await registerRequest(details)
    setUser(registeredUser)
    setInitializationError(null)
    return registeredUser
  }

  const logout = async () => {
    try {
      await logoutRequest()
    } finally {
      setUser(null)
      setInitializationError(null)
    }
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        initializationError,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

import { createContext } from 'react'
import type {
  AuthUser,
  LoginCredentials,
  RegistrationDetails,
} from '../services/auth'

export interface AuthContextValue {
  user: AuthUser | null
  isLoading: boolean
  initializationError: string | null
  retrySession: () => Promise<void>
  sessionWarning: string | null
  renewSessionNow: () => Promise<void>
  login: (credentials: LoginCredentials) => Promise<AuthUser>
  register: (details: RegistrationDetails) => Promise<AuthUser>
  googleLogin: (credential: string) => Promise<AuthUser>
  completePhone: (phoneNumber: string) => Promise<AuthUser>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

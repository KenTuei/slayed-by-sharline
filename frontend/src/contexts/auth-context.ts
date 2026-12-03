import { createContext } from 'react'
import type {
  AuthUser,
  Credentials,
  RegistrationDetails,
} from '../services/auth'

export interface AuthContextValue {
  user: AuthUser | null
  isLoading: boolean
  initializationError: string | null
  login: (credentials: Credentials) => Promise<AuthUser>
  register: (details: RegistrationDetails) => Promise<AuthUser>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

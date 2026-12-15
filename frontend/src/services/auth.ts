import { getApiUrl, getCsrfToken } from './api'

export type UserRole = 'CUSTOMER' | 'ADMIN' | 'OPERATIONS'

export interface AuthUser {
  id: string
  fullName: string
  email: string
  roles: UserRole[]
  phoneNumber?: string | null
  emailVerified?: boolean
  verificationEmailSent?: boolean
  sessionExpiresAt?: string
  sessionIdleExpiresAt?: string
}
export interface LoginCredentials {
  identifier: string
  password: string
}

export interface RegistrationDetails {
  fullName: string
  phoneNumber: string
  email: string
  password: string
}

export interface PasswordChange {
  currentPassword: string
  newPassword: string
}

interface ApiErrorBody {
  message?: string
  fieldErrors?: Record<string, string>
}

export class AuthApiError extends Error {
  readonly fieldErrors: Record<string, string>
  readonly status: number

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message)
    this.name = 'AuthApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readFieldErrors(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}

  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  )
}

function parseUser(value: unknown): AuthUser {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.fullName !== 'string' ||
    typeof value.email !== 'string' ||
    !Array.isArray(value.roles) ||
    !value.roles.every(
      (role): role is UserRole =>
        role === 'CUSTOMER' || role === 'ADMIN' || role === 'OPERATIONS',
    )
  ) {
    throw new Error('The server returned an invalid account response.')
  }

  return {
    id: value.id,
    fullName: value.fullName,
    email: value.email,
    roles: value.roles,
    phoneNumber: typeof value.phoneNumber === 'string' ? value.phoneNumber : null,
    emailVerified: value.emailVerified === true,
    verificationEmailSent: typeof value.verificationEmailSent === 'boolean'
      ? value.verificationEmailSent
      : undefined,
    sessionExpiresAt: undefined,
  }
}

async function readUser(response: Response): Promise<AuthUser> {
  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new Error('The server returned an unreadable account response.')
  }
  return {
    ...parseUser(responseBody),
    sessionExpiresAt: response.headers.get('X-SBS-SESSION-EXPIRES-AT') ?? undefined,
    sessionIdleExpiresAt: response.headers.get('X-SBS-SESSION-IDLE-EXPIRES-AT') ?? undefined,
  }
}

export async function renewAuthSession(): Promise<{ absoluteExpiry: string; idleExpiry: string } | null> {
  const csrfToken = await getCsrfToken()
  let response: Response
  try {
    response = await fetch(getApiUrl('/api/auth/session/renew'), {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json', [csrfToken.headerName]: csrfToken.token },
    })
  } catch {
    throw new AuthApiError('We could not reach the server to renew your session.', 0)
  }
  if (!response.ok) {
    if (response.status === 401) return null
    throw await readError(response)
  }
  const absoluteExpiry = response.headers.get('X-SBS-SESSION-EXPIRES-AT')
  const idleExpiry = response.headers.get('X-SBS-SESSION-IDLE-EXPIRES-AT')
  if (!absoluteExpiry || !idleExpiry) throw new Error('The server returned incomplete session renewal details.')
  return { absoluteExpiry, idleExpiry }
}

async function readError(response: Response): Promise<AuthApiError> {
  let responseBody: unknown

  try {
    responseBody = await response.json()
  } catch {
    return new AuthApiError(
      'We could not complete your request. Please try again.',
      response.status,
    )
  }

  const body: ApiErrorBody = isRecord(responseBody)
    ? {
        message:
          typeof responseBody.message === 'string'
            ? responseBody.message
            : undefined,
        fieldErrors: readFieldErrors(responseBody.fieldErrors),
      }
    : {}

  return new AuthApiError(
    body.message ?? 'We could not complete your request. Please try again.',
    response.status,
    body.fieldErrors,
  )
}

async function sendCredentials(
  path: string,
  credentials: LoginCredentials | RegistrationDetails,
): Promise<AuthUser> {
  const csrfToken = await getCsrfToken()
  let response: Response

  try {
    response = await fetch(getApiUrl(path), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        [csrfToken.headerName]: csrfToken.token,
      },
      body: JSON.stringify(credentials),
    })
  } catch {
    throw new AuthApiError(
      'We could not reach the server. Please check your connection and try again.',
      0,
    )
  }

  if (!response.ok) {
    throw await readError(response)
  }

  return readUser(response)
}

export function register(details: RegistrationDetails): Promise<AuthUser> {
  return sendCredentials('/api/auth/register', details)
}

export function login(credentials: LoginCredentials): Promise<AuthUser> {
  return sendCredentials('/api/auth/login', credentials)
}

export async function confirmEmailVerification(token: string): Promise<void> {
  const csrf = await getCsrfToken()
  const response = await fetch(getApiUrl('/api/auth/email-verification/confirm'), { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token }, body: JSON.stringify({ token }) })
  if (!response.ok) throw await readError(response)
}

export async function requestEmailVerification(): Promise<void> {
  const csrf = await getCsrfToken()
  const response = await fetch(getApiUrl('/api/auth/email-verification/request'), { method: 'POST', credentials: 'include', headers: { [csrf.headerName]: csrf.token } })
  if (!response.ok) throw await readError(response)
}

async function authMutation(path:string, body:unknown):Promise<AuthUser>{const csrf=await getCsrfToken();const response=await fetch(getApiUrl(path),{method:'POST',credentials:'include',headers:{'Content-Type':'application/json',[csrf.headerName]:csrf.token},body:JSON.stringify(body)});if(!response.ok)throw await readError(response);return readUser(response)}
export function googleLogin(credential:string):Promise<AuthUser>{return authMutation('/api/auth/google',{credential})}
export function completePhone(phoneNumber:string):Promise<AuthUser>{return authMutation('/api/auth/phone',{phoneNumber})}
export async function linkGoogle(credential:string):Promise<void>{const csrf=await getCsrfToken();const response=await fetch(getApiUrl('/api/auth/google/link'),{method:'POST',credentials:'include',headers:{'Content-Type':'application/json',[csrf.headerName]:csrf.token},body:JSON.stringify({credential})});if(!response.ok)throw await readError(response)}

export async function getCurrentUser(): Promise<AuthUser | null> {
  let response: Response
  try {
    response = await fetch(getApiUrl('/api/auth/me'), {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new AuthApiError(
      'We could not reach the server to check your sign-in status.',
      0,
    )
  }

  if (response.status === 401) {
    const renewed = await renewAuthSession()
    if (!renewed) return null
    try {
      response = await fetch(getApiUrl('/api/auth/me'), {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      })
    } catch {
      throw new AuthApiError('We could not reach the server to check your sign-in status.', 0)
    }
    if (response.status === 401) return null
  }
  if (!response.ok) throw await readError(response)
  return readUser(response)
}

export async function logout(): Promise<void> {
  const csrfToken = await getCsrfToken()
  let response: Response

  try {
    response = await fetch(getApiUrl('/api/auth/logout'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        [csrfToken.headerName]: csrfToken.token,
      },
    })
  } catch {
    throw new AuthApiError(
      'We could not reach the server to sign you out. Please try again.',
      0,
    )
  }

  if (!response.ok) throw await readError(response)
}

export async function changePassword(passwordChange: PasswordChange): Promise<void> {
  const csrfToken = await getCsrfToken()
  let response: Response

  try {
    response = await fetch(getApiUrl('/api/auth/change-password'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        [csrfToken.headerName]: csrfToken.token,
      },
      body: JSON.stringify(passwordChange),
    })
  } catch {
    throw new AuthApiError(
      'We could not reach the server. Please check your connection and try again.',
      0,
    )
  }

  if (!response.ok) throw await readError(response)
}

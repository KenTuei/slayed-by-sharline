import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  googleLogin as googleLoginRequest,
  completePhone as completePhoneRequest,
  renewAuthSession,
} from '../services/auth'
import type { AuthUser, LoginCredentials, RegistrationDetails } from '../services/auth'
import {
  AUTH_ACTIVITY_EVENTS,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_RENEWAL_INTERVAL_MS,
  canAttemptSessionRenewal,
  SESSION_WARNING_WINDOW_MS,
  shouldRenewForActivity,
} from './auth-session-policy'

type WarningKind = 'idle' | 'absolute' | 'expired' | 'renewal-failure'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [initializationError, setInitializationError] = useState<string | null>(null)
  const [sessionWarning, setSessionWarning] = useState<string | null>(null)
  const [warningKind, setWarningKind] = useState<WarningKind | null>(null)
  const lastActivity = useRef(0)
  const lastRenewal = useRef(0)
  const lastRenewalAttempt = useRef(0)
  const renewalInFlight = useRef<Promise<void> | null>(null)
  const sessionEndHandled = useRef(false)

  const checkSession = useCallback(async () => {
    setIsLoading(true)
    setInitializationError(null)
    try {
      const current = await getCurrentUser()
      setUser(current)
      if (current) {
        lastActivity.current = Date.now()
        lastRenewal.current = Date.now()
        lastRenewalAttempt.current = 0
        sessionEndHandled.current = false
      }
    } catch (error: unknown) {
      setInitializationError(error instanceof Error ? error.message : 'We could not check your sign-in status.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { void checkSession() }, 0)
    return () => window.clearTimeout(timer)
  }, [checkSession])

  const applyUser = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser)
    setInitializationError(null)
    setWarningKind(null)
    setSessionWarning(null)
    lastActivity.current = Date.now()
    lastRenewal.current = Date.now()
    lastRenewalAttempt.current = 0
    sessionEndHandled.current = false
  }

  const login = async (credentials: LoginCredentials) => {
    const authenticatedUser = await loginRequest(credentials)
    applyUser(authenticatedUser)
    return authenticatedUser
  }

  const register = async (details: RegistrationDetails) => {
    const registeredUser = await registerRequest(details)
    applyUser(registeredUser)
    return registeredUser
  }

  const googleLogin = async (credential: string) => {
    const authenticated = await googleLoginRequest(credential)
    applyUser(authenticated)
    return authenticated
  }

  const completePhone = async (phoneNumber: string) => {
    const updated = await completePhoneRequest(phoneNumber)
    applyUser(updated)
    return updated
  }

  const logout = async () => {
    try { await logoutRequest() } finally {
      setUser(null)
      setInitializationError(null)
      setWarningKind(null)
      setSessionWarning(null)
      sessionEndHandled.current = true
    }
  }

  const renew = useCallback(async (force = false) => {
    if (renewalInFlight.current) return renewalInFlight.current
    const attemptTime = Date.now()
    if (!canAttemptSessionRenewal(attemptTime, lastRenewalAttempt.current, force)) return
    lastRenewalAttempt.current = attemptTime
    const task = (async () => {
      try {
        const renewed = await renewAuthSession()
        if (!renewed) {
          sessionEndHandled.current = true
          setUser(null)
          setWarningKind('expired')
          setSessionWarning('Your session expired. Please sign in again.')
          return
        }
        setUser((current) => current ? {
          ...current,
          sessionExpiresAt: renewed.absoluteExpiry,
          sessionIdleExpiresAt: renewed.idleExpiry,
        } : current)
        lastRenewal.current = Date.now()
        setWarningKind(null)
        setSessionWarning(null)
      } catch (error: unknown) {
        setWarningKind('renewal-failure')
        setSessionWarning(error instanceof Error
          ? 'We could not renew your sign-in because the server is temporarily unavailable. Your work is still here; retry when your connection returns.'
          : 'We could not renew your sign-in. Please retry.')
      }
    })()
    renewalInFlight.current = task
    try { await task } finally { renewalInFlight.current = null }
  }, [])

  useEffect(() => {
    if (!user) {
      return
    }

    const markActivity = () => {
      lastActivity.current = Date.now()
      if (Date.now() - lastRenewal.current >= SESSION_RENEWAL_INTERVAL_MS) void renew()
      if (warningKind === 'idle') {
        setWarningKind(null)
        setSessionWarning(null)
      }
    }
    const interval = window.setInterval(() => {
      const now = Date.now()
      if (shouldRenewForActivity({
        visible: document.visibilityState === 'visible', now,
        lastActivity: lastActivity.current, lastRenewal: lastRenewal.current,
      })) {
        void renew()
      }

      const localIdleExpiry = lastActivity.current + SESSION_IDLE_TIMEOUT_MS
      const serverIdleExpiry = Date.parse(user.sessionIdleExpiresAt ?? '')
      const idleExpiry = Number.isFinite(serverIdleExpiry)
        ? Math.min(localIdleExpiry, serverIdleExpiry)
        : localIdleExpiry
      const absoluteExpiry = Date.parse(user.sessionExpiresAt ?? '')
      const nextExpiry = Number.isFinite(absoluteExpiry) ? Math.min(idleExpiry, absoluteExpiry) : idleExpiry
      const remaining = nextExpiry - now
      if (remaining <= 0 && !sessionEndHandled.current) {
        sessionEndHandled.current = true
        void logoutRequest().catch(() => undefined)
        setUser(null)
        setWarningKind('expired')
        setSessionWarning('Your session expired. Please sign in again.')
      } else if (remaining <= SESSION_WARNING_WINDOW_MS) {
        if (warningKind !== 'renewal-failure') {
          const isAbsoluteWarning = Number.isFinite(absoluteExpiry) && absoluteExpiry <= idleExpiry
          setWarningKind(isAbsoluteWarning ? 'absolute' : 'idle')
          setSessionWarning(isAbsoluteWarning
            ? 'Your 12-hour session limit is approaching. Save your work and sign in again to continue.'
            : 'Your session will end after inactivity in about five minutes. Continue working to stay signed in.')
        }
      }
    }, 30_000)

    const events: ReadonlyArray<(typeof AUTH_ACTIVITY_EVENTS)[number]> = AUTH_ACTIVITY_EVENTS
    events.forEach((event) => window.addEventListener(event, markActivity, { passive: true }))
    window.addEventListener('sbs-user-activity', markActivity)
    document.addEventListener('visibilitychange', markActivity)
    return () => {
      window.clearInterval(interval)
      events.forEach((event) => window.removeEventListener(event, markActivity))
      window.removeEventListener('sbs-user-activity', markActivity)
      document.removeEventListener('visibilitychange', markActivity)
    }
  }, [user, renew, warningKind])

  return (
    <AuthContext.Provider value={{
      user, isLoading, initializationError, retrySession: checkSession,
      sessionWarning, renewSessionNow: renew, login, register, googleLogin,
      completePhone, logout,
    }}>
      {sessionWarning && (
        <div role="status" className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-3 bg-[#38271f] px-4 py-2 text-center text-sm text-[#f5efe5] shadow-lg">
          <span>{sessionWarning}</span>
          {warningKind === 'idle' && <button type="button" onClick={() => { lastActivity.current = Date.now(); void renew(true) }} className="rounded-full border border-[#c6a77b] px-3 py-1 font-semibold text-[#f5efe5]">Stay signed in</button>}
        </div>
      )}
      {children}
    </AuthContext.Provider>
  )
}

export const AUTH_ACTIVITY_EVENTS = [
  'pointerdown', 'pointermove', 'mousedown', 'keydown', 'input', 'change',
  'click', 'scroll', 'wheel', 'touchstart', 'focus',
] as const

export const SESSION_RENEWAL_INTERVAL_MS = 5 * 60 * 1000
export const SESSION_RENEWAL_RETRY_COOLDOWN_MS = 60 * 1000
export const RECENT_ACTIVITY_WINDOW_MS = 2 * 60 * 1000
export const SESSION_WARNING_WINDOW_MS = 5 * 60 * 1000
export const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000

export function shouldRenewForActivity(input: {
  visible: boolean
  now: number
  lastActivity: number
  lastRenewal: number
}): boolean {
  return input.visible
    && input.now - input.lastActivity <= RECENT_ACTIVITY_WINDOW_MS
    && input.now - input.lastRenewal >= SESSION_RENEWAL_INTERVAL_MS
}

export function canAttemptSessionRenewal(now: number, lastAttempt: number, force = false): boolean {
  return force || now - lastAttempt >= SESSION_RENEWAL_RETRY_COOLDOWN_MS
}

export function shouldRedirectToLogin(input: {
  loading: boolean
  initializationError: string | null
  hasUser: boolean
}): boolean {
  return !input.loading && !input.initializationError && !input.hasUser
}

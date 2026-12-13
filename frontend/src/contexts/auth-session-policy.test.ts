import { describe, expect, it } from 'vitest'
import {
  AUTH_ACTIVITY_EVENTS,
  SESSION_IDLE_TIMEOUT_MS,
  shouldRedirectToLogin,
  shouldRenewForActivity,
} from './auth-session-policy'

describe('auth session policy', () => {
  it('tracks form, pointer, keyboard, scroll and touch activity', () => {
    expect(AUTH_ACTIVITY_EVENTS).toEqual(expect.arrayContaining([
      'pointerdown', 'pointermove', 'click', 'keydown', 'input', 'change', 'scroll', 'wheel', 'touchstart',
    ]))
    expect(SESSION_IDLE_TIMEOUT_MS).toBe(30 * 60 * 1000)
  })

  it('renews only for recent activity in a visible tab', () => {
    const now = 10 * 60 * 1000
    expect(shouldRenewForActivity({ visible: true, now, lastActivity: now - 1000, lastRenewal: now - 6 * 60 * 1000 })).toBe(true)
    expect(shouldRenewForActivity({ visible: false, now, lastActivity: now - 1000, lastRenewal: now - 6 * 60 * 1000 })).toBe(false)
    expect(shouldRenewForActivity({ visible: true, now, lastActivity: now - 3 * 60 * 1000, lastRenewal: now - 6 * 60 * 1000 })).toBe(false)
    expect(shouldRenewForActivity({ visible: true, now, lastActivity: now - 1000, lastRenewal: now - 2 * 60 * 1000 })).toBe(false)
  })

  it('does not redirect an unresolved session startup network failure to login', () => {
    expect(shouldRedirectToLogin({ loading: false, initializationError: 'network unavailable', hasUser: false })).toBe(false)
    expect(shouldRedirectToLogin({ loading: false, initializationError: null, hasUser: false })).toBe(true)
    expect(shouldRedirectToLogin({ loading: true, initializationError: null, hasUser: false })).toBe(false)
  })
})

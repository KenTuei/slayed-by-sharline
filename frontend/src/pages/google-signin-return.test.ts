import { describe, expect, it } from 'vitest'
import { getGoogleSignInDestination } from './google-signin-return'

describe('Google sign-in return destination', () => {
  const checkoutState = { from: { pathname: '/checkout' } }

  it('returns customers with a phone number to checkout after a checkout redirect', () => {
    expect(getGoogleSignInDestination(true, checkoutState)).toEqual({ path: '/checkout' })
  })

  it('carries checkout return state through phone completion', () => {
    expect(getGoogleSignInDestination(false, checkoutState)).toEqual({
      path: '/account/complete-profile',
      state: { returnTo: '/checkout' },
    })
  })

  it('uses the customer account when there is no checkout return path', () => {
    expect(getGoogleSignInDestination(true, null)).toEqual({ path: '/account' })
    expect(getGoogleSignInDestination(false, null)).toEqual({
      path: '/account/complete-profile',
      state: { returnTo: '/account' },
    })
  })
})

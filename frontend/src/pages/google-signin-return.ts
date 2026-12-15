export interface GoogleSignInDestination {
  path: string
  state?: { returnTo: '/checkout' | '/account' }
}

function wasRedirectedFromCheckout(state: unknown): boolean {
  if (typeof state !== 'object' || state === null || !('from' in state)) return false
  const from = state.from
  return typeof from === 'object' && from !== null
    && 'pathname' in from && from.pathname === '/checkout'
}

export function getGoogleSignInDestination(
  hasPhoneNumber: boolean,
  locationState: unknown,
): GoogleSignInDestination {
  const returnTo = wasRedirectedFromCheckout(locationState) ? '/checkout' : '/account'
  return hasPhoneNumber
    ? { path: returnTo }
    : { path: '/account/complete-profile', state: { returnTo } }
}

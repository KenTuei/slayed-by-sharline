const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ?? ''

export interface CsrfToken {
  token: string
  headerName: string
}

export async function getCsrfToken(): Promise<CsrfToken> {
  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/auth/csrf`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new Error('We could not reach the server to verify this request.')
  }

  if (!response.ok) {
    throw new Error('We could not verify this request. Please try again.')
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    throw new Error('The server returned an unreadable security token.')
  }
  if (
    typeof responseBody !== 'object' ||
    responseBody === null ||
    !('token' in responseBody) ||
    typeof responseBody.token !== 'string' ||
    !('headerName' in responseBody) ||
    typeof responseBody.headerName !== 'string'
  ) {
    throw new Error('The server returned an invalid security token.')
  }

  return {
    token: responseBody.token,
    headerName: responseBody.headerName,
  }
}

export function getApiUrl(path: string): string {
  return `${apiBaseUrl}${path}`
}

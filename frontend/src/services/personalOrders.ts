import { getApiUrl, getCsrfToken } from './api'

interface CreatePersonalOrderRequest {
  fullName: string
  phoneNumber: string
  email: string
  description: string
  referenceUrl: string
}

interface PersonalOrderSubmissionResponse {
  message: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toStringMap(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}

  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  )
}

export class PersonalOrderSubmissionError extends Error {
  readonly fieldErrors: Record<string, string>

  constructor(
    message: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message)
    this.name = 'PersonalOrderSubmissionError'
    this.fieldErrors = fieldErrors
  }
}

export async function submitPersonalOrderRequest(
  request: CreatePersonalOrderRequest,
): Promise<PersonalOrderSubmissionResponse> {
  let response: Response

  let csrfToken: Awaited<ReturnType<typeof getCsrfToken>>
  try {
    csrfToken = await getCsrfToken()
  } catch (error: unknown) {
    throw new PersonalOrderSubmissionError(
      error instanceof Error
        ? error.message
        : 'We could not verify your request. Please try again.',
    )
  }

  try {
    response = await fetch(getApiUrl('/api/personal-orders'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        [csrfToken.headerName]: csrfToken.token,
      },
      body: JSON.stringify(request),
    })
  } catch {
    throw new PersonalOrderSubmissionError(
      'We could not reach the server. Please check your connection and try again.',
    )
  }

  let responseBody: unknown
  try {
    responseBody = await response.json()
  } catch {
    if (response.ok) {
      throw new PersonalOrderSubmissionError(
        'The server returned an unreadable response. Please try again.',
      )
    }

    throw new PersonalOrderSubmissionError(
      'We could not submit your request. Please try again later.',
    )
  }

  if (!response.ok) {
    if (isRecord(responseBody) && typeof responseBody.message === 'string') {
      throw new PersonalOrderSubmissionError(
        responseBody.message,
        toStringMap(responseBody.fieldErrors),
      )
    }

    throw new PersonalOrderSubmissionError(
      'We could not submit your request. Please try again later.',
    )
  }

  if (isRecord(responseBody) && typeof responseBody.message === 'string') {
    return { message: responseBody.message }
  }

  throw new PersonalOrderSubmissionError(
    'The server returned an invalid response. Please try again.',
  )
}

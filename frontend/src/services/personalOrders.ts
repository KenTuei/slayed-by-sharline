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
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ?? ''
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}/api/personal-orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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

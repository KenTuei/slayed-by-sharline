import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import {
  PersonalOrderSubmissionError,
  submitPersonalOrderRequest,
} from '../services/personalOrders'

interface PersonalOrderFormValues {
  fullName: string
  phone: string
  email: string
  description: string
  referenceUrl: string
}

type PersonalOrderField = keyof PersonalOrderFormValues
type PersonalOrderErrors = Partial<Record<PersonalOrderField, string>>

const apiFieldToFormField: Record<string, PersonalOrderField> = {
  fullName: 'fullName',
  phoneNumber: 'phone',
  email: 'email',
  description: 'description',
  referenceUrl: 'referenceUrl',
}

const initialFormValues: PersonalOrderFormValues = {
  fullName: '',
  phone: '',
  email: '',
  description: '',
  referenceUrl: '',
}

const inputClassName =
  'mt-2 block w-full rounded-xl border border-sand/70 bg-cream px-4 py-3 text-sm text-brown outline-none transition-colors placeholder:text-mocha/60 focus:border-mocha'

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null

  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-error">
      {message}
    </p>
  )
}

function validateForm(values: PersonalOrderFormValues): PersonalOrderErrors {
  const errors: PersonalOrderErrors = {}
  const email = values.email.trim()
  const referenceUrl = values.referenceUrl.trim()

  if (!values.fullName.trim()) {
    errors.fullName = 'Enter your full name.'
  }

  if (!values.phone.trim()) {
    errors.phone = 'Enter a phone number so we can contact you.'
  }

  if (!values.description.trim()) {
    errors.description = 'Describe the item you are looking for.'
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (referenceUrl) {
    try {
      const url = new URL(referenceUrl)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        errors.referenceUrl = 'Use a web link that starts with http:// or https://.'
      }
    } catch {
      errors.referenceUrl = 'Enter a valid product URL.'
    }
  }

  return errors
}

export function PersonalOrdersPage() {
  const [values, setValues] = useState(initialFormValues)
  const [errors, setErrors] = useState<PersonalOrderErrors>({})
  const [submitted, setSubmitted] = useState(false)
  const [submittedMessage, setSubmittedMessage] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateField = <Field extends keyof PersonalOrderFormValues>(
    field: Field,
    value: string,
  ) => {
    setValues((currentValues) => ({ ...currentValues, [field]: value }))
    setErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }))
    setSubmitError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formErrors = validateForm(values)
    setErrors(formErrors)

    if (Object.keys(formErrors).length > 0) return

    setSubmitError('')
    setIsSubmitting(true)

    try {
      const response = await submitPersonalOrderRequest({
        fullName: values.fullName.trim(),
        phoneNumber: values.phone.trim(),
        email: values.email.trim(),
        description: values.description.trim(),
        referenceUrl: values.referenceUrl.trim(),
      })
      setSubmittedMessage(response.message)
      setSubmitted(true)
    } catch (error: unknown) {
      if (error instanceof PersonalOrderSubmissionError) {
        const fieldErrors: PersonalOrderErrors = {}
        Object.entries(error.fieldErrors).forEach(([field, message]) => {
          const formField = apiFieldToFormField[field]
          if (formField) fieldErrors[formField] = message
        })
        setErrors(fieldErrors)
        setSubmitError(error.message)
      } else if (error instanceof Error) {
        setSubmitError(error.message)
      } else {
        setSubmitError('We could not submit your request. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const startAnotherRequest = () => {
    setValues(initialFormValues)
    setErrors({})
    setSubmitError('')
    setSubmittedMessage('')
    setSubmitted(false)
  }

  return (
    <section aria-labelledby="personal-orders-heading">
      <PageContainer className="py-14 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
            A separate enquiry service
          </p>
          <h1
            id="personal-orders-heading"
            className="font-display text-4xl leading-tight tracking-tight text-brown sm:text-5xl"
          >
            Personal Orders
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-brown/80">
            Looking for something beyond our regular shoes-and-handbags
            collection? Send an enquiry about an item you would like Sharline
            to source.
          </p>

          <div className="mt-7 rounded-tl-[2rem] rounded-br-[2rem] border border-sand/60 bg-beige/60 p-5 sm:p-7">
            <h2 className="font-display text-2xl text-brown">How it works</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-brown/80">
              <li>
                A request is an enquiry, not a confirmed purchase. Pricing,
                availability, sourcing, shipping and delivery are discussed and
                confirmed with you before proceeding.
              </li>
              <li>
                Sharline personally arranges sourcing and shipping, then
                coordinates delivery after the item arrives.
              </li>
              <li>
                Initial delivery operations focus on Nairobi. Any expansion
                will be discussed separately.
              </li>
            </ul>
          </div>

          <div className="mt-9 rounded-3xl border border-sand/60 bg-white/70 p-5 shadow-soft sm:p-8">
            {submitted ? (
              <div
                role="status"
                aria-live="polite"
                className="py-4 text-center sm:py-8"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
                  Enquiry received
                </p>
                <h2 className="mt-3 font-display text-3xl text-brown">
                  Thank you for your enquiry
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-mocha">
                  {submittedMessage}
                </p>
                <button
                  type="button"
                  onClick={startAnotherRequest}
                  className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full border border-brown px-5 py-2.5 text-sm font-semibold text-brown transition-colors hover:bg-beige"
                >
                  Start another request
                </button>
              </div>
            ) : (
              <>
                <h2 className="font-display text-2xl text-brown">
                  Tell us what you are looking for
                </h2>
                <p className="mt-2 text-sm leading-6 text-mocha">
                  Fields marked with <span className="font-semibold">*</span>{' '}
                  are required.
                </p>

                <form
                  className="mt-6 space-y-5"
                  noValidate
                  onSubmit={handleSubmit}
                  aria-busy={isSubmitting}
                >
                  <div>
                    <label
                      htmlFor="personal-order-full-name"
                      className="text-sm font-medium text-brown"
                    >
                      Full name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="personal-order-full-name"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      maxLength={150}
                      value={values.fullName}
                      onChange={(event) =>
                        updateField('fullName', event.currentTarget.value)
                      }
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? 'personal-order-full-name-error' : undefined
                      }
                      className={inputClassName}
                    />
                    <FieldError
                      id="personal-order-full-name-error"
                      message={errors.fullName}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="personal-order-phone"
                        className="text-sm font-medium text-brown"
                      >
                        Phone number <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="personal-order-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={32}
                        value={values.phone}
                        onChange={(event) =>
                          updateField('phone', event.currentTarget.value)
                        }
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={
                          errors.phone ? 'personal-order-phone-error' : undefined
                        }
                        className={inputClassName}
                      />
                      <FieldError
                        id="personal-order-phone-error"
                        message={errors.phone}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="personal-order-email"
                        className="text-sm font-medium text-brown"
                      >
                        Email address <span className="text-mocha">(optional)</span>
                      </label>
                      <input
                        id="personal-order-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        value={values.email}
                        onChange={(event) =>
                          updateField('email', event.currentTarget.value)
                        }
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={
                          errors.email ? 'personal-order-email-error' : undefined
                        }
                        className={inputClassName}
                      />
                      <FieldError
                        id="personal-order-email-error"
                        message={errors.email}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="personal-order-description"
                      className="text-sm font-medium text-brown"
                    >
                      Description of the requested item{' '}
                      <span aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="personal-order-description"
                      name="description"
                      rows={5}
                      maxLength={2000}
                      value={values.description}
                      onChange={(event) =>
                        updateField('description', event.currentTarget.value)
                      }
                      aria-invalid={Boolean(errors.description)}
                      aria-describedby={
                        errors.description
                          ? 'personal-order-description-error'
                          : undefined
                      }
                      className={inputClassName}
                    />
                    <FieldError
                      id="personal-order-description-error"
                      message={errors.description}
                    />
                  </div>

                  <fieldset className="space-y-5 border-t border-beige pt-5">
                    <legend className="font-display text-xl text-brown">
                      Reference details{' '}
                      <span className="font-sans text-sm text-mocha">
                        (optional)
                      </span>
                    </legend>
                    <p className="text-sm leading-6 text-mocha">
                      Image uploads are not available yet. If you have a
                      reference, paste a product link below.
                    </p>

                    <div>
                      <label
                        htmlFor="personal-order-reference-url"
                        className="text-sm font-medium text-brown"
                      >
                        Product URL
                      </label>
                      <input
                        id="personal-order-reference-url"
                        name="referenceUrl"
                        type="url"
                        inputMode="url"
                        autoComplete="url"
                        maxLength={2048}
                        placeholder="https://"
                        value={values.referenceUrl}
                        onChange={(event) =>
                          updateField('referenceUrl', event.currentTarget.value)
                        }
                        aria-invalid={Boolean(errors.referenceUrl)}
                        aria-describedby={
                          errors.referenceUrl
                            ? 'personal-order-reference-url-error'
                            : undefined
                        }
                        className={inputClassName}
                      />
                      <FieldError
                        id="personal-order-reference-url-error"
                        message={errors.referenceUrl}
                      />
                    </div>
                  </fieldset>

                  {submitError && (
                    <p role="alert" className="text-sm leading-6 text-error">
                      {submitError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-12 items-center justify-center rounded-full bg-brown px-6 py-3 text-sm font-semibold text-cream transition-colors hover:bg-mocha disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting ? 'Sending enquiry…' : 'Submit request'}
                  </button>
                </form>
              </>
            )}
          </div>

          <Link
            to="/shop"
            className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brown underline decoration-sand underline-offset-4 transition-colors hover:text-mocha"
          >
            Browse the current collection
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </PageContainer>
    </section>
  )
}

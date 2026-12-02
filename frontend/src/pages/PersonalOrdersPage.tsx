import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'

interface PersonalOrderFormValues {
  fullName: string
  phone: string
  email: string
  description: string
  referenceUrl: string
}

type PersonalOrderField = keyof PersonalOrderFormValues | 'referenceImage'
type PersonalOrderErrors = Partial<Record<PersonalOrderField, string>>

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

function validateForm(
  values: PersonalOrderFormValues,
  referenceImage: File | null,
): PersonalOrderErrors {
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

  if (referenceImage && !referenceImage.type.startsWith('image/')) {
    errors.referenceImage = 'Choose an image file.'
  }

  return errors
}

export function PersonalOrdersPage() {
  const [values, setValues] = useState(initialFormValues)
  const [referenceImage, setReferenceImage] = useState<File | null>(null)
  const [errors, setErrors] = useState<PersonalOrderErrors>({})
  const [submitted, setSubmitted] = useState(false)

  const updateField = <Field extends keyof PersonalOrderFormValues>(
    field: Field,
    value: string,
  ) => {
    setValues((currentValues) => ({ ...currentValues, [field]: value }))
    setErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formErrors = validateForm(values, referenceImage)
    setErrors(formErrors)

    if (Object.keys(formErrors).length === 0) {
      setSubmitted(true)
    }
  }

  const startAnotherRequest = () => {
    setValues(initialFormValues)
    setReferenceImage(null)
    setErrors({})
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
                  Demo confirmation
                </p>
                <h2 className="mt-3 font-display text-3xl text-brown">
                  Your request is ready
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-mocha">
                  This is a mock submission only. Your details and any selected
                  image have not been saved or sent.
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
                <p className="mt-1 text-xs leading-5 text-mocha/80">
                  Prototype only: submitting this form will not save or send
                  your request.
                </p>

                <form className="mt-6 space-y-5" noValidate onSubmit={handleSubmit}>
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
                    <div>
                      <label
                        htmlFor="personal-order-reference-image"
                        className="text-sm font-medium text-brown"
                      >
                        Product image
                      </label>
                      <input
                        id="personal-order-reference-image"
                        name="referenceImage"
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0] ?? null
                          setReferenceImage(file)
                          setErrors((currentErrors) => ({
                            ...currentErrors,
                            referenceImage: undefined,
                          }))
                        }}
                        aria-invalid={Boolean(errors.referenceImage)}
                        aria-describedby={
                          errors.referenceImage
                            ? 'personal-order-reference-image-error'
                            : undefined
                        }
                        className="mt-2 block w-full text-sm text-mocha file:mr-4 file:rounded-full file:border-0 file:bg-beige file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-brown hover:file:bg-sand/50"
                      />
                      <FieldError
                        id="personal-order-reference-image-error"
                        message={errors.referenceImage}
                      />
                      {referenceImage && (
                        <p className="mt-2 text-xs text-mocha">
                          Selected file: {referenceImage.name}
                        </p>
                      )}
                    </div>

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

                  <button
                    type="submit"
                    className="inline-flex min-h-12 items-center justify-center rounded-full bg-brown px-6 py-3 text-sm font-semibold text-cream transition-colors hover:bg-mocha"
                  >
                    Submit request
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

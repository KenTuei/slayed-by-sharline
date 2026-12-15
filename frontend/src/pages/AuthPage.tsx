import { useCallback, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'
import { useAuth } from '../hooks/useAuth'
import { AuthApiError, type UserRole } from '../services/auth'
import { GoogleIdentityButton } from '../components/auth/GoogleIdentityButton'
import { getGoogleSignInDestination } from './google-signin-return'

interface AuthPageProps {
  mode: 'login' | 'register'
}

interface AuthFormValues {
  fullName: string
  phoneNumber: string
  email: string
  identifier: string
  password: string
  confirmPassword: string
}

function defaultPathForRoles(roles: UserRole[]): string {
  if (roles.includes('ADMIN')) return '/admin'
  if (roles.includes('OPERATIONS')) return '/operations'
  return '/account'
}

function getReturnPath(state: unknown): string | null {
  if (
    typeof state !== 'object' ||
    state === null ||
    !('from' in state) ||
    typeof state.from !== 'object' ||
    state.from === null ||
    !('pathname' in state.from) ||
    typeof state.from.pathname !== 'string'
  ) {
    return null
  }

  return state.from.pathname.startsWith('/') &&
    !state.from.pathname.startsWith('//')
    ? state.from.pathname
    : null
}

const inputClassName =
  'mt-2 block w-full rounded-xl border border-sand/70 bg-cream px-4 py-3 text-sm text-brown outline-none transition-colors placeholder:text-mocha/60 focus:border-mocha'

function AuthFieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null

  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-error">
      {message}
    </p>
  )
}

export function AuthPage({ mode }: AuthPageProps) {
  const isRegistration = mode === 'register'
  const { user, isLoading, initializationError, login, register, googleLogin } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [values, setValues] = useState<AuthFormValues>({
    fullName: '',
    phoneNumber: '',
    email: '',
    identifier: '',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [googleBusy,setGoogleBusy]=useState(false)

  const handleGoogleCredential=useCallback(async(credential:string)=>{setGoogleBusy(true);setFormError('');try{const authenticated=await googleLogin(credential);const destination=getGoogleSignInDestination(Boolean(authenticated.phoneNumber),location.state);navigate(destination.path,{replace:true,state:destination.state})}catch(error:unknown){setFormError(error instanceof Error?error.message:'Google sign-in could not be completed.')}finally{setGoogleBusy(false)}},[googleLogin,location.state,navigate])
  const handleGoogleError=useCallback((message:string)=>setFormError(message),[])

  if (user && !isLoading) {
    return <Navigate to={defaultPathForRoles(user.roles)} replace />
  }

  const updateField = (field: keyof AuthFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: '' }))
    setFormError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')

    if (isRegistration && values.password.length < 12) {
      setFieldErrors({ password: 'Use at least 12 characters for your password.' })
      return
    }

    if (isRegistration && values.password !== values.confirmPassword) {
      setFieldErrors({ confirmPassword: 'The passwords do not match.' })
      return
    }

    setIsSubmitting(true)
    try {
      const authenticatedUser = isRegistration
        ? await register({
            fullName: values.fullName.trim(),
            email: values.email.trim(),
            phoneNumber: values.phoneNumber.trim(),
            password: values.password,
          })
        : await login({
            identifier: values.identifier.trim(),
            password: values.password,
          })

      navigate(
        getReturnPath(location.state) ?? defaultPathForRoles(authenticatedUser.roles),
        { replace: true },
      )
    } catch (error: unknown) {
      if (error instanceof AuthApiError) {
        setFieldErrors(error.fieldErrors)
        setFormError(error.message)
      } else if (error instanceof Error) {
        setFormError(error.message)
      } else {
        setFormError('We could not sign you in. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const destination = isRegistration ? '/login' : '/register'
  const toggleLabel = isRegistration ? 'Sign in' : 'Create an account'

  return (
    <section aria-labelledby="auth-heading">
      <PageContainer className="py-14 sm:py-20">
        <div className="mx-auto max-w-xl rounded-3xl border border-sand/60 bg-white/75 p-6 shadow-soft sm:p-10">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
            {isRegistration ? 'A personal space for your style' : 'Welcome back'}
          </p>
          <h1
            id="auth-heading"
            className="font-display text-4xl leading-tight tracking-tight text-brown sm:text-5xl"
          >
            {isRegistration ? 'Create your account' : 'Sign in'}
          </h1>
          <p className="mt-4 text-sm leading-6 text-brown/80">
            {isRegistration
              ? 'Create a customer account to access your personal account area.'
              : 'Sign in to continue to your Slayed By Sharline account.'}
          </p>

          {initializationError && (
            <p role="status" className="mt-5 rounded-xl bg-beige/60 p-4 text-sm leading-6 text-brown">
              {initializationError}
            </p>
          )}

          {!isRegistration && <div className="mt-6"><GoogleIdentityButton onCredential={handleGoogleCredential} onError={handleGoogleError} disabled={googleBusy||isLoading}/><p className="my-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-mocha">Or sign in with email or phone</p></div>}

          <form
            className="mt-7 space-y-5"
            noValidate
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
          >
            {isRegistration && (
              <div>
                <label htmlFor="auth-phone" className="text-sm font-medium text-brown">Kenyan phone number</label>
                <input id="auth-phone" name="phoneNumber" type="tel" autoComplete="tel" placeholder="07XXXXXXXX" required value={values.phoneNumber} onChange={(event) => updateField('phoneNumber', event.currentTarget.value)} className={inputClassName} />
                <p className="mt-1 text-xs text-mocha">We’ll save this as your account contact number.</p>
              </div>
            )}

            {isRegistration && (
              <div>
                <label htmlFor="auth-full-name" className="text-sm font-medium text-brown">
                  Full name
                </label>
                <input
                  id="auth-full-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  maxLength={150}
                  required
                  value={values.fullName}
                  onChange={(event) => updateField('fullName', event.currentTarget.value)}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={fieldErrors.fullName ? 'auth-full-name-error' : undefined}
                  className={inputClassName}
                />
                <AuthFieldError
                  id="auth-full-name-error"
                  message={fieldErrors.fullName}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-identifier" className="text-sm font-medium text-brown">
                {isRegistration ? 'Email address' : 'Email address or phone number'}
              </label>
              <input
                id="auth-identifier"
                name={isRegistration ? 'email' : 'identifier'}
                type={isRegistration ? 'email' : 'text'}
                autoComplete={isRegistration ? 'email' : 'username'}
                maxLength={isRegistration ? 254 : 254}
                required
                value={isRegistration ? values.email : values.identifier}
                onChange={(event) => updateField(isRegistration ? 'email' : 'identifier', event.currentTarget.value)}
                aria-invalid={Boolean(fieldErrors.email || fieldErrors.identifier)}
                aria-describedby={(fieldErrors.email || fieldErrors.identifier) ? 'auth-email-error' : undefined}
                className={inputClassName}
              />
              <AuthFieldError
                id="auth-email-error"
                message={fieldErrors.email || fieldErrors.identifier}
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="text-sm font-medium text-brown">
                Password
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isRegistration ? 'new-password' : 'current-password'}
                maxLength={128}
                minLength={isRegistration ? 12 : undefined}
                required
                value={values.password}
                onChange={(event) => updateField('password', event.currentTarget.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                className={inputClassName}
              />
              <AuthFieldError
                id="auth-password-error"
                message={fieldErrors.password}
              />
              {isRegistration && !fieldErrors.password && (
                <p className="mt-1.5 text-xs leading-5 text-mocha">
                  Use at least 12 characters.
                </p>
              )}
            </div>

            {isRegistration && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="text-sm font-medium text-brown"
                >
                  Confirm password
                </label>
                <input
                  id="auth-confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  maxLength={128}
                  required
                  value={values.confirmPassword}
                  onChange={(event) =>
                    updateField('confirmPassword', event.currentTarget.value)
                  }
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword
                      ? 'auth-confirm-password-error'
                      : undefined
                  }
                  className={inputClassName}
                />
                {fieldErrors.confirmPassword && (
                  <p
                    id="auth-confirm-password-error"
                    role="alert"
                    className="mt-1.5 text-sm text-error"
                  >
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            {formError && (
              <p role="alert" className="text-sm leading-6 text-error">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isLoading}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brown px-6 py-3 text-sm font-semibold text-cream transition-colors hover:bg-mocha disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting
                ? isRegistration
                  ? 'Creating account…'
                  : 'Signing in…'
                : isRegistration
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>
          {isRegistration && <p className="mt-4 rounded-xl bg-beige/60 p-4 text-sm leading-6 text-brown">You can browse and use your account right away. Verify your email before placing an order.</p>}

          <p className="mt-6 text-center text-sm text-mocha">
            {isRegistration ? 'Already have an account?' : 'New to Slayed By Sharline?'}{' '}
            <Link
              to={destination}
              state={location.state}
              className="font-semibold text-brown underline decoration-sand underline-offset-4 hover:text-mocha"
            >
              {toggleLabel}
            </Link>
          </p>
        </div>
      </PageContainer>
    </section>
  )
}

import { type FormEvent, useEffect, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { createAdminStaff, getAdminStaff } from '../services/admin'
import type { AdminStaff } from '../services/admin'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
  }).format(new Date(value))
}

export function AdminStaffPage() {
  const [staff, setStaff] = useState<AdminStaff[]>([])
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadStaff = async () => {
    setIsLoading(true)
    setError('')
    try {
      setStaff(await getAdminStaff())
    } catch (loadError: unknown) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'We could not load Operations staff.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getAdminStaff()
      .then((currentStaff) => {
        if (active) setStaff(currentStaff)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'We could not load Operations staff.',
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const submitStaff = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    setNotice('')
    try {
      const created = await createAdminStaff({ fullName, email, password })
      setStaff((current) => [created, ...current])
      setFullName('')
      setEmail('')
      setPassword('')
      setNotice(
        'Operations account created. Share the initial password with the staff member securely.',
      )
    } catch (createError: unknown) {
      setError(
        createError instanceof Error
          ? createError.message
          : 'We could not create the Operations account.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="py-10 sm:px-6 sm:py-12">
      <PageContainer>
        <div className="border-b border-sand/50 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
            Team access
          </p>
          <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
            Operations staff
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
            Create accounts with Operations-only access and review the current
            staff roster.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-error/30 bg-white/70 p-4 text-sm text-error"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadStaff()}
              className="font-semibold underline"
            >
              Reload staff
            </button>
          </div>
        )}
        {notice && (
          <p role="status" className="mt-6 border border-sand bg-white/70 p-4 text-sm text-brown">
            {notice}
          </p>
        )}

        <form
          onSubmit={(event) => void submitStaff(event)}
          className="mt-8 border border-sand/50 bg-white/60 p-5 sm:p-7"
        >
          <h2 className="font-display text-2xl text-brown">
            Add Operations staff
          </h2>
          <p className="mt-2 text-sm leading-6 text-mocha">
            The initial password must contain at least 12 characters. It is
            stored as a secure hash and is not shown again after account
            creation.
          </p>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-brown">
              Full name
              <input
                autoComplete="name"
                required
                maxLength={150}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="min-h-11 border border-sand bg-cream px-3 outline-none focus:border-mocha"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-brown">
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-11 border border-sand bg-cream px-3 outline-none focus:border-mocha"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-brown md:col-span-2">
              Initial password
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-11 border border-sand bg-cream px-3 outline-none focus:border-mocha"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-6 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
          >
            {isSaving ? 'Creating account…' : 'Create Operations account'}
          </button>
        </form>

        <section className="mt-10">
          <h2 className="font-display text-2xl text-brown">Current staff</h2>
          {isLoading ? (
            <p role="status" className="py-10 text-center text-sm text-mocha">
              Loading Operations staff…
            </p>
          ) : staff.length === 0 ? (
            <p className="mt-5 border border-sand/50 bg-white/60 p-6 text-sm text-mocha">
              No Operations accounts have been created yet.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto border border-sand/50 bg-white/60">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="border-b border-sand/50 text-xs uppercase tracking-wider text-mocha">
                  <tr>
                    <th scope="col" className="px-5 py-4 font-semibold">
                      Staff member
                    </th>
                    <th scope="col" className="px-5 py-4 font-semibold">
                      Added
                    </th>
                    <th scope="col" className="px-5 py-4 font-semibold">
                      Account status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/40">
                  {staff.map((member) => (
                    <tr key={member.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-brown">
                          {member.fullName}
                        </p>
                        <p className="mt-1 break-all text-mocha">
                          {member.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-mocha">
                        {formatDate(member.createdAt)}
                      </td>
                      <td className="px-5 py-4 font-medium text-brown">
                        {member.enabled ? 'Active' : 'Disabled'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="mt-6 border-l-2 border-mocha/50 pl-4 text-sm leading-6 text-mocha">
          Share the initial password through a secure channel. Staff accounts
          have no admin privileges. Each staff member can change their own
          password from the Operations dashboard; password recovery and account
          disabling are not included yet.
        </p>
      </PageContainer>
    </section>
  )
}

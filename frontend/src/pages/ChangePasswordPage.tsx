import { type FormEvent, useState } from 'react'
import { PageContainer } from '../components/common/PageContainer'
import { changePassword } from '../services/auth'

export function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }

    setIsSaving(true)
    try {
      await changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setNotice(
        'Your password has been changed. Other signed-in sessions have been invalidated.',
      )
    } catch (changeError: unknown) {
      setError(
        changeError instanceof Error
          ? changeError.message
          : 'We could not change your password.',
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
            Account security
          </p>
          <h1 className="mt-3 font-display text-3xl text-brown sm:text-4xl">
            Change password
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-mocha">
            Confirm your current password before choosing a new one. Changing
            it signs out other active sessions.
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-6 border border-error/30 bg-white/70 p-4 text-sm text-error">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-6 border border-sand bg-white/70 p-4 text-sm text-brown">
            {notice}
          </p>
        )}

        <form
          onSubmit={(event) => void submit(event)}
          className="mt-8 max-w-xl border border-sand/50 bg-white/60 p-5 sm:p-7"
        >
          <div className="grid gap-5">
            <label className="grid gap-2 text-sm font-medium text-brown">
              Current password
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="min-h-11 border border-sand bg-cream px-3 outline-none focus:border-mocha"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-brown">
              New password
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="min-h-11 border border-sand bg-cream px-3 outline-none focus:border-mocha"
              />
              <span className="text-xs font-normal text-mocha">
                Use at least 12 characters.
              </span>
            </label>
            <label className="grid gap-2 text-sm font-medium text-brown">
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="min-h-11 border border-sand bg-cream px-3 outline-none focus:border-mocha"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-brown px-6 text-sm font-semibold text-cream hover:bg-mocha disabled:opacity-50"
          >
            {isSaving ? 'Updating password…' : 'Update password'}
          </button>
        </form>
      </PageContainer>
    </section>
  )
}

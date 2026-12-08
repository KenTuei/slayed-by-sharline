import type { ButtonHTMLAttributes, ReactNode } from 'react'

type StatefulButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean
  loadingLabel?: string
  children: ReactNode
}

export function StatefulButton({
  loading = false,
  loadingLabel = 'Please wait…',
  disabled,
  children,
  className = '',
  ...props
}: StatefulButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-3 animate-spin rounded-full border border-current border-r-transparent" />
          {loadingLabel}
        </span>
      ) : children}
    </button>
  )
}

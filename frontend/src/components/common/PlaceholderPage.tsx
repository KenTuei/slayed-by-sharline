import type { ReactNode } from 'react'

interface PlaceholderPageProps {
  title: string
  description: ReactNode
}

export function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <section className="mx-auto flex min-h-[32rem] w-full max-w-3xl items-center px-6 py-16 text-center">
      <div className="w-full">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-mocha">
          Coming in the implementation phase
        </p>
        <h1 className="font-display text-4xl leading-tight text-brown md:text-6xl">
          {title}
        </h1>
        <div className="mx-auto mt-5 max-w-xl text-base leading-7 text-mocha">
          {description}
        </div>
      </div>
    </section>
  )
}

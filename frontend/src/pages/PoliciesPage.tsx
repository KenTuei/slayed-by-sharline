import { useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { PageContainer } from '../components/common/PageContainer'

const policies: Array<{ id: string; title: string; content: ReactNode }> = [
  {
    id: 'delivery',
    title: 'Delivery Policy',
    content: (
      <div className="space-y-3">
        <p>Slayed By Sharline is an online boutique. Our initial delivery coverage is Nairobi only.</p>
        <p>Delivery availability, any applicable fee and the final order total are confirmed before an order is confirmed.</p>
      </div>
    ),
  },
  {
    id: 'payment',
    title: 'Payment Policy',
    content: (
      <p>Submitting an order does not take payment. The order remains pending confirmation while delivery availability, any applicable fee and the final total are reviewed.</p>
    ),
  },
  {
    id: 'returns',
    title: 'Returns, Exchanges and Refunds',
    content: <p>Returns, exchanges and refunds are not offered.</p>,
  },
  {
    id: 'orders',
    title: 'Orders and Cancellations',
    content: (
      <div className="space-y-3">
        <p>Orders are submitted for confirmation. Delivery availability, any applicable fee and the final total are reviewed before confirmation.</p>
        <p>You can cancel an order online while it is awaiting confirmation.</p>
      </div>
    ),
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    content: (
      <p>Information you provide when registering or placing an order is used to create and manage your account and order. Your account allows you to review your account details and order history.</p>
    ),
  },
  {
    id: 'terms',
    title: 'Terms and Conditions',
    content: (
      <p>Product details, prices and availability are shown in the catalogue. An order is pending until confirmed; delivery availability, any applicable fee and the final total are reviewed before confirmation.</p>
    ),
  },
]

export function PoliciesPage() {
  const location = useLocation()
  const [manualOpenPolicy, setManualOpenPolicy] = useState<string | null | undefined>(undefined)
  const hashPolicy = policies.some((policy) => policy.id === location.hash.slice(1))
    ? location.hash.slice(1)
    : null
  const openPolicy = manualOpenPolicy === undefined ? hashPolicy : manualOpenPolicy
  const reduceMotion = useReducedMotion()

  return (
    <>
      <section className="bg-cream" aria-labelledby="policies-heading">
        <PageContainer className="grid gap-8 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(15rem,0.7fr)] lg:items-end lg:gap-16 lg:py-24">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-mocha">
              Slayed By Sharline · Nairobi
            </p>
            <h1 id="policies-heading" className="font-display text-5xl leading-[1.04] tracking-tight text-brown sm:text-6xl lg:text-7xl">
              The details of
              <span className="block italic text-mocha">shopping with us.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-brown/80 sm:text-lg sm:leading-8">
              A clear guide to delivery, orders and the information currently confirmed for our boutique.
            </p>
          </div>
          <aside className="border-t border-sand/70 pt-5 lg:border-l lg:border-t-0 lg:pb-1 lg:pl-7 lg:pt-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">Fashion that fits your lifestyle</p>
            <p className="mt-3 font-display text-2xl leading-snug text-brown sm:text-3xl">An online boutique rooted in Nairobi.</p>
          </aside>
        </PageContainer>
      </section>

      <section className="bg-beige/35 py-12 sm:py-16 lg:py-20" aria-label="Store policies">
        <PageContainer className="grid gap-9 lg:grid-cols-[minmax(13rem,0.65fr)_minmax(0,1.35fr)] lg:gap-16">
          <div className="max-w-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-mocha">A considered experience</p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-brown sm:text-4xl">Our store policies</h2>
            <p className="mt-4 text-sm leading-6 text-mocha">Choose a topic to read the information relevant to your order.</p>
          </div>

          <div className="border-t border-sand/70">
            {policies.map((policy, index) => {
              const expanded = openPolicy === policy.id
              const panelId = `policy-panel-${policy.id}`
              const triggerId = `policy-trigger-${policy.id}`

              return (
                <article id={policy.id} key={policy.id} className="border-b border-sand/70">
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={panelId}
                      onClick={() => setManualOpenPolicy(expanded ? null : policy.id)}
                      className="group flex min-h-[4.5rem] w-full items-center gap-4 py-4 text-left focus-visible:outline-mocha sm:min-h-20 sm:py-5"
                    >
                      <span className="w-8 shrink-0 text-xs font-semibold tracking-[0.16em] text-mocha">0{index + 1}</span>
                      <span className="flex-1 font-display text-xl leading-snug text-brown transition-colors group-hover:text-mocha sm:text-2xl">{policy.title}</span>
                      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full border border-sand/70 text-lg text-brown transition-transform duration-300 motion-reduce:transition-none ${expanded ? 'rotate-45' : ''}`}>+</span>
                    </button>
                  </h3>
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!expanded}
                    inert={!expanded}
                    initial={false}
                    animate={expanded ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.2, 0.7, 0.2, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pb-6 pl-12 pr-3 text-sm leading-7 text-mocha sm:pb-7 sm:pl-12 sm:pr-10 sm:text-base">
                      {policy.content}
                    </div>
                  </motion.div>
                </article>
              )
            })}
          </div>
        </PageContainer>
      </section>
    </>
  )
}

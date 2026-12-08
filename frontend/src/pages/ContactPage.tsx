import { Link } from 'react-router-dom'
import { PageContainer } from '../components/common/PageContainer'

const helpTopics = [
  {
    number: '01',
    title: 'Product enquiries',
    description:
      'Browse the catalogue for published details about shoes and handbags currently listed by SBS.',
    linkLabel: 'Explore the catalogue',
    to: '/shop',
  },
  {
    number: '02',
    title: 'An existing order',
    description:
      'Sign in to review your orders, confirmation status and any details awaiting review.',
    linkLabel: 'View my orders',
    to: '/account/orders',
  },
  {
    number: '03',
    title: 'Personal Orders',
    description:
      'Looking for something beyond the regular catalogue? Send a separate sourcing enquiry.',
    linkLabel: 'Make an enquiry',
    to: '/personal-orders',
  },
]

const faqs = [
  {
    question: 'How can I check product availability?',
    answer:
      'The catalogue is the source for details about shoes and handbags currently listed by SBS. For an item outside the regular catalogue, use the separate Personal Orders enquiry service.',
  },
  {
    question: 'How do I check on or cancel an existing order?',
    answer:
      'Sign in and open My Account → Orders to review your order. New orders await confirmation while delivery availability, the delivery fee and final total are reviewed. You can cancel online while an order is still awaiting confirmation.',
    linkLabel: 'Go to My Account',
    to: '/account/orders',
  },
  {
    question: 'Is a Personal Order a confirmed purchase?',
    answer:
      'No. A Personal Orders request is an enquiry for an item outside the regular shoes-and-handbags catalogue. Pricing, availability, sourcing and delivery are discussed and confirmed before proceeding.',
    linkLabel: 'Learn about Personal Orders',
    to: '/personal-orders',
  },
  {
    question: 'Where does SBS currently deliver?',
    answer:
      'The initial delivery scope is Nairobi. Address availability, delivery fees and the final total are confirmed before an order is confirmed.',
    linkLabel: 'Read delivery information',
    to: '/delivery',
  },
]

export function ContactPage() {
  return (
    <>
      <section aria-labelledby="contact-heading" className="bg-cream">
        <PageContainer className="grid gap-9 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(15rem,0.65fr)] lg:items-end lg:gap-16 lg:py-24">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-mocha">
              Customer care · Slayed By Sharline
            </p>
            <h1
              id="contact-heading"
              className="font-display text-5xl leading-[1.04] tracking-tight text-brown sm:text-6xl lg:text-7xl"
            >
              Here for your
              <span className="block italic text-mocha">next step.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-brown/80 sm:text-lg sm:leading-8">
              Find the right place for product details, an order update or a
              personal sourcing request. Choose the path below that best fits
              what you need.
            </p>
          </div>

          <aside className="border-t border-sand/70 pt-5 sm:pt-6 lg:border-l lg:border-t-0 lg:pb-1 lg:pl-7 lg:pt-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
              Rooted in Nairobi
            </p>
            <p className="mt-3 font-display text-2xl leading-snug text-brown sm:text-3xl">
              Fashion that fits your lifestyle.
            </p>
            <p className="mt-3 text-sm leading-6 text-mocha">
              A Nairobi online boutique for shoes and handbags.
            </p>
          </aside>
        </PageContainer>
      </section>

      <section aria-labelledby="help-options-heading" className="bg-beige/45 py-14 sm:py-18 lg:py-20">
        <PageContainer>
          <div className="mb-9 flex flex-col gap-3 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
                Start here
              </p>
              <h2 id="help-options-heading" className="font-display text-3xl text-brown sm:text-4xl">
                How can we help?
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-mocha">
              Each request has its own place, so you can get straight to the
              information or service you need.
            </p>
          </div>

          <div className="grid gap-x-8 md:grid-cols-3">
            {helpTopics.map((topic) => (
              <article
                key={topic.number}
                className="flex flex-col border-t border-sand/80 py-6 sm:py-7"
              >
                <p className="text-xs font-semibold tracking-[0.18em] text-mocha">
                  {topic.number}
                </p>
                <h3 className="mt-4 font-display text-2xl text-brown sm:text-[1.7rem]">
                  {topic.title}
                </h3>
                <p className="mt-3 min-h-12 flex-1 text-sm leading-6 text-mocha">
                  {topic.description}
                </p>
                <Link
                  to={topic.to}
                  className="mt-5 inline-flex min-h-11 w-fit items-center gap-2 border-b border-sand pb-1 text-sm font-semibold text-brown transition-colors hover:border-mocha hover:text-mocha focus-visible:outline-mocha motion-reduce:transition-none"
                >
                  {topic.linkLabel}
                  <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </PageContainer>
      </section>

      <section aria-labelledby="assistance-heading" className="bg-cream py-14 sm:py-18 lg:py-20">
        <PageContainer className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
              A considered experience
            </p>
            <h2 id="assistance-heading" className="font-display text-3xl leading-tight text-brown sm:text-4xl">
              Thoughtful help, at every stage.
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-x-10">
            <div className="border-l border-sand pl-5">
              <h3 className="font-display text-xl text-brown">Before you order</h3>
              <p className="mt-2 text-sm leading-6 text-mocha">
                Review product information in the catalogue. If you are looking
                for a different item, send it through Personal Orders as a
                separate enquiry.
              </p>
            </div>
            <div className="border-l border-sand pl-5">
              <h3 className="font-display text-xl text-brown">After you order</h3>
              <p className="mt-2 text-sm leading-6 text-mocha">
                Your account is the place to review order status. Delivery
                availability and charges are checked before the order is
                confirmed.
              </p>
            </div>
          </div>
        </PageContainer>
      </section>

      <section aria-labelledby="nairobi-note-heading" className="bg-[#E9DDCC]/60">
        <PageContainer className="grid gap-4 border-y border-sand/60 py-8 sm:py-9 md:grid-cols-[0.8fr_1.2fr] md:items-center md:gap-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">
              Nairobi first
            </p>
            <h2 id="nairobi-note-heading" className="mt-2 font-display text-2xl text-brown sm:text-3xl">
              A Nairobi-based online boutique.
            </h2>
          </div>
          <p className="max-w-2xl text-sm leading-6 text-mocha sm:text-base sm:leading-7">
            The initial delivery scope is Nairobi. Address availability,
            delivery fees and the final total are confirmed before an order is
            confirmed.
          </p>
        </PageContainer>
      </section>

      <section aria-labelledby="contact-faq-heading" className="bg-cream py-14 sm:py-18 lg:py-20">
        <PageContainer className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-mocha">
              Good to know
            </p>
            <h2 id="contact-faq-heading" className="font-display text-3xl text-brown sm:text-4xl">
              A few helpful answers.
            </h2>
          </div>

          <div className="divide-y divide-sand/60 border-y border-sand/60">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-5 sm:py-6">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 font-display text-lg text-brown marker:content-none focus-visible:outline-mocha sm:text-xl">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full border border-sand/70 text-lg text-mocha transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-4 max-w-2xl pr-10 text-sm leading-7 text-mocha">
                  {faq.answer}
                </p>
                {faq.linkLabel && faq.to && (
                  <Link
                    to={faq.to}
                    className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brown underline decoration-sand underline-offset-4 transition-colors hover:text-mocha focus-visible:outline-mocha motion-reduce:transition-none"
                  >
                    {faq.linkLabel}
                    <span className="sr-only">: {faq.question}</span>
                  </Link>
                )}
              </details>
            ))}
          </div>
        </PageContainer>
      </section>
    </>
  )
}

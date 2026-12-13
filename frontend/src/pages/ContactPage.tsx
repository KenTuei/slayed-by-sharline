import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { PageContainer } from '../components/common/PageContainer'

const whatsappHref = `https://wa.me/254795462818?text=${encodeURIComponent(
  'Hello Slayed By Sharline, I would like some assistance.',
)}`
const instagramHref = 'https://www.instagram.com/_.slayedbysharline_/'

const contactOptions = [
  {
    id: 'whatsapp',
    eyebrow: 'Direct customer care',
    title: 'WhatsApp',
    detail: '0795 462 818',
    description: 'For help with shoes and handbags, an existing order or Nairobi delivery information.',
    linkLabel: 'Chat with us on WhatsApp',
    href: whatsappHref,
    mark: 'WA',
    primary: true,
  },
  {
    id: 'instagram',
    eyebrow: 'Follow the boutique',
    title: 'Instagram',
    detail: '@_.slayedbysharline_',
    description: 'Visit the SBS profile for the latest from the boutique and to connect with us there.',
    linkLabel: 'Visit our Instagram',
    href: instagramHref,
    mark: 'IG',
    primary: false,
  },
]

const helpTopics = [
  {
    number: '01',
    title: 'Product enquiries',
    description: 'Browse published details and availability for shoes and handbags in the regular catalogue.',
    linkLabel: 'Explore the catalogue',
    to: '/shop',
  },
  {
    number: '02',
    title: 'Existing orders',
    description: 'Sign in to review your order reference, current status and order details.',
    linkLabel: 'View my orders',
    to: '/account/orders',
  },
  {
    number: '03',
    title: 'Personal Orders',
    description: 'Ask about sourcing an item outside the regular shoes-and-handbags catalogue.',
    linkLabel: 'Make an enquiry',
    to: '/personal-orders',
  },
  {
    number: '04',
    title: 'Delivery information',
    description: 'Read the confirmed Nairobi-first delivery information and store policies.',
    linkLabel: 'Read our policies',
    to: '/policies',
  },
]

const faqs = [
  {
    question: 'How can I check product availability?',
    answer: 'The catalogue shows shoes and handbags currently listed by SBS. For an item outside the regular catalogue, you can send a separate Personal Orders enquiry.',
    linkLabel: 'Explore the catalogue',
    to: '/shop',
  },
  {
    question: 'How do I check my order status?',
    answer: 'Sign in and open My Account → Orders to review your order reference, status and details.',
    linkLabel: 'Go to my orders',
    to: '/account/orders',
  },
  {
    question: 'What does awaiting confirmation mean, and can I cancel?',
    answer: 'New orders await confirmation while delivery availability, any applicable delivery fee and the final total are reviewed. You can cancel online while your order is still awaiting confirmation.',
    linkLabel: 'Review my orders',
    to: '/account/orders',
  },
  {
    question: 'Is a Personal Orders request a confirmed purchase?',
    answer: 'No. Personal Orders is a separate sourcing enquiry. It is not a confirmed purchase; details are discussed and confirmed before proceeding.',
    linkLabel: 'Learn about Personal Orders',
    to: '/personal-orders',
  },
  {
    question: 'Where does SBS currently deliver?',
    answer: 'The initial delivery scope is Nairobi. Address availability, delivery fees and the final total are confirmed before an order is confirmed.',
    linkLabel: 'Read delivery and store policies',
    to: '/policies',
  },
]

export function ContactPage() {
  const reduceMotion = useReducedMotion()

  return (
    <>
      <section aria-labelledby="contact-heading" className="bg-cream">
        <PageContainer className="grid gap-9 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(15rem,0.65fr)] lg:items-end lg:gap-16 lg:py-24">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-mocha">
              Customer care · Slayed By Sharline
            </p>
            <h1 id="contact-heading" className="font-display text-5xl leading-[1.04] tracking-tight text-brown sm:text-6xl lg:text-7xl">
              We&apos;re here
              <span className="block italic text-mocha">to help.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-brown/80 sm:text-lg sm:leading-8">
              Whether you&apos;re choosing a pair, checking an order or asking about a Personal Order, we&apos;ll help you find the right next step.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brown px-6 text-sm font-semibold text-cream transition-colors hover:bg-mocha focus-visible:outline-champagne motion-reduce:transition-none"
              >
                Chat with us on WhatsApp <span aria-hidden="true">↗</span>
              </a>
              <a
                href={instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-sand/80 px-6 text-sm font-semibold text-brown transition-colors hover:border-mocha hover:bg-beige/50 focus-visible:outline-mocha motion-reduce:transition-none"
              >
                Visit our Instagram <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          <aside className="border-t border-sand/70 pt-5 sm:pt-6 lg:border-l lg:border-t-0 lg:pb-1 lg:pl-7 lg:pt-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">Rooted in Nairobi</p>
            <p className="mt-3 font-display text-2xl leading-snug text-brown sm:text-3xl">Fashion that fits your lifestyle.</p>
            <p className="mt-3 text-sm leading-6 text-mocha">A Nairobi online boutique for shoes and handbags.</p>
          </aside>
        </PageContainer>
      </section>

      <section aria-labelledby="contact-options-heading" className="bg-beige/35 py-12 sm:py-16 lg:py-20">
        <PageContainer>
          <div className="mb-8 max-w-2xl sm:mb-10">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-mocha">Get in touch</p>
            <h2 id="contact-options-heading" className="font-display text-3xl text-brown sm:text-4xl">Contact options</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2 md:gap-7">
            {contactOptions.map((option, index) => (
              <motion.article
                key={option.id}
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: reduceMotion ? 0 : 0.38, delay: reduceMotion ? 0 : index * 0.08, ease: [0.2, 0.7, 0.2, 1] }}
                className="flex h-full flex-col border-t border-sand/80 bg-cream/70 p-5 sm:p-7"
              >
                <div className="flex items-start gap-4">
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full border border-champagne/70 font-display text-sm text-mocha">{option.mark}</span>
                  <div className="min-w-0">
                    <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-mocha">{option.eyebrow}</p>
                    <h3 className="mt-1 font-display text-2xl text-brown">{option.title}</h3>
                    <p className="mt-1 break-all text-sm font-medium text-mocha">{option.detail}</p>
                  </div>
                </div>
                <p className="mt-5 flex-1 text-sm leading-6 text-mocha">{option.description}</p>
                <a
                  href={option.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={option.primary
                    ? 'mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-brown px-5 text-sm font-semibold text-cream transition-colors hover:bg-mocha focus-visible:outline-champagne motion-reduce:transition-none'
                    : 'mt-6 inline-flex min-h-11 w-fit items-center gap-2 border-b border-sand pb-1 text-sm font-semibold text-brown transition-colors hover:border-mocha hover:text-mocha focus-visible:outline-mocha motion-reduce:transition-none'}
                >
                  {option.linkLabel} <span aria-hidden="true">↗</span>
                </a>
              </motion.article>
            ))}
          </div>
        </PageContainer>
      </section>

      <section aria-labelledby="help-options-heading" className="bg-cream py-14 sm:py-18 lg:py-20">
        <PageContainer>
          <div className="mb-9 flex flex-col gap-3 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-mocha">Start here</p>
              <h2 id="help-options-heading" className="font-display text-3xl text-brown sm:text-4xl">How can we help?</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-mocha">Choose the path that best matches what you need.</p>
          </div>

          <div className="grid gap-x-7 sm:grid-cols-2 lg:grid-cols-4">
            {helpTopics.map((topic) => (
              <article key={topic.number} className="flex flex-col border-t border-sand/80 py-6 sm:py-7">
                <p className="text-xs font-semibold tracking-[0.18em] text-mocha">{topic.number}</p>
                <h3 className="mt-4 font-display text-2xl text-brown">{topic.title}</h3>
                <p className="mt-3 min-h-12 flex-1 text-sm leading-6 text-mocha">{topic.description}</p>
                <Link to={topic.to} className="mt-5 inline-flex min-h-11 w-fit items-center gap-2 border-b border-sand pb-1 text-sm font-semibold text-brown transition-colors hover:border-mocha hover:text-mocha focus-visible:outline-mocha motion-reduce:transition-none">
                  {topic.linkLabel} <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </PageContainer>
      </section>

      <section aria-labelledby="contact-faq-heading" className="bg-[#E9DDCC]/60 py-14 sm:py-18 lg:py-20">
        <PageContainer className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-mocha">Good to know</p>
            <h2 id="contact-faq-heading" className="font-display text-3xl text-brown sm:text-4xl">Frequently asked questions</h2>
          </div>

          <div className="divide-y divide-sand/60 border-y border-sand/60">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-5 sm:py-6">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 font-display text-lg text-brown marker:content-none focus-visible:outline-mocha sm:text-xl">
                  <span>{faq.question}</span>
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-sand/70 text-lg text-mocha transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
                </summary>
                <p className="mt-4 max-w-2xl pr-10 text-sm leading-7 text-mocha">{faq.answer}</p>
                <Link to={faq.to} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brown underline decoration-sand underline-offset-4 transition-colors hover:text-mocha focus-visible:outline-mocha motion-reduce:transition-none">
                  {faq.linkLabel}<span className="sr-only">: {faq.question}</span>
                </Link>
              </details>
            ))}
          </div>
        </PageContainer>
      </section>
    </>
  )
}

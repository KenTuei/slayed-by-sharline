import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { PageContainer } from '../components/common/PageContainer'
import { ProductSummaryPrice } from '../components/storefront/ProductSummaryPrice'
import { GlareCard } from '../components/ui/GlareCard'
import { HeroParallax } from '../components/ui/HeroParallax'
import { StickyScrollReveal } from '../components/ui/StickyScrollReveal'
import { getProducts } from '../services/catalogue'
import { WishlistButton } from '../components/customer/WishlistButton'
import type { ProductSummaryResponse } from '../services/catalogue'
import { usePromotionRevalidation } from '../hooks/usePromotionRevalidation'

const GlobalReachSection = lazy(() =>
  import('../components/homepage/GlobalReachSection').then((module) => ({
    default: module.GlobalReachSection,
  })),
)

const heroSlides = [
  {
    image:
      'https://images.unsplash.com/photo-1596552639068-99bd471b579c?auto=format&fit=crop&w=1800&q=90',
    imageAlt: 'Brown handbag styled with a vase and flowers',
  },
  {
    image:
      'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=580&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    imageAlt: 'Pair of gold loafers arranged as a product still life',
  },
  {
    image:
      'https://images.unsplash.com/photo-1711548244653-72219aa9ac27?auto=format&fit=crop&w=1800&q=90',
    imageAlt: 'Brown leather handbag displayed as a product still life',
  },
  {
    image:
      'https://images.unsplash.com/photo-1539185441755-769473a23570?q=80&w=871&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    imageAlt: 'White and orange athletic shoes displayed on a box',
  },
  {
    image:
      'https://images.unsplash.com/photo-1777987601447-266e128de448?auto=format&fit=crop&w=1800&q=85',
    imageAlt: 'Brown leather loafers styled as a modern product still life',
  },
  {
    image:
      'https://images.unsplash.com/photo-1551677399-f38a96cd1bc7?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    imageAlt: 'Minimal black leather handbag against a light background',
  },
]

const categories: Array<{
  title: string
  description: string
  to: string
  image: string
  imageAlt: string
  secondaryImage?: string
  secondaryImageAlt?: string
  position: string
}> = [
  {
    title: "Women's Shoes",
    description: 'Polished favourites for every kind of day.',
    to: '/shop/womens-shoes',
    image:
      'https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=885&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    imageAlt: 'Pair of elegant heeled shoes',
    position: 'center 58%',
  },
  {
    title: "Men's Shoes",
    description: 'Considered styles, from easy days to occasions.',
    to: '/shop/mens-shoes',
    image:
      'https://images.unsplash.com/photo-1518894781321-630e638d0742?q=80&w=580&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    imageAlt: 'Pair of dark leather dress shoes displayed on a counter',
    position: 'center',
  },
  {
    title: 'Sporty Footwear',
    description: 'Comfort for active days.',
    to: '/shop/sporty-footwear',
    image:
      'https://images.unsplash.com/photo-1656085180791-0e634c8bd1e6?q=80&w=346&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    imageAlt: 'White and orange athletic shoes',
    position: 'center',
  },
  {
    title: 'Handbags',
    description: 'The finishing touch, wherever you are going.',
    to: '/shop/handbags',
    image:
      'https://images.unsplash.com/photo-1618274181513-c5b7e595a2e7?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Brown leather handbag displayed on a table',
    position: 'center',
  },
  {
    title: 'Combos',
    description: 'Curated shoe-and-handbag pairings.',
    to: '/combos',
    image:
      'https://images.unsplash.com/photo-1712629390041-9cd2a94b2fb3?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    imageAlt: 'Gold loafers arranged as a footwear still life',
    secondaryImage:
      'https://images.unsplash.com/photo-1711548244653-72219aa9ac27?auto=format&fit=crop&w=900&q=85',
    secondaryImageAlt: 'Brown handbag arranged as a product still life',
    position: 'center',
  },
  {
    title: 'New Arrivals',
    description: 'Explore the latest pieces in the collection.',
    to: '/new-arrivals',
    image:
      'https://images.unsplash.com/photo-1585944672394-4c58a015c1fb?auto=format&fit=crop&fm=jpg&ixid=NHwxMjA3fDA%3D&ixlib=rb-4.1.0&q=60&w=3000',
    imageAlt: 'Person wearing black and white Nike sneakers',
    position: 'center',
  },
]

const LATEST_PRODUCT_LIMIT = 4

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount)
}

function LatestProductsSection() {
  const [products, setProducts] = useState<ProductSummaryResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const reduceMotion = useReducedMotion()
  usePromotionRevalidation(
    products.map((product) => product.promotionRevalidateAfterMs),
    () => setRetryCount((count) => count + 1),
    !isLoading && products.length > 0,
  )

  useEffect(() => {
    const controller = new AbortController()
    getProducts(undefined, { sort: 'newest' }, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return
        setProducts(page.content.slice(0, LATEST_PRODUCT_LIMIT))
        setLoadError('')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setProducts([])
        setLoadError(
          error instanceof Error ? error.message : 'Latest products could not be loaded.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [retryCount])

  return (
    <section className="bg-beige/25 py-14 sm:py-20" aria-labelledby="featured-products-heading">
      <PageContainer>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-9">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
              The pieces to know
            </p>
            <h2
              id="featured-products-heading"
              className="font-display text-3xl tracking-tight text-brown sm:text-4xl"
            >
              Latest from the collection
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-mocha">
              A recent look at shoes and handbags across the collection.
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-brown underline decoration-sand underline-offset-4 transition-colors hover:text-mocha"
          >
            Shop all products
          </Link>
        </div>

        <div
          role="region"
          aria-label="Latest products"
          tabIndex={0}
          className="grid grid-flow-col auto-cols-[min(76vw,19rem)] snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[min(42vw,22rem)] md:grid-flow-row md:grid-cols-2 md:auto-cols-auto md:overflow-visible md:pb-0 lg:grid-cols-4 lg:gap-6"
        >
          {isLoading
            ? Array.from({ length: LATEST_PRODUCT_LIMIT }, (_, index) => (
                <div key={index} aria-hidden="true" className="min-w-0 snap-start animate-pulse">
                  <div className="aspect-[4/5] rounded-tl-[2rem] rounded-br-[2rem] bg-beige" />
                  <div className="mt-4 h-3 w-1/3 rounded bg-beige" />
                  <div className="mt-3 h-5 w-4/5 rounded bg-beige" />
                  <div className="mt-3 h-4 w-1/2 rounded bg-beige" />
                </div>
              ))
            : products.map((product, index) => (
                <motion.article
                  key={product.id}
                  initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.4,
                    delay: reduceMotion ? 0 : index * 0.07,
                    ease: [0.2, 0.7, 0.2, 1],
                  }}
                  className="group min-w-0 snap-start"
                >
                  <div className="relative aspect-[4/5] overflow-hidden rounded-tl-[2rem] rounded-br-[2rem] bg-beige">
                    <Link
                      to={`/products/${product.slug}`}
                      aria-label={`View ${product.name}`}
                      className="block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
                    >
                      {product.primaryImage && !product.primaryImage.altText.startsWith('Representative stock photo:') ? (
                        <img
                          src={product.primaryImage.location}
                          alt={product.primaryImage.altText}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] group-focus-within:scale-[1.02] motion-reduce:transition-none"
                        />
                      ) : (
                        <div className="grid h-full place-items-center px-4 text-center text-sm text-mocha">
                          Product photography coming soon
                        </div>
                      )}
                    </Link>
                    <div className="absolute right-3 top-3 z-10">
                      <WishlistButton
                        productId={product.id}
                        productName={product.name}
                      />
                    </div>
                  </div>

                  <div className="flex min-h-[8.5rem] flex-col pt-4">
                    <p className="text-[0.62rem] font-semibold uppercase tracking-[0.17em] text-mocha">
                      {product.category.name}
                    </p>
                    <Link
                      to={`/products/${product.slug}`}
                      className="mt-1 block min-h-[3.25rem] font-display text-lg leading-snug text-brown transition-colors hover:text-mocha focus-visible:underline sm:text-xl"
                    >
                      {product.name}
                    </Link>
                    <div className="mt-auto pt-2">
                      <ProductSummaryPrice product={product} formatPrice={formatKes} />
                    </div>
                  </div>
                </motion.article>
              ))}
        </div>
        {loadError && (
          <div role="status" className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-sand/40 pt-4 text-sm text-mocha">
            <span>{loadError}</span>
            <button type="button" onClick={() => { setIsLoading(true); setRetryCount((count) => count + 1) }} className="font-semibold text-brown underline decoration-sand underline-offset-4">Retry latest products</button>
          </div>
        )}
        {!isLoading && products.length === 0 && !loadError && (
          <div className="mt-8 border-t border-sand/40 pt-6 text-sm text-mocha">
            <p>There are no products to show here right now.</p>
            <Link to="/shop" className="mt-3 inline-flex font-semibold text-brown underline decoration-sand underline-offset-4">Browse all products</Link>
          </div>
        )}
      </PageContainer>
    </section>
  )
}

function DeferredGlobalReachSection() {
  const sectionPlaceholder = useRef<HTMLDivElement>(null)
  const [shouldLoad, setShouldLoad] = useState(
    () => !('IntersectionObserver' in window),
  )

  useEffect(() => {
    const placeholder = sectionPlaceholder.current
    if (!placeholder) {
      return
    }

    if (!('IntersectionObserver' in window)) {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          setShouldLoad(true)
        }
      },
      { rootMargin: '240px 0px' },
    )
    observer.observe(placeholder)

    return () => observer.disconnect()
  }, [])

  return (
    <div ref={sectionPlaceholder}>
      {shouldLoad ? (
        <Suspense
          fallback={
            <div
              role="img"
              aria-label="Loading the Nairobi globe"
              className="grid min-h-[40rem] place-items-center overflow-hidden bg-beige/55 md:min-h-[50rem]"
            >
              <span
                aria-hidden="true"
                className="block aspect-square w-[min(72vw,28rem)] rounded-full border border-mocha/20 bg-[radial-gradient(circle_at_36%_30%,#f7f2e9_0%,#c6ad91_58%,#806750_100%)] shadow-[inset_-1.5rem_-1rem_2rem_rgba(73,55,43,0.18),0_1rem_3rem_rgba(73,55,43,0.14)]"
              />
            </div>
          }
        >
          <GlobalReachSection />
        </Suspense>
      ) : (
        <div
          aria-hidden="true"
          className="min-h-[40rem] bg-beige/55 md:min-h-[50rem]"
        />
      )}
    </div>
  )
}

export function HomePage() {
  const [activeHeroSlide, setActiveHeroSlide] = useState(0)
  const [isHeroFocused, setIsHeroFocused] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const motionPreference = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )
    const updateMotionPreference = () =>
      setPrefersReducedMotion(motionPreference.matches)

    motionPreference.addEventListener('change', updateMotionPreference)
    return () =>
      motionPreference.removeEventListener('change', updateMotionPreference)
  }, [])

  useEffect(() => {
    if (prefersReducedMotion || isHeroFocused) {
      return
    }

    const intervalId = window.setInterval(() => {
      setActiveHeroSlide(
        (currentSlide) => (currentSlide + 1) % heroSlides.length,
      )
    }, 3500)

    return () => window.clearInterval(intervalId)
  }, [activeHeroSlide, isHeroFocused, prefersReducedMotion])

  return (
    <>
      <HeroParallax
        background={heroSlides.map((slide, index) => (
          <img
            key={slide.image}
            src={slide.image}
            alt={index === activeHeroSlide ? slide.imageAlt : ''}
            aria-hidden={index !== activeHeroSlide}
            fetchPriority={index === 0 ? 'high' : undefined}
            loading={index === 0 ? 'eager' : 'lazy'}
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover object-[58%_center] transition-opacity duration-1000 ${index === activeHeroSlide ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        aria-label="Featured campaign"
        aria-roledescription="carousel"
        className="relative isolate min-h-[40rem] overflow-hidden bg-[#d7c2a8] md:min-h-[min(48rem,calc(100svh-2.25rem))]"
        onFocusCapture={() => setIsHeroFocused(true)}
        onBlurCapture={(event) => {
          if (
            !(event.relatedTarget instanceof Node) ||
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            setIsHeroFocused(false)
          }
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#f7f2e9]/95 via-[#f7f2e9]/75 to-[#f7f2e9]/5 md:from-[#f7f2e9]/95 md:via-[#f7f2e9]/65 md:to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-brown/20 via-transparent to-transparent md:hidden" />

        <PageContainer className="relative flex min-h-[40rem] items-end pb-14 pt-32 md:min-h-[min(48rem,calc(100svh-2.25rem))] md:items-center md:pb-16 md:pt-28">
          <motion.div className="home-hero-copy max-w-2xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-mocha">
              Slayed By Sharline · Nairobi
            </p>
            <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.045em] text-brown sm:text-6xl md:text-7xl lg:text-[5.5rem]">
              Fashion that fits
              <br />
              your lifestyle.
            </h1>
            <p className="mt-4 font-display text-4xl italic leading-none text-mocha sm:text-5xl md:text-6xl">
              Nairobi, in style.
            </p>
            <p className="mt-6 max-w-md text-base leading-7 text-brown/85 sm:text-lg">
              Discover shoes and handbags chosen to bring your everyday looks
              together.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="inline-flex min-h-12 items-center gap-3 rounded-full bg-brown px-6 py-3 text-sm font-semibold text-cream transition-colors hover:bg-mocha"
              >
                Shop now <span aria-hidden="true">→</span>
              </Link>
              <a
                href="#shop-collections"
                className="inline-flex min-h-12 items-center rounded-full border border-brown/50 px-6 py-3 text-sm font-semibold text-brown transition-colors hover:bg-cream/70"
              >
                Explore collections
              </a>
            </div>
          </motion.div>

        </PageContainer>
        <Link
          to="/shop/womens-shoes"
          className="home-floating-product absolute bottom-10 right-[var(--spacing-page-x)] hidden w-44 overflow-hidden rounded-tl-[2.5rem] rounded-br-[2.5rem] border-4 border-cream shadow-[0_1rem_3rem_rgba(34,24,16,0.22)] transition-transform hover:-translate-y-1 lg:block lg:w-52"
          aria-label="Explore shoes"
        >
          <img
            src="https://images.unsplash.com/photo-1519415943484-9fa1873496d4?auto=format&fit=crop&fm=jpg&q=85&w=2000"
            alt="Pair of shoes styled as a product still life"
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full object-cover"
          />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brown/80 to-transparent px-4 pb-4 pt-12 font-display text-lg text-white">
            Shoes, considered.
          </span>
        </Link>
      </HeroParallax>

      <section id="shop-collections" className="py-14 sm:py-20" aria-labelledby="category-heading">
        <PageContainer>
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-9">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
                Find your favourites
              </p>
              <h2
                id="category-heading"
                className="font-display text-3xl tracking-tight text-brown sm:text-4xl"
              >
                Shop by category
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-sm font-semibold text-brown underline decoration-sand underline-offset-4 transition-colors hover:text-mocha"
            >
              View all
            </Link>
          </div>

          <StickyScrollReveal>
            <div
              role="region"
              aria-label="Shop categories"
              className="grid grid-flow-col auto-cols-[min(78vw,19rem)] snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[min(42vw,22rem)] lg:grid-flow-row lg:grid-cols-4 lg:auto-cols-auto lg:overflow-visible lg:pb-0"
            >
              {categories.slice(0, 4).map((category, index) => (
                <motion.div
                  key={category.to}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.45,
                    delay: prefersReducedMotion ? 0 : index * 0.08,
                    ease: [0.2, 0.7, 0.2, 1],
                  }}
                  className="min-w-0 snap-start"
                >
                  <GlareCard
                    className={`group relative isolate min-h-72 bg-beige sm:min-h-96 ${
                      index % 2 === 0
                        ? 'rounded-tl-[3rem] rounded-br-[3rem]'
                        : 'rounded-tr-[3rem] rounded-bl-[3rem]'
                    }`}
                  >
                    <Link
                      to={category.to}
                      className="absolute inset-0 isolate overflow-hidden focus-visible:outline-offset-4"
                    >
                      <img
                        src={category.image}
                        alt={category.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 group-focus-visible:scale-[1.02] motion-reduce:transition-none"
                        style={{ objectPosition: category.position }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
                        <span className="mb-2 block text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-white/80">
                          0{index + 1} · The edit
                        </span>
                        <h3 className="font-display text-2xl leading-tight sm:text-3xl">
                          {category.title}
                        </h3>
                        <p className="mt-1 hidden max-w-xs text-sm leading-5 text-white/85 sm:block">
                          {category.description}
                        </p>
                        <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-cream/90 px-4 py-2 text-xs font-semibold text-brown transition-colors group-hover:bg-white sm:text-sm">
                          Shop now <span aria-hidden="true">→</span>
                        </span>
                      </div>
                    </Link>
                  </GlareCard>
                </motion.div>
              ))}
            </div>
          </StickyScrollReveal>
        </PageContainer>
      </section>

      <StickyScrollReveal><LatestProductsSection /></StickyScrollReveal>

      <section
        className="overflow-hidden bg-[#e9ddcc] py-10 sm:py-14"
        aria-labelledby="pairing-heading"
      >
        <PageContainer className="grid items-center gap-7 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
          <StickyScrollReveal className="max-w-xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
              The signature edit
            </p>
            <h2
              id="pairing-heading"
              className="font-display text-4xl leading-tight tracking-tight text-brown sm:text-5xl"
            >
              The art of a
              <br />
              perfect pairing.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-7 text-brown/80">
              Shoes and handbags, brought together with intention. Explore
              complementary styles and find the combination that feels like
              you.
            </p>
            <Link
              to="/combos"
              className="mt-7 inline-flex min-h-12 items-center gap-3 border-b border-brown pb-2 text-sm font-semibold text-brown transition-colors hover:text-mocha"
            >
              Discover curated combinations
              <span aria-hidden="true">→</span>
            </Link>
          </StickyScrollReveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <div className="group relative aspect-[4/3] overflow-hidden rounded-tl-3xl rounded-br-3xl bg-cream">
              <img
                src="https://images.unsplash.com/photo-1791161049821-322cf9d6201f?auto=format&fit=crop&fm=jpg&ixid=NHwxMjA3fDA%3D&ixlib=rb-4.1.0&q=60&w=3000"
                alt="Pair of gold loafers styled as a product still life"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brown/75 to-transparent px-3 pb-3 pt-10 font-display text-sm leading-tight text-white sm:px-5 sm:pb-5 sm:pt-14 sm:text-xl">
                Considered footwear
              </span>
            </div>
            <div className="group relative aspect-[4/3] overflow-hidden rounded-tr-3xl rounded-bl-3xl bg-cream">
              <img
                src="https://images.unsplash.com/photo-1711548244653-72219aa9ac27?auto=format&fit=crop&w=900&q=85"
                alt="Brown leather handbag displayed as a product still life"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brown/75 to-transparent px-3 pb-3 pt-10 font-display text-sm leading-tight text-white sm:px-5 sm:pb-5 sm:pt-14 sm:text-xl">
                The finishing touch
              </span>
            </div>
          </div>
        </PageContainer>
      </section>

      <section className="py-6" aria-labelledby="sbs-experience-heading">
        <PageContainer>
          <div className="border-y border-sand/60 py-4 sm:py-5">
            <header className="mb-3 flex flex-col gap-1.5 sm:mb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
              <div>
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-mocha">
                  The SBS experience
                </p>
                <h2
                  id="sbs-experience-heading"
                  className="mt-1 font-display text-2xl leading-tight tracking-tight text-brown sm:text-3xl"
                >
                  Style, thoughtfully selected.
                </h2>
              </div>
              <p className="max-w-md text-xs leading-5 text-mocha sm:text-sm">
                A little more intention behind every pair, every detail and every choice.
              </p>
            </header>

            <ol className="grid gap-2.5 sm:grid-cols-3 sm:gap-4">
              {[
                {
                  title: 'Rooted in Nairobi',
                  description:
                    'A boutique shopping experience created with Nairobi customers in mind, bringing considered style closer to home.',
                },
                {
                  title: 'A considered collection',
                  description:
                    'From standout footwear to beautiful handbags, discover pieces selected to complement your personal style.',
                },
                {
                  title: 'Your style, your way',
                  description:
                    "Explore women's shoes, men's shoes, sporty footwear and handbags through an effortless shopping experience.",
                },
              ].map((item, index) => (
                <motion.li
                  key={item.title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.35,
                    delay: prefersReducedMotion ? 0 : index * 0.06,
                    ease: [0.2, 0.7, 0.2, 1],
                  }}
                  className="group flex gap-3 border-t border-sand/60 pt-2.5 transition-colors hover:border-champagne sm:min-h-24 sm:flex-col sm:gap-1 sm:border-l sm:border-t-0 sm:pt-0 sm:pl-4 motion-reduce:transition-none"
                >
                  <span className="shrink-0 font-display text-3xl leading-none text-champagne/80 transition-colors group-hover:text-champagne sm:text-4xl motion-reduce:transition-none">
                    0{index + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-lg leading-tight text-brown sm:text-xl">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 max-w-sm text-xs leading-5 text-mocha sm:text-[0.8rem]">
                      {item.description}
                    </p>
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>
        </PageContainer>
      </section>

      <DeferredGlobalReachSection />
    </>
  )
}

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { PageContainer } from '../components/common/PageContainer'
import { AppleCardsCarousel } from '../components/ui/AppleCardsCarousel'
import { GlareCard } from '../components/ui/GlareCard'
import { HeroParallax } from '../components/ui/HeroParallax'
import { StickyScrollReveal } from '../components/ui/StickyScrollReveal'
import { getProducts } from '../services/catalogue'
import type { ProductSummaryResponse } from '../services/catalogue'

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
      'https://images.unsplash.com/photo-1678784973559-43fb10550343?auto=format&fit=crop&w=1800&q=90',
    imageAlt: 'Pair of gold loafers arranged as a product still life',
  },
  {
    image:
      'https://images.unsplash.com/photo-1711548244653-72219aa9ac27?auto=format&fit=crop&w=1800&q=90',
    imageAlt: 'Brown leather handbag displayed as a product still life',
  },
  {
    image:
      'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1800&q=90',
    imageAlt: 'White and orange athletic shoes displayed on a box',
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
      'https://images.unsplash.com/photo-1593777039023-a0b771b9c104?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Pair of elegant heeled shoes',
    position: 'center 58%',
  },
  {
    title: "Men's Shoes",
    description: 'Considered styles, from easy days to occasions.',
    to: '/shop/mens-shoes',
    image:
      'https://images.unsplash.com/photo-1649503376979-25d9ce7df3ea?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'Pair of dark leather dress shoes displayed on a counter',
    position: 'center',
  },
  {
    title: 'Sporty Footwear',
    description: 'Comfort for active days.',
    to: '/shop/sporty-footwear',
    image:
      'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1000&q=85',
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
      'https://images.unsplash.com/photo-1678784973559-43fb10550343?auto=format&fit=crop&w=900&q=85',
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
      'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1000&q=85',
    imageAlt: 'White and orange athletic shoes displayed as a product still life',
    position: 'center',
  },
]

const featuredCategorySlugs = [
  'womens-shoes',
  'mens-shoes',
  'sporty-footwear',
  'handbags',
]

function formatKes(amount: number) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount)
}

function FeaturedProductsSection() {
  const [products, setProducts] = useState<ProductSummaryResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled(
      featuredCategorySlugs.map((slug) =>
        getProducts(slug, { sort: 'newest' }, controller.signal),
      ),
    )
      .then((results) => {
        if (controller.signal.aborted) return
        const fulfilled = results.filter(
          (result): result is PromiseFulfilledResult<Awaited<ReturnType<typeof getProducts>>> =>
            result.status === 'fulfilled',
        )
        const failedCount = results.length - fulfilled.length
        setProducts(fulfilled.flatMap(({ value }) => value.content.slice(0, 1)))
        setLoadError(
          failedCount > 0
            ? fulfilled.length > 0
              ? 'Some featured collections could not be loaded.'
              : 'Featured products could not be loaded.'
            : '',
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

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-6">
          {isLoading
            ? featuredCategorySlugs.map((slug) => (
                <div key={slug} aria-hidden="true" className="animate-pulse">
                  <div className="aspect-[4/5] bg-beige" />
                  <div className="mt-4 h-3 w-1/3 bg-beige" />
                  <div className="mt-3 h-5 w-4/5 bg-beige" />
                  <div className="mt-3 h-4 w-1/2 bg-beige" />
                </div>
              ))
            : products.map((product) => (
                <GlareCard key={product.id} className="min-w-0">
                  <Link to={`/products/${product.slug}`} className="group block focus-visible:outline-offset-4">
                  <div className="relative aspect-[4/5] overflow-hidden bg-beige">
                    {product.primaryImage && !product.primaryImage.altText.startsWith('Representative stock photo:') ? (
                      <img
                        src={product.primaryImage.location}
                        alt={product.primaryImage.altText}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="grid h-full place-items-center px-4 text-center text-sm text-mocha">
                        Product photography coming soon
                      </div>
                    )}
                  </div>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.14em] text-mocha">
                    {product.category.name}
                  </p>
                  <h3 className="mt-1 font-display text-lg leading-snug text-brown sm:text-xl">
                    {product.name}
                  </h3>
                  <p className="mt-2 text-sm font-semibold text-brown">
                    From {formatKes(product.priceFromKes)}
                  </p>
                  </Link>
                </GlareCard>
              ))}
        </div>
        {loadError && (
          <div role="status" className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-sand/40 pt-4 text-sm text-mocha">
            <span>{loadError}</span>
            <button type="button" onClick={() => { setIsLoading(true); setRetryCount((count) => count + 1) }} className="font-semibold text-brown underline decoration-sand underline-offset-4">Retry featured products</button>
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
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false)
  const [isHoveringHero, setIsHoveringHero] = useState(false)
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
    if (
      prefersReducedMotion ||
      isAutoplayPaused ||
      isHoveringHero ||
      isHeroFocused
    ) {
      return
    }

    const intervalId = window.setInterval(() => {
      setActiveHeroSlide(
        (currentSlide) => (currentSlide + 1) % heroSlides.length,
      )
    }, 5500)

    return () => window.clearInterval(intervalId)
  }, [
    activeHeroSlide,
    isAutoplayPaused,
    isHeroFocused,
    isHoveringHero,
    prefersReducedMotion,
  ])

  const showHeroSlide = (slideIndex: number) => {
    setActiveHeroSlide((slideIndex + heroSlides.length) % heroSlides.length)
  }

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
        onMouseEnter={() => setIsHoveringHero(true)}
        onMouseLeave={() => setIsHoveringHero(false)}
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

        <div
          role="group"
          aria-label="Campaign image controls"
          className="absolute right-[var(--spacing-page-x)] top-24 z-10 flex items-center gap-1 rounded-full border border-white/50 bg-cream/90 p-1.5 text-brown shadow-sm backdrop-blur-sm"
        >
          <button
            type="button"
            aria-label="Previous campaign image"
            onClick={() => showHeroSlide(activeHeroSlide - 1)}
            className="grid size-8 place-items-center rounded-full transition-colors hover:bg-beige"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
              <path
                d="m12 4-6 6 6 6"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </button>
          {heroSlides.map((slide, index) => (
            <button
              key={slide.image}
              type="button"
              aria-label={`Show campaign image ${index + 1}`}
              aria-pressed={index === activeHeroSlide}
              onClick={() => showHeroSlide(index)}
              className={`grid size-6 place-items-center rounded-full transition-colors ${
                index === activeHeroSlide ? 'bg-beige' : 'hover:bg-beige/70'
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  index === activeHeroSlide ? 'bg-brown' : 'bg-mocha/50'
                }`}
              />
            </button>
          ))}
          <button
            type="button"
            aria-label={
              prefersReducedMotion
                ? 'Automatic slide changes are disabled by reduced-motion preference'
                : isAutoplayPaused
                  ? 'Resume campaign slideshow'
                  : 'Pause campaign slideshow'
            }
            onClick={() => setIsAutoplayPaused((paused) => !paused)}
            disabled={prefersReducedMotion}
            className="grid size-8 place-items-center rounded-full transition-colors hover:bg-beige disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAutoplayPaused ? (
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
                <path d="m7 4 9 6-9 6V4Z" fill="currentColor" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
                <path d="M6 4h3v12H6zM12 4h3v12h-3z" fill="currentColor" />
              </svg>
            )}
          </button>
          <button
            type="button"
            aria-label="Next campaign image"
            onClick={() => showHeroSlide(activeHeroSlide + 1)}
            className="grid size-8 place-items-center rounded-full transition-colors hover:bg-beige"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
              <path
                d="m8 4 6 6-6 6"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </button>
        </div>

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
            src="https://images.unsplash.com/photo-1727403306309-352c1b135949?auto=format&fit=crop&w=700&q=85"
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
            <AppleCardsCarousel label="Shop categories">
              {categories.map((category, index) => (
              <GlareCard
                key={category.to}
                className={`group relative isolate min-h-72 bg-beige sm:min-h-96 ${
                  index % 2 === 0 ? 'rounded-tl-[3rem] rounded-br-[3rem]' : 'rounded-tr-[3rem] rounded-bl-[3rem]'
                }`}
              >
                <Link to={category.to} className="absolute inset-0 isolate overflow-hidden focus-visible:outline-offset-4">
                {category.secondaryImage ? (
                  <div className="absolute inset-0 grid grid-cols-2">
                    <img src={category.image} alt={category.imageAlt} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    <img src={category.secondaryImage} alt={category.secondaryImageAlt ?? ''} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </div>
                ) : (
                  <img
                    src={category.image}
                    alt={category.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    style={{ objectPosition: category.position }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
                  <span className="mb-2 block text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-white/80">0{index + 1} · The edit</span>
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
            ))}
            </AppleCardsCarousel>
          </StickyScrollReveal>
        </PageContainer>
      </section>

      <StickyScrollReveal><FeaturedProductsSection /></StickyScrollReveal>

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
                src="https://images.unsplash.com/photo-1678784973559-43fb10550343?auto=format&fit=crop&w=900&q=85"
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

      <section className="py-12 sm:py-16" aria-label="Shopping values">
        <PageContainer>
          <div className="grid gap-6 border-y border-sand/60 py-7 sm:grid-cols-3 sm:gap-8 sm:py-9">
            <div>
              <p className="font-display text-xl text-brown">Nairobi first</p>
              <p className="mt-1 text-sm leading-6 text-mocha">
                A local shopping experience, designed around Nairobi.
              </p>
            </div>
            <div>
              <p className="font-display text-xl text-brown">A considered edit</p>
              <p className="mt-1 text-sm leading-6 text-mocha">
                Footwear and handbags, with complementary styles in mind.
              </p>
            </div>
            <div>
              <p className="font-display text-xl text-brown">Made to browse</p>
              <p className="mt-1 text-sm leading-6 text-mocha">
                Clear categories for women's and men's shoes, sporty footwear,
                and handbags.
              </p>
            </div>
          </div>
        </PageContainer>
      </section>

      <DeferredGlobalReachSection />
    </>
  )
}

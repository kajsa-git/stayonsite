'use client'

import type { LocalizedString } from "@/types/localized";
import { useRef, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { ArrowDown, Check, Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import HeroIntentForm from '@/components/HeroIntentForm'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { PropertyInquiry } from '@/components/prospekt/PropertyInquiry'
import { useLanguage } from '@/contexts/LanguageContext'
import { localizedPropertyDescription } from '@/lib/property-description'
import { filterListings } from '@/lib/listing-search'

interface Listing {
  id: string
  name: string
  slug: string
  city: string | null
  postalCode: string | null
  squareMeters: number | null
  bedrooms: number | null
  beds: number | null
  furnished: boolean | null
  garage: boolean | null
  broadband: boolean | null
  kitchen: boolean | null
  egetBoende: boolean | null
  parkingSpaces: number | null
  publicDescription: string | null
  publicDescriptionEn: string | null
  publicDescriptionPl: string | null
  imageAlts?: (LocalizedString | null)[]
  imageUrls: string[]
}

interface ListingLink {
  slug: string
  name: string
  city: string
}

const fetcher = async (url: string): Promise<Listing[]> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch listings: ${response.status}`)
  const data = await response.json()
  if (!Array.isArray(data)) throw new Error('Invalid listings response')
  return data
}

function PropertyCard({ listing, eager }: { listing: Listing; eager: boolean }) {
  const { language, t } = useLanguage()
  const description = localizedPropertyDescription(listing, language)
  const [imageIndex, setImageIndex] = useState(0)
  const imgIdx = Math.min(imageIndex, Math.max(0, listing.imageUrls.length - 1))
  const imgs = listing.imageUrls
  const hasImages = imgs.length > 0

  // Klick var som helst på kortet → detaljsidan (stretched-link-overlay, z-10).
  // Interaktiva kontroller (bildpilar, dots, intresse-knapp) ligger z-20 + preventDefault.
  const stop = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div className="group relative bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-nordic-100 flex flex-col">
      <Link href={`/boenden/${listing.slug}`} className="absolute inset-0 z-10" aria-label={listing.name}>
        <span className="sr-only">{listing.name}</span>
      </Link>

      {/* Bild — lägre på mobil så kortet inte äter en hel skärmhöjd */}
      <div className="relative aspect-[16/10] sm:aspect-[4/3] bg-nordic-100 overflow-hidden">
        {hasImages ? (
          <>
            <img
              src={imgs[imgIdx]}
              alt={listing.imageAlts?.[imgIdx]?.[language] || listing.name}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            {imgs.length > 1 && (
              <>
                <button
                  onClick={(e) => { stop(e); setImageIndex(Math.max(0, imgIdx - 1)) }}
                  className="absolute left-2 top-1/2 z-20 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full w-7 h-7 flex items-center justify-center shadow transition-colors disabled:opacity-30"
                  disabled={imgIdx === 0}
                  aria-label="Föregående bild"
                >
                  ‹
                </button>
                <button
                  onClick={(e) => { stop(e); setImageIndex(Math.min(imgs.length - 1, imgIdx + 1)) }}
                  className="absolute right-2 top-1/2 z-20 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full w-7 h-7 flex items-center justify-center shadow transition-colors disabled:opacity-30"
                  disabled={imgIdx === imgs.length - 1}
                  aria-label="Nästa bild"
                >
                  ›
                </button>
                <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 rounded-full bg-black/60 px-1">
                  {imgs.slice(0, 6).map((_, i) => (
                    <button
                      key={i}
                      onClick={(e) => { stop(e); setImageIndex(i) }}
                      className="grid h-6 w-6 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                      aria-pressed={i === imgIdx}
                      aria-label={`Visa bild ${i + 1}`}
                    >
                      <span aria-hidden="true" className={`h-2 w-2 rounded-full border border-white ${i === imgIdx ? 'bg-white' : 'bg-transparent'}`} />
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-nordic-400 text-sm">Bild saknas</div>
        )}
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-nordic-900 text-lg leading-tight mb-1">{listing.name}</h3>

        {/* Nyckeltal — postnumret hör hemma här med plats-ikon, inte som naken siffra vid rubriken */}
        <div className="flex flex-wrap gap-2 mb-3 text-sm text-nordic-700">
          {listing.bedrooms != null && (
            <span className="flex items-center gap-1">🛏 {listing.bedrooms} sovrum</span>
          )}
          {listing.beds != null && (
            <span className="flex items-center gap-1">👤 {listing.beds} bäddar</span>
          )}
          {listing.squareMeters != null && (
            <span className="flex items-center gap-1">📐 {listing.squareMeters} kvm</span>
          )}
          {listing.postalCode && (
            <span className="flex items-center gap-1 text-muted-foreground">📍 {listing.postalCode}</span>
          )}
        </div>

        {/* Faciliteter */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {listing.furnished && <Chip>Möblerat</Chip>}
          {listing.kitchen && <Chip>Kök</Chip>}
          {listing.broadband && <Chip>Bredband</Chip>}
          {listing.egetBoende && <Chip>Eget boende</Chip>}
          {listing.garage && <Chip>Garage</Chip>}
          {(listing.parkingSpaces ?? 0) > 0 && <Chip>Parkering</Chip>}
        </div>

        {/* Beskrivning */}
        {description && (
          <p className="text-sm text-nordic-600 leading-relaxed mb-4 flex-1 line-clamp-2 sm:line-clamp-3">
            {description}
          </p>
        )}

        <Dialog>
          <DialogTrigger className="relative z-20 mt-auto min-h-11 w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#cc4700] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            {t('listingSearch.interested')}
          </DialogTrigger>
          <DialogContent
            closeLabel={t('listingSearch.closeInquiry')}
            aria-describedby={undefined}
            className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border-0 p-0 sm:rounded-2xl"
            onOpenAutoFocus={event => {
              // Keep the keyboard closed until the visitor chooses a field.
              event.preventDefault()
              if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
            }}
          >
            <DialogTitle className="sr-only">{listing.name}</DialogTitle>
            <PropertyInquiry name={listing.name} place={listing.city || 'Sverige'} slug={listing.slug} inDialog />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] px-2 py-0.5 bg-nordic-100 text-nordic-700 rounded-full font-medium">
      {children}
    </span>
  )
}

const PAGE_SIZE = 12

export function Boenden({ listingLinks = [] }: { listingLinks?: ListingLink[] }) {
  const { t, language } = useLanguage()
  const { data, isLoading, isValidating, error, mutate } = useSWR<Listing[]>('/api/listings', fetcher)
  const listings = data ?? []

  // Preserve all server links until a successful fetch, then keep the directory
  // in sync with the full inventory even when the visitor filters the cards.
  const directory = data?.map(({ slug, name, city }) => ({ slug, name, city: city?.trim() || t('listingSearch.otherCities') })) ?? listingLinks
  const listingLinksByCity = directory.reduce<Record<string, ListingLink[]>>((groups, listing) => {
    const cityListings = groups[listing.city] ?? []
    cityListings.push(listing)
    groups[listing.city] = cityListings
    return groups
  }, {})

  const searchInputRef = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState('')
  const [minimumBeds, setMinimumBeds] = useState(0)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const hasFilters = search.trim().length > 0 || minimumBeds > 0

  const clearSearch = () => {
    setSearch('')
    setVisibleCount(PAGE_SIZE)
    searchInputRef.current?.focus()
  }

  const resetFilters = () => {
    setMinimumBeds(0)
    clearSearch()
  }

  const filtered = filterListings(listings, search, minimumBeds)
  const visible = filtered.slice(0, visibleCount)
  const resultStatus = error
    ? t('listingSearch.errorTitle')
    : isLoading ? t('listingSearch.loading')
      : t('listingSearch.results').replace('{shown}', String(visible.length)).replace('{total}', String(filtered.length))

  const totalPublished = directory.length
  const heroCopy =
    language === 'en'
      ? {
          badge: totalPublished > 0 ? `${totalPublished} published homes across Sweden` : 'Corporate housing across Sweden',
          lead: 'Furnished houses and apartments for project crews and companies across Sweden.',
          bullets: [
            'Own kitchen, Wi-Fi and parking for service vehicles',
            'One contract and one consolidated VAT invoice',
            'Need more beds? We also match directly from our owner network',
          ],
        }
      : language === 'pl'
        ? {
            badge: totalPublished > 0 ? `${totalPublished} opublikowanych obiektów w Szwecji` : 'Zakwaterowanie firmowe w Szwecji',
            lead: 'Umeblowane domy i mieszkania dla ekip projektowych i firm w całej Szwecji.',
            bullets: [
              'Własna kuchnia, Wi-Fi i parking dla aut firmowych',
              'Jedna umowa i jedna zbiorcza faktura VAT',
              'Potrzebujesz więcej miejsc? Dobieramy obiekty z naszej sieci właścicieli',
            ],
          }
        : {
            badge: totalPublished > 0 ? `${totalPublished} publicerade boenden i hela Sverige` : 'Företagsboenden i hela Sverige',
            lead: 'Möblerade hus och lägenheter för projektarbetare och företag i hela Sverige.',
            bullets: [
              'Eget kök, Wi-Fi och parkering för servicebilar',
              'Ett avtal och en samlingsfaktura för hela laget',
              'Saknas er ort eller fler bäddar? Vi matchar även via vårt ägarnätverk',
            ],
          }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-nordic-50">
        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-primary text-white pt-24 pb-10 px-4 sm:px-6">
          <div className="pointer-events-none absolute inset-0 z-0">
            <img
              src="/images/hero-home.webp"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/92 to-primary/80" />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-10">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white/95">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                <span>{heroCopy.badge}</span>
              </div>

              <h1 className="font-display text-3xl md:text-4xl lg:text-[2.65rem] font-bold leading-[1.1] tracking-tight">
                {t('listingSearch.heroTitle')}
              </h1>

              <p className="text-white/85 text-base md:text-lg max-w-xl leading-relaxed">
                {heroCopy.lead}
              </p>

              <p className="text-sm text-white/75 max-w-xl">
                {t('listingSearch.availabilityNote')}
              </p>

              <ul className="space-y-2 pt-1 text-sm text-white/90">
                {heroCopy.bullets.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-1">
                <a
                  href="#available-homes"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                >
                  {t('navigation.availableHomes')}
                  <ArrowDown className="h-4 w-4 text-[#ff8547]" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="min-w-0">
              <HeroIntentForm />
            </div>
          </div>
        </section>

        <div id="available-homes" className="scroll-mt-24 max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <section aria-labelledby="listing-search-heading" className="mb-6 rounded-2xl border border-nordic-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 id="listing-search-heading" className="mb-5 text-xl font-semibold text-nordic-900">
              {t('listingSearch.title')}
            </h2>
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_14rem]">
              <div className="flex flex-col gap-2">
                <label htmlFor="listing-search" className="text-sm font-medium text-nordic-900">
                  {t('listingSearch.label')}
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    ref={searchInputRef}
                    id="listing-search"
                    type="search"
                    value={search}
                    placeholder={t('listingSearch.placeholder')}
                    onChange={(event) => { setSearch(event.target.value); setVisibleCount(PAGE_SIZE) }}
                    className="h-12 pl-11 pr-14 [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {search.length > 0 && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      aria-label={t('listingSearch.clearSearch')}
                      className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-nordic-700 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="size-5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="listing-minimum-beds" className="text-sm font-medium text-nordic-900">
                  {t('listingSearch.minimumBeds')}
                </label>
                <select
                  id="listing-minimum-beds"
                  value={minimumBeds}
                  onChange={(event) => { setMinimumBeds(Number(event.target.value)); setVisibleCount(PAGE_SIZE) }}
                  aria-describedby="listing-minimum-beds-description"
                  className="h-12 w-full rounded-md border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
                >
                  <option value={0}>{t('listingSearch.allSizes')}</option>
                  {[2, 4, 6, 8, 10].map((beds) => <option key={beds} value={beds}>{beds}+</option>)}
                </select>
                <p id="listing-minimum-beds-description" className="text-xs text-muted-foreground">{t('listingSearch.perProperty')}</p>
              </div>
            </div>
            <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground">{resultStatus}</p>
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="min-h-11 rounded-md px-3 text-sm font-medium text-nordic-700 underline underline-offset-4 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {t('listingSearch.reset')}
                </button>
              )}
            </div>
          </section>

          {error ? (
            <div role="alert" className="rounded-2xl border border-nordic-200 bg-white px-6 py-12 text-center">
              <h3 className="mb-2 text-lg font-semibold text-nordic-900">{t('listingSearch.errorTitle')}</h3>
              <p className="text-sm text-muted-foreground">{t('listingSearch.errorDescription')}</p>
              <button
                type="button"
                onClick={() => { void mutate().catch(() => undefined) }}
                disabled={isValidating}
                className="mt-5 min-h-11 rounded-xl bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
              >
                {isValidating ? t('listingSearch.retrying') : t('listingSearch.retry')}
              </button>
            </div>
          ) : isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl overflow-hidden border border-nordic-100">
                  <div className="aspect-[4/3] bg-nordic-100 animate-pulse" />
                  <div className="p-4 space-y-2">
                    <div className="h-5 w-1/2 bg-nordic-100 rounded animate-pulse" />
                    <div className="h-4 w-2/3 bg-nordic-100 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-nordic-200 bg-white px-6 py-12 text-center">
              <h3 className="mb-2 text-lg font-semibold text-nordic-900">
                {hasFilters ? t('listingSearch.noResultsTitle') : t('listingSearch.emptyTitle')}
              </h3>
              <p className="mx-auto max-w-lg text-sm text-muted-foreground">
                {hasFilters ? t('listingSearch.noResultsDescription') : t('listingSearch.emptyDescription')}
              </p>
              <a href="#hero-inquiry" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                {t('listingSearch.help')}
              </a>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Första raden (3 kort på desktop) är LCP-kandidater; resten laddas när de närmar sig vyn */}
                {visible.map((listing, index) => (
                  <PropertyCard key={listing.id} listing={listing} eager={index < 3} />
                ))}
              </div>
              {filtered.length > visibleCount && (
                <div className="mt-8 text-center">
                  <button
                    onClick={() => setVisibleCount(count => count + PAGE_SIZE)}
                    className="min-h-11 rounded-xl border border-nordic-300 bg-white px-6 text-sm font-semibold text-nordic-800 transition-colors hover:border-nordic-500"
                  >
                    {t('listingSearch.showMore').replace('{count}', String(filtered.length - visibleCount))}
                  </button>
                </div>
              )}
            </>
          )}

          {/* Server-renderad länkförteckning: gör alla publicerade detaljsidor
              nåbara utan att besökaren eller sökroboten måste klicka paginering. */}
          {directory.length > 0 && (
            <section className="mt-16" aria-labelledby="all-listings-heading">
              <div className="mb-6">
                <h2 id="all-listings-heading" className="text-2xl font-bold text-nordic-900">
                  Alla boenden per ort
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                  Öppna en ort för att se samtliga publicerade företagsboenden. Tillgängligheten kan ändras snabbt.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(listingLinksByCity).map(([city, cityListings]) => (
                  <details key={city} className="group rounded-xl border border-nordic-200 bg-white p-4">
                    <summary className="cursor-pointer list-none font-semibold text-nordic-900 marker:hidden">
                      <span className="flex items-center justify-between gap-3">
                        <span>{city}</span>
                        <span className="text-xs font-medium text-nordic-500">
                          {cityListings.length} {cityListings.length === 1 ? 'boende' : 'boenden'}
                        </span>
                      </span>
                    </summary>
                    <ul className="mt-3 space-y-2 border-t border-nordic-100 pt-3">
                      {cityListings.map((listing) => (
                        <li key={listing.slug}>
                          <Link
                            href={`/boenden/${listing.slug}`}
                            className="text-sm text-nordic-700 underline decoration-nordic-300 underline-offset-4 transition-colors hover:text-[#e55a00]"
                          >
                            {listing.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Inte hittat rätt? */}
          {!error && filtered.length > 0 && (
            <div className="mt-16 text-center bg-white rounded-2xl border border-nordic-100 p-8">
              <h2 className="font-bold text-nordic-900 text-xl mb-2">Hittade du inte rätt?</h2>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto text-sm">
                Vi har tillgång till fler objekt och kan ofta hitta boenden som inte syns här. Berätta vad ni behöver.
              </p>
              <Link href="/#inquiry" className="inline-block bg-[#ff6300] text-white font-semibold px-6 py-3 rounded-xl hover:bg-[#e55a00] transition-colors text-sm">
                Skicka en förfrågan
              </Link>
            </div>
          )}
        </div>
      </main>
      <Footer />

    </>
  )
}

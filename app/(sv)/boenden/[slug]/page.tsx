import { cache } from "react"
import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import Header from "@/components/Header"
import Footer from "@/components/Footer"
import SEO from "@/components/SEO"
import { buildMetadata } from "@/lib/metadata"
import { db } from "@/lib/crm/db"
import { properties } from "@/lib/crm/schema"
import { eq } from "drizzle-orm"
import { loadPublicProperty } from "@/lib/crm/public-property"
import { publicDisplayName } from "@/lib/crm/slug"
import { fitPropertyTitle, publicPropertyDescription, truncateSeoDescription } from "@/lib/crm/public-seo"
import { publicTravel, travelText } from "@/lib/crm/property-travel"
import { getCityForLocality } from "@/data/cities"
import { WebsitePropertyShowcase } from "@/components/prospekt/WebsitePropertyShowcase"
import { ListingLinks } from "@/components/prospekt/ListingLinks"
import { PropertyInquiry } from "@/components/prospekt/PropertyInquiry"
import { hasCurrentPublicAvailability } from "@/lib/crm/publication"
import { isHusTestProperty } from "@/lib/crm/test-property"

export const dynamic = "force-dynamic"

const BASE = "https://www.stayonsite.se"

function travelOf(slug: string | null, distances: Parameters<typeof publicTravel>[1]) {
  const travel = publicTravel(slug, distances)
  return travel ? travelText(travel) : null
}

// Request-local only: metadata and HTML use the very same approved gallery.
// Do not cache across visitors or after a publication/consent change.
const lookup = cache(async (slug: string) => {
  const data = await loadPublicProperty(slug, { surface: "web" })
  if (!data) return null
  const [internal] = await db.select({ notes: properties.notes })
    .from(properties).where(eq(properties.id, data.row.id)).limit(1)
  return { data, testOnly: isHusTestProperty(internal?.notes) }
})

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params
  const result = await lookup(slug)
  if (!result) {
    return buildMetadata({ title: "Våra boenden | StayOnSite", noindex: true, locale: "sv" })
  }
  const { row: p, images } = result.data
  if (result.testOnly) {
    return buildMetadata({ title: "Test av bostadsregistrering | StayOnSite", noindex: true, locale: "sv" })
  }
  const name = publicDisplayName(
    p.publicName,
    { city: p.city, bedrooms: p.bedrooms, beds: p.beds },
    p.slug,
  )
  const canonical = `${BASE}/boenden/${p.slug ?? slug}`
  const description = truncateSeoDescription(
    publicPropertyDescription(p.publicDescription, {
      name,
      slug: p.slug,
      city: p.city,
      postalCode: p.postalCode,
      squareMeters: p.squareMeters,
      bedrooms: p.bedrooms,
      beds: p.beds,
    }),
  )
  return buildMetadata({
    title: fitPropertyTitle({ name, city: p.city, bedrooms: p.bedrooms, beds: p.beds, travel: travelOf(p.slug, p.distances) }),
    description,
    ...(p.slug && images[0]?.startsWith("/boenden/") ? { ogImage: BASE + images[0] } : {}),
    canonical,
    hreflangs: [
      { lang: "sv", href: canonical },
      { lang: "x-default", href: canonical },
    ],
    locale: "sv",
  })
}

export default async function BoendeDetailPage(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const result = await lookup(slug)
  if (!result) notFound()
  const { data, testOnly } = result

  const { row: p, images } = data
  if (p.slug && slug !== p.slug) permanentRedirect(`/boenden/${p.slug}`)

  const name = publicDisplayName(
    p.publicName,
    { city: p.city, bedrooms: p.bedrooms, beds: p.beds },
    p.slug,
  )
  const place = p.city ?? "Sverige"
  const showAvailability = hasCurrentPublicAvailability(p.status, p.availableTo)
  const canonical = `${BASE}/boenden/${p.slug ?? slug}`
  const description = publicPropertyDescription(p.publicDescription, {
    name,
    slug: p.slug,
    city: p.city,
    postalCode: p.postalCode,
    squareMeters: p.squareMeters,
    bedrooms: p.bedrooms,
    beds: p.beds,
  })

  const cityPage = getCityForLocality(p.city)

  // JSON-LD: Accommodation (områdesnivå — aldrig gatuadress).
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Accommodation",
    name,
    url: canonical,
    description,
    ...(images.length && p.slug
      ? { image: images.slice(0, 10).map((src) => new URL(src, BASE).href) }
      : {}),
    ...(p.city
      ? {
          address: {
            "@type": "PostalAddress",
            addressLocality: p.city,
            ...(p.postalCode ? { postalCode: p.postalCode } : {}),
            addressCountry: "SE",
          },
        }
      : {}),
    ...(p.bedrooms != null ? { numberOfRooms: p.bedrooms } : {}),
    ...(p.beds != null ? { occupancy: { "@type": "QuantitativeValue", value: p.beds } } : {}),
    ...(p.squareMeters != null
      ? { floorSize: { "@type": "QuantitativeValue", value: p.squareMeters, unitCode: "MTK" } }
      : {}),
    ...(p.furnished || p.egetBoende
      ? {
          amenityFeature: [
            p.furnished && { "@type": "LocationFeatureSpecification", name: "Möblerat", value: true },
            p.egetBoende && { "@type": "LocationFeatureSpecification", name: "Eget boende", value: true },
          ].filter(Boolean),
        }
      : {}),
  }

  // Brödsmulor: Hem → Boenden → ortens stadssida → objektet. Visar sökmotorerna
  // att stadssidan är överordnad de enskilda objekten på orten.
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Hem", item: "https://www.stayonsite.se/" },
      { name: "Boenden", item: "https://www.stayonsite.se/boenden" },
      ...(cityPage ? [{ name: `Företagsboende ${cityPage.name}`, item: `https://www.stayonsite.se/stad/${cityPage.slug}` }] : []),
      { name, item: canonical },
    ].map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
  }

  return (
    <>
      <Header />
      {!testOnly && <SEO structuredData={[structuredData, breadcrumbs]} />}
      <main className="min-h-screen bg-nordic-50 pb-24 md:pb-16 pt-24 md:pt-28">
        <div className="mx-auto max-w-6xl space-y-6 px-5 py-2 sm:px-6 lg:px-8">
          <ListingLinks city={cityPage ? { slug: cityPage.slug, name: cityPage.name } : null} placement="top" />

          {testOnly && <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 font-semibold text-amber-950">Test av registreringsflödet – detta är inte ett boende som kan hyras.</p>}

          <div className={testOnly ? 'max-w-3xl space-y-8' : 'grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start'}>
            <div className="min-w-0 space-y-8">
              <WebsitePropertyShowcase
                data={{ ...data, row: {
                  ...p,
                  published: null,
                  prospektPublished: null,
                  status: null,
                  moveInFrom: showAvailability ? p.moveInFrom : null,
                  availableTo: showAvailability ? p.availableTo : null,
                } }}
                title={name}
                description={description}
              />

              {/* Sekundär CTA till listan + stadssidan (intern länkkraft till "företagsboende <stad>") */}
              <ListingLinks city={cityPage ? { slug: cityPage.slug, name: cityPage.name } : null} placement="bottom" />
            </div>

            {!testOnly && (
              <aside className="lg:sticky lg:top-24">
                <PropertyInquiry name={name} place={place} slug={p.slug} />
              </aside>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

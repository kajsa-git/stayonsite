import { approvedPropertyIds } from "@/lib/crm/approved-property-content";
import type { MetadataRoute } from 'next'
import { and, eq, isNotNull } from 'drizzle-orm'
import { cities } from '@/data/cities'
import { blogPosts } from '@/data/blog-posts'
import { db } from '@/lib/crm/db'
import { properties } from '@/lib/crm/schema'
import { CONTENT_UPDATED, englishCityUpdated } from '@/lib/seo-utils'
import { DATACENTER_PATHS, DATACENTER_UPDATED } from '@/data/datacenter'
import { RELOCATION_PATHS, RELOCATION_UPDATED } from '@/data/relocation'
import { CORPORATE_APARTMENT_PATHS, CORPORATE_APARTMENT_UPDATED } from '@/data/corporate-apartments'
import { websiteStatusWhere } from '@/lib/crm/website-status-query'

// Vid förfrågan, inte vid bygge: bygget når inte Turso → boenden saknades alltid.
// Sitemap-anrop är sällsynta (crawlers), så SSR-kostnaden är noll i praktiken.
export const dynamic = 'force-dynamic'

const BASE = 'https://www.stayonsite.se'
// The curated blog indexes were materially updated on this date.
const BLOG_INDEX_UPDATED = '2026-10-27'
const latestPostDate = (posts: typeof blogPosts) => posts.reduce(
  (latest, post) => {
    const updated = post.updatedDate || post.publishedDate
    return updated > latest ? updated : latest
  },
  BLOG_INDEX_UPDATED,
)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Stabilt innehållsdatum istället för byggdatum (today vid varje deploy ger
  // missvisande lastmod). Blogg/boenden använder sina egna riktiga datum nedan.
  const today = CONTENT_UPDATED

  const staticPages: MetadataRoute.Sitemap = [
    ...Object.values(DATACENTER_PATHS).map((path) => ({
      url: `${BASE}${path}`,
      lastModified: DATACENTER_UPDATED,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(DATACENTER_PATHS).map(([lang, localizedPath]) => [lang, `${BASE}${localizedPath}`]),
        ),
      },
    })),
    ...Object.values(CORPORATE_APARTMENT_PATHS).map((path) => ({
      url: `${BASE}${path}`,
      lastModified: CORPORATE_APARTMENT_UPDATED,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(CORPORATE_APARTMENT_PATHS).map(([lang, localizedPath]) => [lang, `${BASE}${localizedPath}`]),
        ),
      },
    })),
    ...Object.values(RELOCATION_PATHS).map((path) => ({
      url: `${BASE}${path}`,
      lastModified: RELOCATION_UPDATED,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(RELOCATION_PATHS).map(([lang, localizedPath]) => [lang, `${BASE}${localizedPath}`]),
        ),
      },
    })),
    {
      url: `${BASE}/`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${BASE}/for-husagare`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE}/for-foretag`,
      lastModified: '2026-12-12',
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE}/projektboende`,
      lastModified: '2026-12-12',
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${BASE}/om-oss`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE}/kontakt`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE}/press`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE}/blogg/redaktionella-riktlinjer`,
      lastModified: '2026-09-06',
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${BASE}/boenden`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE}/en/corporate-housing-sweden`,
      lastModified: '2026-12-14',
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE}/en/about`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE}/pl/zakwaterowanie-firmowe`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ]

  const blogPages: MetadataRoute.Sitemap = [
    {
      url: `${BASE}/blogg`,
      lastModified: latestPostDate(blogPosts),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE}/en/blog`,
      lastModified: latestPostDate(blogPosts.filter((post) => post.en)),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    ...blogPosts.map((post) => ({
      url: `${BASE}/blogg/${post.slug}`,
      lastModified: post.updatedDate || post.publishedDate,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      ...(post.en
        ? {
            alternates: {
              languages: {
                sv: `${BASE}/blogg/${post.slug}`,
                en: `${BASE}/en/blog/${post.en.slug}`,
              },
            },
          }
        : {}),
    })),
    ...blogPosts
      .filter((post) => post.en)
      .map((post) => ({
        url: `${BASE}/en/blog/${post.en!.slug}`,
        lastModified: post.updatedDate || post.publishedDate,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
        alternates: {
          languages: {
            sv: `${BASE}/blogg/${post.slug}`,
            en: `${BASE}/en/blog/${post.en!.slug}`,
          },
        },
      })),
  ]

  const cityPages: MetadataRoute.Sitemap = cities.flatMap((city) => {
    const cityUpdated = city.pageContent?.updatedAt ?? today
    const svUpdated = ['boden', 'lulea', 'gavle', 'sandviken', 'oskarshamn', 'umea', 'saffle',
      'gallivare', 'skelleftea', 'osthammar', 'varberg'].includes(city.slug)
      ? [cityUpdated, '2026-12-12'].sort()[1] : cityUpdated
    const sv = `${BASE}/stad/${city.slug}`
    const en = `${BASE}/en/corporate-housing/${city.slug}`
    const pl = `${BASE}/pl/zakwaterowanie/${city.slug}`

    return [
      {
        url: sv,
        lastModified: svUpdated,
        changeFrequency: 'monthly' as const,
        priority: 0.9,
        alternates: {
          languages: { sv, en, pl },
        },
      },
      {
        url: en,
        lastModified: englishCityUpdated(city),
        changeFrequency: 'monthly' as const,
        priority: 0.8,
        alternates: {
          languages: { sv, en, pl },
        },
      },
      {
        url: pl,
        lastModified: cityUpdated,
        changeFrequency: 'monthly' as const,
        priority: 0.8,
        alternates: {
          languages: { sv, en, pl },
        },
      },
    ]
  })

  const homeownerCityPages: MetadataRoute.Sitemap = cities.map((city) => ({
    url: `${BASE}/for-husagare/${city.slug}`,
    lastModified: today,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }))

  // Publicerade boenden med slug — hämtas VID FÖRFRÅGAN (force-dynamic
  // nedan): Vercel-bygget når inte Turso, så byggtids-snapshotten blev alltid tom.
  // try/catch så att ett DB-fel aldrig kraschar sitemapen.
  let boendePages: MetadataRoute.Sitemap = []
  try {
    const rows = await db
      .select({ id: properties.id, slug: properties.slug, updatedAt: properties.updatedAt })
      .from(properties)
      .where(and(eq(properties.published, true), websiteStatusWhere(), isNotNull(properties.slug)))
    const approved = await approvedPropertyIds(rows.map((r) => r.id), new Map(rows.map((r) => [r.id, r.updatedAt])));
    boendePages = rows.filter((r) => approved.has(r.id)).map((r) => ({
      url: `${BASE}/boenden/${r.slug}`,
      lastModified: (r.updatedAt ?? today).slice(0, 10),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))
  } catch {
    boendePages = []
  }

  return [...staticPages, ...blogPages, ...cityPages, ...homeownerCityPages, ...boendePages]
}

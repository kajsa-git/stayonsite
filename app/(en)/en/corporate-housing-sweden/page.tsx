import { buildMetadata } from '@/lib/metadata'
import { translations } from '@/data/translations'
import Index from '@/views/Index'

export const metadata = buildMetadata({
  title: translations.en['seo.home.title'],
  description: translations.en['seo.home.description'],
  canonical: 'https://www.stayonsite.se/en/corporate-housing-sweden',
  hreflangs: [
    { lang: 'sv', href: 'https://www.stayonsite.se/' },
    { lang: 'en', href: 'https://www.stayonsite.se/en/corporate-housing-sweden' },
    { lang: 'pl', href: 'https://www.stayonsite.se/pl/zakwaterowanie-firmowe' },
    { lang: 'x-default', href: 'https://www.stayonsite.se/' },
  ],
  locale: 'en',
})

export default function Page() {
  return <Index />
}

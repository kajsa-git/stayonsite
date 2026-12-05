import { buildMetadata } from '@/lib/metadata'
import Kontakt from '@/views/Kontakt'

export const metadata = buildMetadata({
  title: 'Kontakta StayOnSite – svar oftast inom ett par timmar',
  description: 'Kontakta StayOnSite för personalboende och företagsbostäder i hela Sverige. Ring, mejla eller fyll i formuläret - vi återkommer oftast inom ett par timmar.',
  canonical: 'https://www.stayonsite.se/kontakt',
  hreflangs: [
    { lang: 'sv', href: 'https://www.stayonsite.se/kontakt' },
  ],
  locale: 'sv',
})

export default function Page() {
  return <Kontakt />
}

import { buildMetadata } from '@/lib/metadata'
import ForForetag from '@/views/ForForetag'

export const metadata = buildMetadata({
  title: 'Företagsbostäder – möblerade hus och lägenheter | StayOnSite',
  description: 'Hyr möblerade hus och lägenheter för arbetslag från tre månader. Se exempel med 3–8 sovrum och be om pris för era datum och er arbetsplats.',
  canonical: 'https://www.stayonsite.se/for-foretag',
  hreflangs: [
    { lang: 'sv', href: 'https://www.stayonsite.se/for-foretag' },
    { lang: 'x-default', href: 'https://www.stayonsite.se/for-foretag' },
  ],
  locale: 'sv',
})

export default function Page() {
  return <ForForetag />
}

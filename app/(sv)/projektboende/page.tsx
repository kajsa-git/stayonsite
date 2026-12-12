import { buildMetadata } from '@/lib/metadata'
import Projektboende from '@/views/Projektboende'

export const metadata = buildMetadata({
  title: 'Projektboende för arbetslag – från tre månader | StayOnSite',
  description: 'Behöver ni projektboende för bygg, industri eller montage? Se hur vi ordnade 20 bäddar vid OKG och sex till när laget växte. Begär offert för era etapper.',
  canonical: 'https://www.stayonsite.se/projektboende',
  hreflangs: [
    { lang: 'sv', href: 'https://www.stayonsite.se/projektboende' },
    { lang: 'x-default', href: 'https://www.stayonsite.se/projektboende' },
  ],
  locale: 'sv',
})

export default function Page() {
  return <Projektboende />
}

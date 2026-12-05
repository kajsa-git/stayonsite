import { RELOCATION_IMAGE, RELOCATION_PATHS, relocationCopy, type RelocationLocale } from '@/data/relocation';
import { COMPANY_FACTS } from '@/data/constants';
import { buildMetadata } from '@/lib/metadata';

export function relocationMetadata(locale: RelocationLocale) {
  const copy = relocationCopy[locale];
  return buildMetadata({
    title: copy.metaTitle,
    description: copy.metaDescription,
    canonical: `${COMPANY_FACTS.url}${RELOCATION_PATHS[locale]}`,
    locale,
    ogImage: `${COMPANY_FACTS.url}${RELOCATION_IMAGE.src}`,
    hreflangs: Object.entries(RELOCATION_PATHS).map(([lang, path]) => ({
      lang,
      href: `${COMPANY_FACTS.url}${path}`,
    })),
  });
}

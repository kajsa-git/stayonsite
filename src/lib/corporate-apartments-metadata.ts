import { CORPORATE_APARTMENT_PATHS, corporateApartmentCopy, type CorporateApartmentLocale } from '@/data/corporate-apartments';
import { COMPANY_FACTS } from '@/data/constants';
import { buildMetadata } from '@/lib/metadata';

export function corporateApartmentMetadata(locale: CorporateApartmentLocale) {
  const copy = corporateApartmentCopy[locale];
  return buildMetadata({
    title: copy.metaTitle,
    description: copy.metaDescription,
    canonical: `${COMPANY_FACTS.url}${CORPORATE_APARTMENT_PATHS[locale]}`,
    locale,
    hreflangs: Object.entries(CORPORATE_APARTMENT_PATHS).map(([lang, path]) => ({
      lang,
      href: `${COMPANY_FACTS.url}${path}`,
    })),
  });
}

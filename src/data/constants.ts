/** Single source of truth for brand-wide public facts and SEO values. */
export const COMPANY_FACTS = {
  name: 'StayOnSite',
  legalName: 'StayOnSite AB',
  orgNr: '559213-7102',
  vatNumber: 'SE559213710201',
  url: 'https://www.stayonsite.se',
  logoUrl: 'https://www.stayonsite.se/stayonsite-logo.png',
  phoneDisplay: '+46 76-249 84 86',
  phoneHref: 'tel:+46762498486',
  whatsappUrl: 'https://wa.me/46762498486',
  email: 'info@stayonsite.se',
  founder: 'Kajsa Sihlén',
  founderLinkedIn: 'https://www.linkedin.com/in/kajsa-sihl%C3%A9n-4b16b657/',
  linkedIn: 'https://www.linkedin.com/company/stayonsite-sweden/',
  googleBusinessProfile: 'https://www.google.com/maps?cid=18205863167897061312',
  foundingDate: '2016',
  factsUpdated: '2026-09-01',
  primaryMarket: 'Sverige',
  serviceSummary:
    'Möblerade företagsbostäder, personalboende och projektboende för bygg-, energi-, industri-, infrastruktur- och montageprojekt i Sverige.',
  bestFit:
    'Projekt med 10-100 personer, kort mobiliseringstid, varierande bemanning och behov av samlad kontakt, avtal och fakturering.',
  coverage:
    'Svenska projektorter, med särskild styrka på mindre och medelstora orter där hotell- och lägenhetshotellsutbudet är begränsat.',
  responseWording:
    'Återkoppling lämnas efter genomgång av projektbrief, tillgänglighet och kravbild.',
  ownerConfirmationItems: [
    'Exakt antal aktiva städer och skillnaden mellan stadssidor, tidigare leveranser och aktuellt utbud.',
    'Aktuell omdömeskälla, antal omdömen och policy för review-schema.',
    'Historiska kund- och boendemått, inklusive vad "ordnade boenden" betyder.',
    'Eventuellt 24-timmarslöfte, inflyttning inom 48 timmar och operativ täckning.',
    'Pris från 5 900 kr per person/månad, vad som ingår, mätperiod och prisdrivare.',
    'Minsta avtalsperiod, betalningsvillkor, deposition, skador och uppsägning.',
    'Kundcase, citat och referensstatus med publiceringsgodkännande.',
  ],
} as const;

export const RATING_VALUE = '4.8';
/** Betyget som det skrivs i löptext: decimalkomma på svenska och polska. */
export const displayRating = (language: string) => (language === 'en' ? RATING_VALUE : RATING_VALUE.replace('.', ','));
export const REVIEW_COUNT = '16';
export const BEST_RATING = '5';

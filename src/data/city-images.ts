// Miljöbilder per ort (public/images/homeowner-cities/<slug>.webp), 1376×768.
// Används på husägarsidorna, i stadssidornas hero och i bildkorten på startsidan.
// Orter som saknar bild faller tillbaka på den neutrala hero-bilden.
const CITY_IMAGE_SLUGS = new Set([
  'boden', 'borlange', 'eskilstuna', 'falun', 'gallivare', 'gavle', 'goteborg', 'halmstad',
  'helsingborg', 'horndal', 'jonkoping', 'kalmar', 'karlskoga', 'karlstad', 'kiruna', 'linkoping',
  'ludvika', 'lulea', 'lund', 'malmo', 'monsteras', 'motala', 'norrkoping', 'norrtalje',
  'nykoping', 'orebro', 'ornskoldsvik', 'oskarshamn', 'ostersund', 'saffle', 'sandviken',
  'skelleftea', 'stockholm', 'umea', 'uppsala', 'vaggeryd', 'vasteras', 'vastervik', 'vaxjo',
  'vingaker',
]);

export function cityImage(slug: string): string | null {
  return CITY_IMAGE_SLUGS.has(slug) ? `/images/homeowner-cities/${slug}.webp` : null;
}

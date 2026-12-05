// Fotobilder per ort (public/images/homeowner-cities/<slug>.webp), 1376×768.
// Används på husägarsidorna, i stadssidornas hero och i bildkorten på startsidan.
// Orter som saknar bild (t.ex. Horndal) faller tillbaka på den neutrala hero-bilden.
const CITY_IMAGE_SLUGS = new Set([
  'boden', 'eskilstuna', 'falun', 'gallivare', 'gavle', 'goteborg', 'halmstad', 'helsingborg',
  'jonkoping', 'karlstad', 'kiruna', 'linkoping', 'ludvika', 'lulea', 'lund', 'malmo',
  'monsteras', 'motala', 'norrkoping', 'nykoping', 'orebro', 'ornskoldsvik', 'oskarshamn',
  'ostersund', 'saffle', 'skelleftea', 'stockholm', 'umea', 'uppsala', 'vasteras',
  'vastervik', 'vingaker',
]);

export function cityImage(slug: string): string | null {
  return CITY_IMAGE_SLUGS.has(slug) ? `/images/homeowner-cities/${slug}.webp` : null;
}

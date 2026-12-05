import briefs from './city-image-briefs.json';

// Befintliga bilder från före införandet av lokala motivreferenser.
// Nya orter registreras i city-image-briefs.json.
const existingImages = new Set([
  'boden', 'borlange', 'eskilstuna', 'falun', 'gallivare', 'gavle', 'goteborg', 'halmstad',
  'helsingborg', 'horndal', 'jonkoping', 'kalmar', 'karlskoga', 'karlstad', 'kiruna', 'linkoping',
  'ludvika', 'lulea', 'lund', 'malmo', 'monsteras', 'motala', 'norrkoping', 'norrtalje',
  'nykoping', 'orebro', 'ornskoldsvik', 'oskarshamn', 'ostersund', 'saffle', 'sandviken',
  'skelleftea', 'stockholm', 'umea', 'uppsala', 'vaggeryd', 'vasteras', 'vastervik', 'vaxjo',
  'vingaker',
]);

export function cityImage(slug: string): string | null {
  return existingImages.has(slug) || Object.hasOwn(briefs, slug)
    ? `/images/homeowner-cities/${slug}.webp`
    : null;
}

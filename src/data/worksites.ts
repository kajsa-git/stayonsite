// Arbetsplatser som publika boenden visar ungefärlig restid till ("ca 25 min till …").
// Koordinaterna pekar på anläggningen (OSM/Nominatim, kontrollerade 2026-12-05).
// Där anläggningens läge inte gick att belägga anges orten i stället för arbetsplatsen,
// t.ex. Horndal tills Googles datacentertomt finns i kartdata.
// Restiderna räknas av scripts/compute-travel-times.ts → src/data/property-travel.json.

export interface Worksite {
  id: string;
  /** Visas efter "till", t.ex. "ca 12 min till Hitachi Energy Ludvika". */
  label: string;
  lat: number;
  lng: number;
  /** Stadssidan arbetsplatsen hör till. Boenden på den sidan mäts bara mot dess arbetsplatser. */
  city?: string;
}

export const WORKSITES: Worksite[] = [
  { id: 'horndal', label: 'Horndal', lat: 60.2914, lng: 16.4022, city: 'horndal' },
  { id: 'outokumpu-avesta', label: 'Outokumpu Avesta', lat: 60.1481, lng: 16.1746, city: 'horndal' },
  { id: 'hitachi-ludvika', label: 'Hitachi Energy Ludvika', lat: 60.142, lng: 15.1748, city: 'ludvika' },
  { id: 'ssab-borlange', label: 'SSAB Borlänge', lat: 60.4895, lng: 15.4477, city: 'borlange' },
  { id: 'okg', label: 'OKG Simpevarp', lat: 57.4146, lng: 16.67, city: 'oskarshamn' },
  { id: 'sodra-monsteras', label: 'Södra Cell Mönsterås', lat: 57.0934, lng: 16.5477, city: 'monsteras' },
  { id: 'stegra-boden', label: 'Stegra Boden', lat: 65.8084, lng: 21.7957, city: 'boden' },
  { id: 'ssab-lulea', label: 'SSAB Luleå', lat: 65.5586, lng: 22.2292, city: 'lulea' },
  { id: 'gavle-hamn', label: 'Gävle hamn', lat: 60.6922, lng: 17.2103, city: 'gavle' },
  { id: 'microsoft-gavle', label: 'Microsofts datacenter i Gävle', lat: 60.6283, lng: 17.1368, city: 'gavle' },
  { id: 'lkab-kiruna', label: 'LKAB Kiruna', lat: 67.8508, lng: 20.1977, city: 'kiruna' },
  { id: 'aitik', label: 'Aitik', lat: 67.0658, lng: 20.8639, city: 'gallivare' },
  { id: 'malmberget', label: 'Malmberget', lat: 67.1761, lng: 20.6589, city: 'gallivare' },
  { id: 'domsjo', label: 'Domsjö Fabriker', lat: 63.2708, lng: 18.7035, city: 'ornskoldsvik' },
  { id: 'nus-umea', label: 'Norrlands universitetssjukhus', lat: 63.8172, lng: 20.2996, city: 'umea' },
  { id: 'ess-lund', label: 'ESS Lund', lat: 55.7369, lng: 13.251, city: 'lund' },
  { id: 'forsmark', label: 'Forsmark', lat: 60.4038, lng: 18.1686, city: 'osthammar' },
  { id: 'ringhals', label: 'Ringhals', lat: 57.2553, lng: 12.0861, city: 'varberg' },
  { id: 'skavsta', label: 'Skavsta flygplats', lat: 58.7925, lng: 16.914, city: 'nykoping' },
  { id: 'hitachi-vasteras', label: 'Hitachi Energy Västerås', lat: 59.6387, lng: 16.5898, city: 'vasteras' },
  { id: 'kraftvarme-vasteras', label: 'Kraftvärmeverket Västerås', lat: 59.5862, lng: 16.5137, city: 'vasteras' },
  { id: 'volvo-eskilstuna', label: 'Volvo CE Eskilstuna', lat: 59.4092, lng: 16.4279, city: 'eskilstuna' },
  // Nya stadssidor 2026-12-05 – koordinater från OSM/Nominatim (anläggningen, inte orten).
  { id: 'kvarnsveden-datacenter', label: 'datacenterbygget i Kvarnsveden', lat: 60.5217, lng: 15.422, city: 'borlange' },
  { id: 'lanssjukhuset-kalmar', label: 'Länssjukhuset Kalmar', lat: 56.6588, lng: 16.3296, city: 'kalmar' },
  { id: 'kalmar-hamn-tjarhovet', label: 'Kalmar hamn, Tjärhovet', lat: 56.6579, lng: 16.3734, city: 'kalmar' },
  { id: 'saab-bofors-industriomrade', label: 'Saab, Bofors industriområde', lat: 59.3265, lng: 14.5413, city: 'karlskoga' },
  { id: 'kapellskar-hamn', label: 'Kapellskärs hamn', lat: 59.7207, lng: 19.0615, city: 'norrtalje' },
  { id: 'hallsta-pappersbruk', label: 'Hallsta pappersbruk', lat: 60.062, lng: 18.5938, city: 'norrtalje' },
  { id: 'norrtalje-sjukhus', label: 'Norrtälje sjukhus', lat: 59.7579, lng: 18.6899, city: 'norrtalje' },
  { id: 'sandvikens-industripark', label: 'Sandvikens industripark', lat: 60.6135, lng: 16.7851, city: 'sandviken' },
  { id: 'microsoft-tuna', label: 'Microsofts datacenter i Tuna', lat: 60.6354, lng: 16.7408, city: 'sandviken' },
  { id: 'kinnarps-skillingaryd', label: 'Kinnarps i Skillingaryd', lat: 57.451, lng: 14.0954, city: 'vaggeryd' },
  { id: 'volvo-ce-braas', label: 'Volvo CE i Braås', lat: 57.0537, lng: 15.0234, city: 'vaxjo' },
  { id: 'backaslov', label: 'Bäckaslöv', lat: 56.874, lng: 14.7726, city: 'vaxjo' },
];

/**
 * Längsta restid som visas publikt. Boenden som hör till en stadssida mäts mot stadens
 * egna arbetsplatser (t.ex. Oskarshamn → OKG) och får något längre tid; övriga boenden
 * visar bara närmaste arbetsplats om den ligger nära. Längre än så säljer inte boendet.
 */
export const MAX_CITY_TRAVEL_MINUTES = 40;
export const MAX_NEARBY_TRAVEL_MINUTES = 30;

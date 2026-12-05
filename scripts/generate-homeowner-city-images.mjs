#!/usr/bin/env node

/**
 * Generate city-specific hero images for homeowner pages via nanobanana.
 * Usage: GEMINI_API_KEY=... node scripts/generate-homeowner-city-images.mjs
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { prepareCityImages, saveCityImage } from './prepare-city-images.mjs';

const OUTPUT_DIR = path.resolve('public/images/homeowner-cities');

// Original image prompts, kept for regenerating the earlier images.
const cities = [
  { slug: 'stockholm', prompt: 'Stockholm archipelago, waterfront residential area with traditional Swedish buildings, Gamla Stan visible in distance' },
  { slug: 'goteborg', prompt: 'Gothenburg residential neighborhood, typical Swedish row houses near harbor, west coast atmosphere' },
  { slug: 'malmo', prompt: 'Malmö residential area, Turning Torso visible in background, Öresund bridge, flat Skåne landscape' },
  { slug: 'uppsala', prompt: 'Uppsala residential area, Uppsala cathedral spires visible in background, university town atmosphere' },
  { slug: 'vasteras', prompt: 'Västerås lakeside residential area, Lake Mälaren, traditional Swedish houses' },
  { slug: 'orebro', prompt: 'Örebro residential neighborhood, Örebro castle visible in distance, flat central Sweden landscape' },
  { slug: 'linkoping', prompt: 'Linköping residential area, Östergötland plains, typical Swedish suburban homes' },
  { slug: 'helsingborg', prompt: 'Helsingborg residential area, view towards Öresund strait, coastal Swedish town' },
  { slug: 'jonkoping', prompt: 'Jönköping lakeside residential area, Lake Vättern, Småland forests in background' },
  { slug: 'norrkoping', prompt: 'Norrköping residential neighborhood, industrial heritage buildings, Motala ström river' },
  { slug: 'gavle', prompt: 'Gävle residential area, traditional wooden houses, Norrland coastal town' },
  { slug: 'boden', prompt: 'Boden northern Sweden residential area, pine forests, snow-dusted landscape, military town heritage' },
  { slug: 'saffle', prompt: 'Säffle small Swedish town, Lake Vänern nearby, Värmland countryside, cozy wooden houses' },
  { slug: 'vingaker', prompt: 'Vingåker small Sörmland town, rural Swedish landscape, traditional red wooden houses' },
  { slug: 'vastervik', prompt: 'Västervik coastal residential area, Baltic Sea archipelago, charming seaside town' },
  { slug: 'motala', prompt: 'Motala residential area, Lake Vättern shoreline, Göta kanal heritage' },
  { slug: 'lulea', prompt: 'Luleå northern Sweden residential area, Bothnian Bay, arctic landscape, colorful wooden houses' },
  { slug: 'oskarshamn', prompt: 'Oskarshamn coastal residential area, Småland coast, harbor town atmosphere' },
  { slug: 'monsteras', prompt: 'Mönsterås small coastal town, Småland, industrial harbor, traditional Swedish neighborhood' },
  { slug: 'umea', prompt: 'Umeå residential area, birch trees lining streets, university town in northern Sweden' },
  { slug: 'skelleftea', prompt: 'Skellefteå northern Sweden residential area, Skellefte river, Northvolt battery factory area' },
  { slug: 'karlstad', prompt: 'Karlstad residential area, Klarälven river delta, Värmland, sunny Swedish town' },
  { slug: 'ostersund', prompt: 'Östersund residential area, Lake Storsjön, Jämtland mountains in background, winter atmosphere' },
  { slug: 'eskilstuna', prompt: 'Eskilstuna residential neighborhood, Eskilstunaån river, Sörmland industrial town' },
  { slug: 'lund', prompt: 'Lund residential area, university town, Lund cathedral visible, Skåne brick architecture' },
  { slug: 'kiruna', prompt: 'Kiruna arctic residential area, midnight sun atmosphere, mountain landscape, colorful houses' },
  { slug: 'gallivare', prompt: 'Gällivare northern mining town, Lapland landscape, pine forests, small Swedish community' },
  { slug: 'halmstad', prompt: 'Halmstad coastal residential area, Halland beaches, west coast Swedish town' },
  { slug: 'falun', prompt: 'Falun residential area, Dalarna red-painted wooden houses, copper mine heritage town' },
  { slug: 'ludvika', prompt: 'Ludvika small Dalarna town, lakes and forests, industrial heritage, traditional houses' },
  { slug: 'nykoping', prompt: 'Nyköping residential area, Sörmland coast, Nyköpingshus castle area, charming town' },
  { slug: 'ornskoldsvik', prompt: 'Örnsköldsvik residential area, Ångermanland coast, High Coast landscape, northern town' },
];

const briefs = JSON.parse(await readFile(new URL('../src/data/city-image-briefs.json', import.meta.url), 'utf8'));
const prompts = new Map(cities.map(city => [city.slug, city.prompt]));
for (const [slug, brief] of Object.entries(briefs)) {
  prompts.set(slug, brief.motif);
}

for (const [slug, motif] of prompts) {
  const target = path.join(OUTPUT_DIR, slug + '.webp');
  if (existsSync(target)) continue;
  const brief = briefs[slug];
  if (brief?.imageUrl) {
    await prepareCityImages({ [slug]: brief });
    continue;
  }
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(`För ${slug}: skapa bilden med ImageGen eller ange GEMINI_API_KEY för bildgeneratorn.`);
  }
  const prompt = `Photorealistic neighbourhood illustration for ${slug}, Sweden. Show this identifiable local place and viewpoint: ${motif}. Preserve its distinctive shape and surroundings in a central mobile crop. Natural light, no lettering or logos.`;
  const dir = await mkdtemp(path.join(tmpdir(), 'stayonsite-city-'));
  try {
    execFileSync('pnpm', ['dlx', '@giorgioliapakis/nanobanana@1.0.0', 'generate', prompt, '-o', dir, '--aspect', '16:9'], { timeout: 180000, stdio: 'inherit' });
    const files = (await readdir(dir)).filter(name => /\.(png|jpe?g|webp)$/i.test(name));
    if (files.length !== 1) throw new Error(`Förväntade en genererad bild för ${slug}, fick ${files.length}.`);
    const source = path.join(dir, files[0]);
    if (brief) {
      await prepareCityImages({ [slug]: brief }, { slug, input: source });
    } else {
      await saveCityImage(source, target);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

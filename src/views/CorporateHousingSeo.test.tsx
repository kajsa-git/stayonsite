import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { cities } from '@/data/cities';
import Home, { metadata } from '../../app/(en)/en/corporate-housing-sweden/page';
import { generateMetadata } from '../../app/(en)/en/corporate-housing/[citySlug]/page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/corporate-housing-sweden',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/lib/crm/city-listings-cached', () => ({ getCityListingsCached: async () => [] }));
vi.mock('@/components/Header', () => ({ default: () => null }));
vi.mock('@/components/HeroIntentForm', () => ({ default: () => null }));
vi.mock('@/components/References', () => ({ default: () => null }));

it('renders the English corporate housing service, FAQs and city links in the initial HTML', () => {
  const page = document.createElement('div');
  // The jsdom window makes Radix select useLayoutEffect even in this server render.
  const log = console.error;
  const spy = vi.spyOn(console, 'error').mockImplementation((message, ...args) => {
    if (typeof message === 'string' && message.includes('useLayoutEffect does nothing on the server')) return;
    log(message, ...args);
  });
  try {
    page.innerHTML = renderToStaticMarkup(<LanguageProvider><Home /></LanguageProvider>);
  } finally {
    spy.mockRestore();
  }
  const url = 'https://www.stayonsite.se/en/corporate-housing-sweden';
  expect(metadata.title).toMatch(/^Corporate Housing in Sweden/);
  expect(metadata.alternates?.canonical).toBe(url);
  expect(metadata.robots).toMatchObject({ index: true, follow: true });
  expect(page.querySelectorAll('h1')).toHaveLength(1);
  expect(page.querySelector('h1')?.textContent).toBe('Corporate housing in Sweden');

  const schemas = [...page.querySelectorAll('script[type="application/ld+json"]')].map(
    (script) => JSON.parse(script.textContent!),
  );
  expect(schemas.find((item) => item['@type'] === 'Service')).toMatchObject({
    name: page.querySelector('h1')?.textContent, url,
    provider: { '@id': 'https://www.stayonsite.se/#organization' },
  });
  const faq = schemas.find((item) => item['@type'] === 'FAQPage');
  expect(faq.inLanguage).toBe('en');
  const questions = page.querySelectorAll('#faq button');
  const answers = page.querySelectorAll('#faq [role="region"]');
  expect(questions).toHaveLength(5);
  expect(faq.mainEntity).toHaveLength(questions.length);
  for (const [index, question] of faq.mainEntity.entries()) {
    expect(questions[index].textContent).toBe(question.name);
    expect(answers[index].textContent).toBe(question.acceptedAnswer.text);
  }
  const links = new Set([...page.querySelectorAll('#cities a')].map((link) => link.getAttribute('href')));
  for (const city of cities) expect(links.has('/en/corporate-housing/' + city.slug)).toBe(true);
  for (const id of ['cities', 'inquiry', 'boendeexempel']) {
    expect(page.querySelector(`footer a[href="/en/corporate-housing-sweden#${id}"]`)).not.toBeNull();
    expect(page.querySelector('#' + id)).not.toBeNull();
  }
});

it.each(['boden', 'lulea', 'oskarshamn', 'saffle', 'stockholm'])('keeps a local title and canonical for %s', async (citySlug) => {
  const data = await generateMetadata({ params: Promise.resolve({ citySlug }) });
  const city = cities.find((entry) => entry.slug === citySlug)!;
  expect(data.title).toContain('Corporate Housing in ' + city.name);
  expect(data.description).toContain(city.name);
  expect(data.alternates?.canonical).toBe('https://www.stayonsite.se/en/corporate-housing/' + citySlug);
  expect(data.description).not.toMatch(/(\.\.\.|…)$/);
});

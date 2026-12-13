import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { Boenden } from './Boenden';

vi.mock('next/navigation', () => ({ usePathname: () => '/boenden' }));
vi.mock('@/components/Header', () => ({ default: () => null }));
vi.mock('@/components/Footer', () => ({ default: () => null }));
vi.mock('@/components/HeroIntentForm', () => ({ default: () => <section id="hero-inquiry" /> }));

function listing(id: string, city: string | null, beds: number | null, postalCode: string | null = null) {
  return {
    id, slug: id, name: `Boende ${id}`, city, beds, postalCode, bedrooms: null,
    squareMeters: null, furnished: false, garage: false, broadband: false,
    kitchen: false, egetBoende: false, parkingSpaces: null,
    publicDescription: null, publicDescriptionEn: null, publicDescriptionPl: null,
    imageUrls: [],
  };
}

const inventory = [
  ...Array.from({ length: 14 }, (_, i) => listing(`boden-${i}`, i === 0 ? 'BODEN' : 'Boden', 8, '961 40')),
  listing('gavle', 'Gävle', 6, '804 34'),
  listing('gavle-unknown', 'Gävle', null, '80433'),
  listing('lulea', 'Luleå', 2, '973 41'),
  listing('unknown-location', null, null),
];
const fetchMock = vi.fn();
const submit = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }));
vi.mock('@/lib/contact-form', () => ({ submitContactForm: submit }));
vi.mock('@/hooks/use-utm-capture', () => ({ useUtmCapture: () => ({}) }));
vi.mock('@/lib/gtag', () => ({
  trackFormStart: vi.fn(), trackFormSubmit: vi.fn(), trackFormPhoneError: vi.fn(),
  trackEmailClick: vi.fn(), trackPhoneClick: vi.fn(), trackSmsClick: vi.fn(),
}));

function renderListings() {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0, shouldRetryOnError: false }}>
      <LanguageProvider>
        <Boenden listingLinks={[{ slug: 'directory-only', name: 'Alla orters boenden', city: 'Säffle' }]} />
      </LanguageProvider>
    </SWRConfig>,
  );
}

const search = () => screen.getByRole('searchbox', { name: 'Sök ort, postnummer eller boende' });
const cards = () => screen.queryAllByRole('heading', { level: 3, name: /^Boende / });
const setSearch = (value: string) => fireEvent.change(search(), { target: { value } });

beforeEach(() => {
  submit.mockClear();
  fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => inventory });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('public accommodation search', () => {
  it('searches the entire inventory beyond the first page, ignoring case and accents', async () => {
    renderListings();
    await screen.findByRole('heading', { name: 'Boende boden-0' });
    expect(cards()).toHaveLength(12);
    setSearch('  GAVLE  ');
    expect(cards().map(card => card.textContent)).toEqual(['Boende gavle', 'Boende gavle-unknown']);
    setSearch('LULEA');
    expect(cards().map(card => card.textContent)).toEqual(['Boende lulea']);
  });

  it('accepts postal codes with or without spaces and also searches property names', async () => {
    renderListings();
    await screen.findByRole('heading', { name: 'Boende boden-0' });
    setSearch('80434');
    expect(cards().map(card => card.textContent)).toEqual(['Boende gavle']);
    setSearch('804 33');
    expect(cards().map(card => card.textContent)).toEqual(['Boende gavle-unknown']);
    setSearch('unknown-location');
    expect(cards().map(card => card.textContent)).toEqual(['Boende unknown-location']);
  });

  it('opens the selected home’s inquiry with its own link and retains the search after closing', async () => {
    renderListings();
    await screen.findByRole('heading', { name: 'Boende boden-0' });
    setSearch('Gavle');
    fireEvent.click(screen.getAllByRole('button', { name: 'Jag är intresserad' })[1]);
    const dialog = within(await screen.findByRole('dialog', { name: 'Boende gavle-unknown' }));
    expect(dialog.getByRole('link', { name: 'Mejla' })).toHaveAttribute('href', expect.stringContaining('gavle-unknown'));
    expect(submit).not.toHaveBeenCalled();
    fireEvent.change(dialog.getByLabelText('Antal personer *'), { target: { value: '5' } });
    fireEvent.change(dialog.getByLabelText('E-post *'), { target: { value: 'test@example.com' } });
    fireEvent.change(dialog.getByLabelText('Telefon *'), { target: { value: '0701234567' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Skicka förfrågan' }));
    expect(await dialog.findByRole('status')).toHaveTextContent('Tack!');
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({
      source: 'property-inquiry',
      fields: expect.objectContaining({ ort: 'Gävle', objekt: 'Boende gavle-unknown (stayonsite.se/boenden/gavle-unknown)' }),
    }));
    fireEvent.click(dialog.getByRole('button', { name: 'Stäng förfrågan' }));
    expect(search()).toHaveValue('Gavle');
  });

  it('combines capacity with location and excludes unconfirmed capacity', async () => {
    renderListings();
    await screen.findByRole('heading', { name: 'Boende boden-0' });
    setSearch('Gavle');
    fireEvent.change(screen.getByRole('combobox', { name: 'Minst antal bäddar' }), { target: { value: '6' } });
    expect(cards().map(card => card.textContent)).toEqual(['Boende gavle']);
    fireEvent.click(screen.getByRole('button', { name: 'Rensa filter' }));
    expect(search()).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Minst antal bäddar' })).toHaveValue('0');
    expect(cards()).toHaveLength(12);
  });

  it('resets pagination after changing either filter and after clearing the search', async () => {
    renderListings();
    await screen.findByRole('heading', { name: 'Boende boden-0' });
    fireEvent.click(screen.getByRole('button', { name: /Visa fler boenden/ }));
    expect(cards()).toHaveLength(18);
    setSearch('boden');
    expect(cards()).toHaveLength(12);
    fireEvent.click(screen.getByRole('button', { name: /Visa fler boenden/ }));
    expect(cards()).toHaveLength(14);
    fireEvent.change(screen.getByRole('combobox', { name: 'Minst antal bäddar' }), { target: { value: '8' } });
    expect(cards()).toHaveLength(12);
    fireEvent.click(screen.getByRole('button', { name: 'Rensa sökning' }));
    expect(search()).toHaveValue('');
    expect(search()).toHaveFocus();
    expect(cards()).toHaveLength(12);
  });

  it('offers a way forward for no matches and preserves the full SEO directory', async () => {
    renderListings();
    await screen.findByRole('heading', { name: 'Boende boden-0' });
    setSearch('nonexistent-city');
    expect(cards()).toHaveLength(0);
    expect(screen.getByText('Inga boenden matchar din sökning')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Få hjälp att hitta boende' })).toHaveAttribute('href', '#hero-inquiry');
    const directory = screen.getByRole('region', { name: 'Alla boenden per ort' });
    expect(within(directory).getAllByRole('link', { hidden: true })).toHaveLength(inventory.length);
    expect(within(directory).getByRole('link', { name: 'Boende lulea', hidden: true })).toHaveAttribute('href', '/boenden/lulea');
    expect(within(directory).queryByText('Alla orters boenden')).not.toBeInTheDocument();
  });

  it('reports an API error instead of empty inventory and retries without losing the search', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 });
    renderListings();
    const retry = await screen.findByRole('button', { name: 'Försök igen' });
    expect(screen.queryByText('Inga lediga boenden just nu')).not.toBeInTheDocument();
    expect(screen.getByText('Alla orters boenden')).toHaveAttribute('href', '/boenden/directory-only');
    setSearch('Gavle');
    fireEvent.click(retry);
    await screen.findByRole('heading', { name: 'Boende gavle' });
    expect(search()).toHaveValue('Gavle');
    expect(cards()).toHaveLength(2);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});

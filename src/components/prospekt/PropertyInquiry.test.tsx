import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ submit: vi.fn(), trackSubmit: vi.fn(), language: 'sv' as 'sv' | 'en' | 'pl' }));

vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: mocks.language }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/hooks/use-utm-capture', () => ({ useUtmCapture: () => ({}) }));
vi.mock('@/components/MobileStickyFormCTA', () => ({ default: () => null }));
vi.mock('@/lib/gtag', () => ({
  trackFormStart: vi.fn(),
  trackFormSubmit: mocks.trackSubmit,
  trackFormPhoneError: vi.fn(),
  trackPhoneClick: vi.fn(),
  trackEmailClick: vi.fn(),
  trackSmsClick: vi.fn(),
}));
vi.mock('@/lib/contact-form', () => ({ submitContactForm: mocks.submit, getContactFormErrorMessage: () => 'Fel' }));

import { PropertyInquiry } from './PropertyInquiry';

function fill(phone: string) {
  fireEvent.change(screen.getByLabelText('Antal personer *'), { target: { value: '3' } });
  fireEvent.change(screen.getByLabelText('E-post *'), { target: { value: 'arbetsledare@bygg.se' } });
  fireEvent.change(screen.getByLabelText('Telefon *'), { target: { value: phone } });
  fireEvent.submit(screen.getByRole('button', { name: /Skicka förfrågan/ }).closest('form')!);
}

describe('PropertyInquiry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.language = 'sv';
    mocks.submit.mockResolvedValue({ success: true });
  });
  afterEach(cleanup);

  it('skickar förfrågan med boendet angivet och visar ett kvarstående tack', async () => {
    render(<PropertyInquiry name="Lägenhet i Oskarshamn" place="Oskarshamn" slug="lgh-oskarshamn" />);
    fill('070-123 45 67');
    await waitFor(() => expect(mocks.submit).toHaveBeenCalledTimes(1));
    const payload = mocks.submit.mock.calls[0][0];
    expect(payload.formType).toBe('hero-intent');
    expect(payload.source).toBe('property-inquiry');
    expect(payload.fields).toMatchObject({
      ort: 'Oskarshamn',
      antal_personer: '3',
      objekt: 'Lägenhet i Oskarshamn (stayonsite.se/boenden/lgh-oskarshamn)',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Tack!');
    expect(mocks.trackSubmit).toHaveBeenCalled();
  });

  it('stoppar ett ofullständigt nummer och ber om landsnummer', () => {
    render(<PropertyInquiry name="Hus" place="Boden" slug="hus-boden" />);
    fill('123');
    expect(mocks.submit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('+46');
  });

  it('kräver antal personer i siffror', () => {
    render(<PropertyInquiry name="Hus" place="Boden" slug="hus-boden" />);
    fireEvent.change(screen.getByLabelText('Antal personer *'), { target: { value: 'abc' } });
    fireEvent.change(screen.getByLabelText('E-post *'), { target: { value: 'a@b.se' } });
    fireEvent.change(screen.getByLabelText('Telefon *'), { target: { value: '070-123 45 67' } });
    fireEvent.submit(screen.getByRole('button', { name: /Skicka förfrågan/ }).closest('form')!);
    expect(mocks.submit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('antal personer');
  });

  it('visar engelsk text när språket är engelska', () => {
    mocks.language = 'en';
    render(<PropertyInquiry name="House" place="Boden" slug="hus-boden" />);
    expect(screen.getByRole('heading', { name: 'Ask about this home in Boden' })).toBeInTheDocument();
  });
});

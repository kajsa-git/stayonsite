import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  submit: vi.fn(),
  trackStart: vi.fn(),
  trackSubmit: vi.fn(),
  trackPhoneError: vi.fn(),
  trackPhoneClick: vi.fn(),
  trackStep2: vi.fn(),
  trackShortStayGate: vi.fn(),
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'sv',
    t: (key: string) => ({
      'inquiry.title': 'Skicka en förfrågan',
      'heroForm.city': 'Ort',
      'heroForm.cityPlaceholder': 't.ex. Boden',
      'heroForm.people': 'Antal personer',
      'heroForm.peoplePlaceholder': 't.ex. 6',
      'heroForm.email': 'E-post',
      'heroForm.emailPlaceholder': 'namn@foretag.se',
      'heroForm.emailError': 'Ange en giltig e-postadress.',
      'heroForm.phone': 'Telefon',
      'heroForm.phonePlaceholder': '070-123 45 67',
      'heroForm.moveIn': 'Inflytt',
      'heroForm.submit': 'Få boendeförslag',
      'heroForm.success': 'Tack!',
      'companyForm.durationNote': 'Minsta hyrestid 3 månader.',
      'homeowner.form.phoneError': 'Kontrollera numret, till exempel 070-123 45 67 eller +48 123 456 789.',
    } as Record<string, string>)[key] ?? key,
  }),
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/hooks/use-utm-capture', () => ({ useUtmCapture: () => ({}) }));
vi.mock('@/lib/gtag', () => ({
  trackFormStart: mocks.trackStart,
  trackFormSubmit: mocks.trackSubmit,
  trackFormPhoneError: mocks.trackPhoneError,
  trackPhoneClick: mocks.trackPhoneClick,
  trackHeroFormStep2: mocks.trackStep2,
  trackHeroShortStayGate: mocks.trackShortStayGate,
}));
vi.mock('@/lib/contact-form', () => ({
  submitContactForm: mocks.submit,
  getContactFormErrorMessage: () => 'Fel',
}));

import HeroIntentForm from './HeroIntentForm';

describe('HeroIntentForm 2-step qualifying flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.submit.mockResolvedValue({ success: true });
  });
  afterEach(cleanup);

  function completeStep1AndFillStep2(phone: string) {
    render(<HeroIntentForm defaultCity="Luleå" />);
    fireEvent.change(screen.getByLabelText('Antal personer'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: /Fortsätt till kontaktuppgifter/i }));

    fireEvent.change(screen.getByLabelText('Företag'), { target: { value: 'Nordic Montage AB' } });
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/Telefon/), { target: { value: phone } });
    const form = screen.getByRole('button', { name: 'Få boendeförslag' }).closest('form');
    if (!form) throw new Error('Form missing');
    fireEvent.submit(form);
  }

  it('shows an actionable error without sending an incomplete number', () => {
    completeStep1AndFillStep2('070123');
    expect(screen.getByRole('alert')).toHaveTextContent('070-123 45 67');
    expect(screen.getByLabelText(/Telefon/)).toHaveAttribute('aria-invalid', 'true');
    expect(mocks.trackPhoneError).toHaveBeenCalledTimes(1);
    expect(mocks.submit).not.toHaveBeenCalled();
  });

  it('submits a commonly pasted number with company & duration and records success', async () => {
    completeStep1AndFillStep2('+46 (0)70 123 45 67');
    expect(mocks.submit).toHaveBeenCalledWith(expect.objectContaining({
      fields: expect.objectContaining({
        ort: 'Luleå',
        antal_personer: '8',
        company: 'Nordic Montage AB',
        hyrestid: '3–6 mån',
        phone: '+46 (0)70 123 45 67',
      }),
    }));
    await waitFor(() => expect(mocks.trackSubmit).toHaveBeenCalledTimes(1));
    expect(mocks.trackPhoneError).not.toHaveBeenCalled();
  });

  it('soft-gates private/short-stay visitors before submit', () => {
    render(<HeroIntentForm defaultCity="Stockholm" />);
    fireEvent.click(screen.getByRole('button', { name: 'Under 3 mån / Privat' }));
    expect(screen.getByRole('status')).toHaveTextContent('minst 3 månader');
    expect(screen.queryByRole('button', { name: /Fortsätt till kontaktuppgifter/i })).not.toBeInTheDocument();
    expect(mocks.trackShortStayGate).toHaveBeenCalledTimes(1);
    expect(mocks.submit).not.toHaveBeenCalled();
  });
});

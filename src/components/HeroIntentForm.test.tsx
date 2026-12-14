import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { translations, type TranslationKey } from '@/data/translations';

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
    t: (key: TranslationKey) => translations.sv[key],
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

  it('starts without location or group suggestions and steps the typed count by one', () => {
    render(<HeroIntentForm />);
    const city = screen.getByLabelText('Ort');
    const people = screen.getByRole('spinbutton', { name: 'Antal personer' });
    const down = screen.getByRole('button', { name: 'Minska antalet personer' });
    const up = screen.getByRole('button', { name: 'Öka antalet personer' });

    expect(city).toHaveValue('');
    expect(city).toHaveAttribute('placeholder', 'Ange ort');
    expect(people).toHaveValue(null);
    expect(screen.queryByRole('button', {
      name: /^(Boden|Luleå|Oskarshamn|Gävle|1–5|6–15|16–40|40\+)$/,
    })).not.toBeInTheDocument();

    fireEvent.change(city, { target: { value: 'Finspång' } });
    fireEvent.click(up);
    expect(people).toHaveValue(1);
    expect(down).toBeDisabled();
    fireEvent.change(people, { target: { value: '12' } });
    fireEvent.click(up);
    expect(people).toHaveValue(13);
    fireEvent.click(down);
    expect(people).toHaveValue(12);
    expect(mocks.trackStep2).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Fortsätt/ }));
    expect(screen.getByText('Finspång · 12 pers · 3–6 mån')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ändra' }));
    expect(screen.getByLabelText('Antal personer')).toHaveValue(12);
  });

  it.each(['', '0', '-2', '1.5', '10000'])('rejects invalid counts without silently changing "%s"', (value) => {
    render(<HeroIntentForm defaultCity="Boden" />);
    const people = screen.getByLabelText('Antal personer');
    fireEvent.change(people, { target: { value } });
    fireEvent.click(screen.getByRole('button', { name: /Fortsätt/ }));
    expect(people).toHaveAttribute('aria-invalid', 'true');
    expect(people).toHaveFocus();
    expect(mocks.trackStep2).not.toHaveBeenCalled();
  });

  function completeStep1AndFillStep2(phone: string, budget?: string) {
    render(<HeroIntentForm defaultCity="Luleå" />);
    fireEvent.change(screen.getByLabelText('Antal personer'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: /Fortsätt till kontaktuppgifter/i }));

    fireEvent.change(screen.getByLabelText('Företag'), { target: { value: 'Nordic Montage AB' } });
    fireEvent.change(screen.getByLabelText(/E-post/), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/Telefon/), { target: { value: phone } });
    if (budget) {
      fireEvent.click(screen.getByText(/Budget, inflytt/));
      fireEvent.change(screen.getByLabelText(/Total månadsbudget/), { target: { value: budget } });
      fireEvent.click(screen.getByText(/Budget, inflytt/));
    }
    const form = screen.getByRole('button', { name: 'Få boendeförslag' }).closest('form');
    if (!form) throw new Error('Form missing');
    fireEvent.submit(form);
  }

  it.each([['3500-4000', '3500-4000'], ['3 500 – 4 000', '3500-4000'], ['4 000', '4000']])(
    'keeps the monthly budget %s intact', async (input, budget) => {
      completeStep1AndFillStep2('0701234567', input);
      expect(mocks.submit.mock.calls[0][0].fields).toMatchObject({ budget, budget_valuta: 'SEK' });
      await waitFor(() => expect(mocks.trackSubmit).toHaveBeenCalledTimes(1));
    },
  );

  it('reopens the optional fields and lets the customer correct joined amounts', async () => {
    completeStep1AndFillStep2('0701234567', '35004000');
    expect(mocks.submit).not.toHaveBeenCalled();
    const field = screen.getByLabelText(/Total månadsbudget/);
    expect(field).toHaveFocus();
    expect(field.closest('details')).toHaveAttribute('open');
    expect(screen.getByRole('alert')).toHaveTextContent('3500-4000');
    fireEvent.change(field, { target: { value: '3500-4000' } });
    fireEvent.change(screen.getByLabelText('Valuta för budget'), { target: { value: 'EUR' } });
    fireEvent.click(screen.getByRole('button', { name: 'Få boendeförslag' }));
    expect(mocks.submit.mock.calls[0][0].fields).toMatchObject({ budget: '3500-4000', budget_valuta: 'EUR' });
    await waitFor(() => expect(mocks.trackSubmit).toHaveBeenCalledTimes(1));
  });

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

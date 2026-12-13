import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  submit: vi.fn(),
  trackStart: vi.fn(),
  trackSubmit: vi.fn(),
  trackPhoneError: vi.fn(),
  trackFbEvent: vi.fn(),
}))

vi.mock('@/hooks/use-translation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock('@/hooks/use-facebook-pixel', () => ({ trackFbEvent: mocks.trackFbEvent }))
vi.mock('@/lib/gtag', () => ({
  trackFormStart: mocks.trackStart,
  trackFormSubmit: mocks.trackSubmit,
  trackFormPhoneError: mocks.trackPhoneError,
  trackPhoneClick: vi.fn(),
  trackWhatsAppClick: vi.fn(),
}))
vi.mock('@/lib/contact-form', () => ({
  submitContactForm: mocks.submit,
  getContactFormErrorMessage: () => 'Fel',
}))

import LpKorttidsboendeForm from './LpKorttidsboendeForm'

describe('LpKorttidsboendeForm B2B qualification & Google Ads guard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.submit.mockResolvedValue({ success: true, metaEventId: 'evt-1' })
  })
  afterEach(cleanup)

  function fillAndSubmit(company: string, period: string) {
    render(<LpKorttidsboendeForm utmParams={{ gclid: 'abc' }} />)
    fireEvent.change(screen.getByLabelText('Ort eller område'), { target: { value: 'Boden' } })
    fireEvent.change(screen.getByLabelText('Antal personer'), { target: { value: '6' } })
    fireEvent.change(screen.getByLabelText('Hyresperiod'), { target: { value: period } })
    fireEvent.change(screen.getByLabelText('Företag'), { target: { value: company } })
    fireEvent.change(screen.getByLabelText('E-post'), { target: { value: 'bygg@exempel.se' } })
    const form = screen.getByRole('button', { name: /lp\.projectHousing\.formSubmit/i }).closest('form')
    if (!form) throw new Error('Form missing')
    fireEvent.submit(form)
  }

  it('blocks private inquiries from submitting or firing Google Ads conversions', () => {
    render(<LpKorttidsboendeForm utmParams={{}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Privatperson' }))
    expect(screen.getByRole('status')).toHaveTextContent('StayOnSite hyr enbart ut till företag')
    expect(screen.queryByLabelText('Företag')).not.toBeInTheDocument()
    expect(mocks.submit).not.toHaveBeenCalled()
    expect(mocks.trackSubmit).not.toHaveBeenCalled()
  })

  it('fires Google Ads conversion and sends period + contractParty for qualified B2B (>=3 months)', async () => {
    fillAndSubmit('Nordic Bygg AB', '6–12 månader')
    await waitFor(() => expect(mocks.submit).toHaveBeenCalledTimes(1))
    expect(mocks.submit).toHaveBeenCalledWith(expect.objectContaining({
      fields: expect.objectContaining({
        company: 'Nordic Bygg AB',
        contractParty: 'Företag',
        rentalPeriod: '6–12 månader',
      }),
    }))
    expect(mocks.trackSubmit).toHaveBeenCalledTimes(1)
    expect(mocks.trackFbEvent).toHaveBeenCalledTimes(1)
  })

  it('submits <3-month inquiry to CRM but does NOT fire Google Ads bidding conversion', async () => {
    fillAndSubmit('Nordic Bygg AB', 'Under 3 månader')
    await waitFor(() => expect(mocks.submit).toHaveBeenCalledTimes(1))
    expect(mocks.trackSubmit).not.toHaveBeenCalled()
    expect(mocks.trackFbEvent).not.toHaveBeenCalled()
  })

  it('submits placeholder company ("Privat") to CRM but does NOT fire Google Ads conversion', async () => {
    fillAndSubmit('Privat', '3–6 månader')
    await waitFor(() => expect(mocks.submit).toHaveBeenCalledTimes(1))
    expect(mocks.trackSubmit).not.toHaveBeenCalled()
    expect(mocks.trackFbEvent).not.toHaveBeenCalled()
  })
})

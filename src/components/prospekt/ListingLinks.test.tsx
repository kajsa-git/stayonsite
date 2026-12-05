import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ language: 'sv' as 'sv' | 'en' | 'pl' }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: mocks.language }) }));

import { ListingLinks } from './ListingLinks';

describe('ListingLinks', () => {
  afterEach(cleanup);

  it('länkar till svenska stadssidan på svenska', () => {
    mocks.language = 'sv';
    render(<ListingLinks city={{ slug: 'boden', name: 'Boden' }} placement="top" />);
    expect(screen.getByRole('link', { name: 'Företagsboende Boden' })).toHaveAttribute('href', '/stad/boden');
  });

  it('följer språket: engelsk text och engelsk stadssida', () => {
    mocks.language = 'en';
    render(<ListingLinks city={{ slug: 'boden', name: 'Boden' }} placement="bottom" />);
    expect(screen.getByRole('link', { name: /See more homes/ })).toHaveAttribute('href', '/boenden');
    expect(screen.getByRole('link', { name: /Corporate housing in Boden/ })).toHaveAttribute('href', '/en/corporate-housing/boden');
  });

  it('visar bara listlänken när orten saknar stadssida', () => {
    mocks.language = 'pl';
    render(<ListingLinks city={null} placement="top" />);
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});

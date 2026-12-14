import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { getBlogPostByEnSlug } from '@/data/blog-posts';
import BlogTeasers from './BlogTeasers';
import ProjectHousingExamples from './ProjectHousingExamples';

const routing = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => routing.pathname }));

afterEach(cleanup);

it('links to published English articles and the English project case from corporate housing', () => {
  routing.pathname = '/en/corporate-housing-sweden';
  render(<LanguageProvider><BlogTeasers /><ProjectHousingExamples /></LanguageProvider>);

  const indexes = screen.getAllByRole('link', { name: 'All articles' });
  expect(indexes).toHaveLength(2);
  for (const link of indexes) expect(link).toHaveAttribute('href', '/en/blog');

  const articles = document.querySelectorAll('a[href^="/en/blog/"]');
  expect(articles).toHaveLength(3);
  for (const link of articles) {
    const post = getBlogPostByEnSlug(link.getAttribute('href')!.slice('/en/blog/'.length));
    expect(post).toBeDefined();
    expect(link).toHaveTextContent(post!.title.en);
    expect(link).toHaveTextContent(post!.description.en);
  }
  expect(screen.getByRole('article').querySelector('a')).toHaveAttribute('href', '/en/corporate-housing/saffle#case');
});

it('keeps the Swedish article and city destinations on the Swedish homepage', () => {
  routing.pathname = '/';
  render(<LanguageProvider><BlogTeasers /><ProjectHousingExamples /></LanguageProvider>);

  expect(document.querySelectorAll('a[href^="/blogg/"]')).toHaveLength(3);
  expect(screen.getByRole('article').querySelector('a')).toHaveAttribute('href', '/stad/saffle#case');
});

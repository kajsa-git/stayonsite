'use client'

import { useLanguage } from '@/contexts/LanguageContext';
import { RATING_VALUE, displayRating, REVIEW_COUNT, BEST_RATING } from '@/data/constants';
import { Star } from 'lucide-react';
import Autoplay from 'embla-carousel-autoplay';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from '@/components/ui/carousel';

// Läs-/verifiera-länk för spekulanter (visar profilen + recensioner).
// Skriv-länken (g.page/r/CcBH36cXOKj8EBM/review) används i uppföljning efter uthyrning, inte här.
const GOOGLE_REVIEW_URL = 'https://www.google.com/search?q=Stayonsite+AB';

const REVIEW_KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const StarRating = () => (
  <div className="flex gap-0.5">
    {[...Array(5)].map((_, i) => (
      <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />
    ))}
  </div>
);

// Samma betyg som i strukturerade data (RATING_VALUE) – tidigare stod det 5.0 här och 4.8 i heron.
const ON_GOOGLE = { sv: 'på Google', en: 'on Google', pl: 'w Google' } as const;
const TRACK_RECORD = { sv: 'Vårt track record', en: 'Our track record', pl: 'Nasze doświadczenie' } as const;

const References = () => {
  const { t, language } = useLanguage();

  const reviews = REVIEW_KEYS.map((n) => ({
    quote: t(`references.testimonial${n}.quote` as any),
    author: t(`references.testimonial${n}.author` as any),
  }));

  // Schema.org structured data for reviews
  const reviewSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://www.stayonsite.se/#organization",
    "name": "StayOnSite",
    "url": "https://www.stayonsite.se",
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": RATING_VALUE,
      "reviewCount": REVIEW_COUNT,
      "bestRating": BEST_RATING
    },
    "review": reviews.map(review => ({
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": review.author
      },
      "reviewBody": review.quote,
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": "5",
        "bestRating": "5"
      }
    }))
  };

  return (
    <section id="references" className="section-spacing bg-gradient-to-b from-white to-nordic-100">
      {/* Schema.org structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(reviewSchema) }}
      />

      <div className="container mx-auto px-6 md:px-8">
        <div className="text-center mb-16">
          <span className="inline-block text-orange-700 mb-2 text-sm uppercase tracking-[0.35em] font-heading">
            {t('references.tagline')}
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-nordic-900 mb-4">{t('references.title')}</h2>
          <p className="text-base md:text-lg text-nordic-700 max-w-2xl mx-auto font-light">
            {t('references.subtitle')}
          </p>
        </div>

        <div className="max-w-5xl mx-auto">
          <Carousel
            opts={{ align: 'start', loop: true }}
            plugins={[Autoplay({ delay: 4000, stopOnInteraction: true })]}
            className="w-full"
          >
            <CarouselContent className="-ml-4">
              {reviews.map((review, index) => (
                <CarouselItem
                  key={index}
                  className="pl-4 basis-full sm:basis-1/2 lg:basis-1/3"
                >
                  {/* h-full/flex-1 bara från sm: på mobil (ett kort per vy) gav
                      karusellens likhöjd ett stort tomrum inuti korta citat-kort. */}
                  <div className="bg-white rounded-2xl p-8 border border-white shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col sm:h-full">
                    <StarRating />
                    <p className="text-nordic-800 mt-4 mb-6 sm:mb-8 leading-relaxed font-light italic sm:flex-1">
                      "{review.quote}"
                    </p>
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-nordic-900">{review.author}</p>
                      <a
                        href={GOOGLE_REVIEW_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Google-recension"
                      >
                        <GoogleIcon />
                      </a>
                    </div>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="-left-4 2xl:-left-12" />
            <CarouselNext className="-right-4 2xl:-right-12" />
          </Carousel>

          {/* Google review link */}
          <div className="text-center mt-8">
            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-nordic-600 hover:text-nordic-900 transition-colors font-light"
            >
              <GoogleIcon />
              <span>{displayRating(language)} {ON_GOOGLE[language]}</span>
              <span className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={12} className="fill-yellow-400 text-yellow-400" />
                ))}
              </span>
            </a>
          </div>
        </div>

        <div className="mt-20">
          <div className="text-center mb-12">
            <h3 className="text-2xl md:text-3xl font-semibold uppercase text-nordic-900 mb-2">{TRACK_RECORD[language]}</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="text-4xl font-semibold text-orange-700 mb-2">100+</div>
              <p className="text-sm text-nordic-900 font-light uppercase tracking-wide">{t('references.stats.happyClients')}</p>
            </div>
            <div className="text-center">
              <div className="text-4xl font-semibold text-orange-700 mb-2">500+</div>
              <p className="text-sm text-nordic-900 font-light uppercase tracking-wide">{t('references.stats.accommodations')}</p>
            </div>
            <div className="text-center">
              <div className="text-4xl font-semibold text-orange-700 mb-2">24h</div>
              <p className="text-sm text-nordic-900 font-light uppercase tracking-wide">{t('references.stats.responseTime')}</p>
            </div>
            <div className="text-center">
              <div className="text-4xl font-semibold text-orange-700 mb-2">40+</div>
              <p className="text-sm text-nordic-900 font-light uppercase tracking-wide">{t('references.stats.cities')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default References;

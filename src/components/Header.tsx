'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Phone } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { DATACENTER_PATHS } from '@/data/datacenter';
import { RELOCATION_PATHS, relocationCopy, toRelocationLocale } from '@/data/relocation';
import { CORPORATE_APARTMENT_PATHS } from '@/data/corporate-apartments';
import LanguageSwitcher from './LanguageSwitcher';
import { cn } from '@/lib/utils';
import { trackPhoneClick } from '@/lib/gtag';

import { HOME_PATHS } from '@/data/home-paths';

const Header = () => {
  const { language, t } = useLanguage();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const homeHref = HOME_PATHS[language];
  const isHomePage = pathname === '/';
  const isHomeownerPage = pathname === '/for-husagare' || pathname.startsWith('/for-husagare/');
  const hasHeroInquiry = pathname === '/' || pathname === '/for-foretag' ||
    pathname === '/projektboende' || pathname === '/boenden' ||
    Object.values(HOME_PATHS).some((path) => pathname === path) ||
    Object.values(DATACENTER_PATHS).some((path) => pathname === path) ||
    Object.values(RELOCATION_PATHS).some((path) => pathname === path) ||
    Object.values(CORPORATE_APARTMENT_PATHS).some((path) => pathname === path) ||
    /^\/(stad|en\/corporate-housing|pl\/zakwaterowanie)\/[^/]+\/?$/.test(pathname);
  const inquiryHref = isHomeownerPage
    ? '#homeowner-inquiry'
    : hasHeroInquiry ? '#hero-inquiry' : pathname === '/kontakt' ? '#inquiry' : `${homeHref}#hero-inquiry`;
  const inquiryLabel = isHomeownerPage ? t('nav.rentOutProperty') : t('nav.inquiryForm');
  const useScrolledStyle = scrolled || !isHomePage;
  const aboutHref = language === 'en' ? '/en/about' : '/om-oss';
  const companyHref = language === 'sv' ? '/for-foretag' : homeHref;
  const contactHref = language === 'sv' ? '/kontakt' : `${homeHref}#inquiry`;

  // Toppmenyn: huvudvägarna inklusive Boenden på svenska (högsta konverteringsingång i GSC).
  const navLinks = [
    { label: t('nav.forCompanies'), href: companyHref },
    ...(language === 'sv' ? [{ label: t('nav.availableHousing'), href: '/boenden' }] : []),
    { label: t('nav.homeowner'), href: '/for-husagare' },
    { label: t('nav.about'), href: aboutHref },
    { label: t('nav.contact'), href: contactHref },
  ];
  const additionalLinks = [
    ...(language === 'sv' ? [{ label: t('nav.projectHousing'), href: '/projektboende' }] : []),
    { label: t('nav.dataCentreHousing'), href: DATACENTER_PATHS[language] },
    ...(language === 'pl' ? [] : [{ label: relocationCopy[toRelocationLocale(language)].nav, href: RELOCATION_PATHS[toRelocationLocale(language)] }]),
    { label: t('nav.locations'), href: `${homeHref}#cities` },
    ...(language !== 'sv' ? [{ label: t('nav.availableHousing'), href: '/boenden' }] : []),
  ];

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed top-0 z-50 w-full transition-colors duration-300',
        useScrolledStyle
          ? 'border-b border-border bg-white/95 text-foreground shadow-sm backdrop-blur-lg'
          : 'bg-primary/90 text-white backdrop-blur-md border-b border-white/10'
      )}
    >
      <div className="container mx-auto flex min-h-16 md:min-h-[4.5rem] items-center justify-between gap-4 px-4 sm:px-6 xl:px-8">
        <Link href={homeHref} aria-label={t('nav.homeLink')} className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="relative block h-7 md:h-8">
            <img
              src="/stayonsite-logo.png"
              alt=""
              className={cn('h-full w-auto', !useScrolledStyle && 'invisible')}
            />
            <img
              src="/stayonsite-logo-white.png"
              alt=""
              aria-hidden="true"
              className={cn('absolute inset-0 h-full w-auto', useScrolledStyle && 'invisible')}
            />
          </span>
        </Link>

        <nav aria-label={t('nav.primaryNavigation')} className="hidden items-center gap-5 lg:flex">
          <ul className="flex items-center gap-5">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={pathname === link.href ? 'page' : undefined}
                  className="whitespace-nowrap rounded-sm text-sm font-medium underline-offset-8 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <a
            href="tel:+46762498486"
            onClick={trackPhoneClick}
            className={cn(
              'hidden xl:inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              useScrolledStyle ? 'text-primary hover:text-accent' : 'text-white/95 hover:text-[#ff8547]'
            )}
          >
            <Phone className={cn('h-3.5 w-3.5', useScrolledStyle ? 'text-accent' : 'text-[#ff8547]')} aria-hidden="true" />
            076-249 84 86
          </a>
          <LanguageSwitcher className="shrink-0" />
          <Button asChild className="shrink-0 rounded-lg bg-accent hover:bg-[#cc4700] text-white font-semibold px-4 shadow-sm">
            <Link href={inquiryHref}>{inquiryLabel}</Link>
          </Button>
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11 [&_svg]:size-6" aria-label={t('nav.openMenu')}>
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent className="flex w-[min(90vw,24rem)] flex-col gap-6 overflow-y-auto" aria-describedby={undefined}>
              <SheetHeader className="text-left">
                <SheetTitle>{t('nav.menu')}</SheetTitle>
              </SheetHeader>
              <nav aria-label={t('nav.primaryNavigation')} className="flex flex-col gap-6">
                <ul className="flex flex-col gap-1">
                  {navLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setIsMenuOpen(false)}
                        aria-current={pathname === link.href ? 'page' : undefined}
                        className="block rounded-lg px-3 py-3 text-lg font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-muted"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Separator />
                <ul className="flex flex-col gap-1">
                  {additionalLinks.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} onClick={() => setIsMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-base text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-3">
                  <Button asChild className="w-full rounded-full">
                    <Link href={inquiryHref} onClick={() => setIsMenuOpen(false)}>{inquiryLabel}</Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full rounded-full">
                    <a href="tel:+46762498486" onClick={() => { trackPhoneClick(); setIsMenuOpen(false); }}>
                      <Phone data-icon="inline-start" aria-hidden="true" />
                      {t('nav.call')}
                    </a>
                  </Button>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Header;

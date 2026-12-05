'use client'

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { translations, TranslationKey, AvailableLanguages } from '../data/translations';

interface LanguageContextType {
  language: AvailableLanguages;
  setLanguage: (lang: AvailableLanguages) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function detectLanguageFromPath(pathname: string): AvailableLanguages {
  if (pathname.startsWith('/en/')) return 'en';
  if (pathname.startsWith('/pl/')) return 'pl';
  return 'sv';
}

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const [language, setLanguage] = useState<AvailableLanguages>(
    () => detectLanguageFromPath(pathname)
  );

  // Språkväxlaren byter text på plats (t.ex. objektsidorna under /boenden): håll
  // <html lang> i synk så att skärmläsare och översättning läser rätt språk.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: TranslationKey): string => {
    const value = translations[language][key];
    return value !== undefined ? value : key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

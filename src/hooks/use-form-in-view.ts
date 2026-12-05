'use client'

import { useEffect, useState } from 'react';

/** Formulär och förfrågningskort som flytande kontaktknappar inte får täcka. */
export const FORM_SECTION_IDS = ['inquiry', 'hero-inquiry', 'boende-forfragan', 'homeowner-form', 'property-intake'];

/**
 * true när något av elementen syns i fönstret. Bevakar även DOM:en, eftersom vissa
 * formulär (t.ex. registreringen på /for-husagare) dyker upp först efter ett första steg.
 */
export function useFormInView(ids: string[] = FORM_SECTION_IDS, threshold = 0.2): boolean {
  const [inView, setInView] = useState(false);
  const key = ids.join(',');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<Element, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => visible.set(entry.target, entry.isIntersecting));
        setInView([...visible.values()].some(Boolean));
      },
      { threshold },
    );
    const observed = new Set<Element>();
    const scan = () => {
      key.split(',').forEach((id) => {
        const el = document.getElementById(id);
        if (el && !observed.has(el)) {
          observed.add(el);
          observer.observe(el);
        }
      });
      observed.forEach((el) => {
        if (!el.isConnected) {
          observer.unobserve(el);
          observed.delete(el);
          visible.delete(el);
        }
      });
    };
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [key, threshold]);

  return inView;
}

'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calculator } from 'lucide-react';
import { trackCalculatorCtaClick, trackCalculatorInteract } from '@/lib/gtag';

interface HomeownerNetCalculatorProps {
  /** Kompakt variant för bloggartiklar. */
  compact?: boolean;
  /** Visa knapp till husägarformuläret. */
  showCta?: boolean;
  /** Mål-länk för knappen. */
  ctaHref?: string;
}

type PropertyKind = 'house' | 'brf';
const MONTH_OPTIONS = [3, 6, 9, 12] as const;

const fmtKr = (n: number) => `${Math.round(n).toLocaleString('sv-SE')} kr`;

/**
 * Hyreskalkylator för 2027 enligt Skatteverkets regler för privatbostad:
 * - Fast schablonavdrag: 40 000 kr per bostad och år (begränsat till intäkten).
 * - Småhus (villa/radhus): ytterligare 20 % av hyresintäkten i avdrag (skattefritt upp till 50 000 kr/år).
 * - Bostadsrätt: avdrag för månadsavgiften till föreningen under uthyrningsperioden.
 * - 30 % kapitalskatt på eventuellt överskott. StayOnSite tar 0 kr i avgift från husägaren.
 */
export function HomeownerNetCalculator({
  compact = false,
  showCta = true,
  ctaHref = '/for-husagare#homeowner-inquiry',
}: HomeownerNetCalculatorProps) {
  const [kind, setKind] = useState<PropertyKind>('house');
  const [monthlyRent, setMonthlyRent] = useState(16000);
  const [months, setMonths] = useState<number>(12);
  const [brfFee, setBrfFee] = useState(4500);
  const interactedRef = useRef(false);

  const markInteracted = () => {
    if (interactedRef.current) return;
    interactedRef.current = true;
    trackCalculatorInteract();
  };

  const grossTotal = monthlyRent * months;
  const variableDeduction = kind === 'house' ? grossTotal * 0.2 : brfFee * months;
  const totalDeduction = 40000 + variableDeduction;
  const taxable = Math.max(0, grossTotal - totalDeduction);
  const tax = Math.round(taxable * 0.3);
  const netTotal = grossTotal - tax;
  const netPerMonth = Math.round(netTotal / months);

  const sliderId = compact ? 'calc-rent-compact' : 'calc-rent';
  const feeSliderId = compact ? 'calc-fee-compact' : 'calc-fee';

  return (
    <div
      className={`rounded-2xl border border-nordic-200 bg-white shadow-sm ${
        compact ? 'p-5 md:p-6' : 'p-6 md:p-8'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Calculator className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-base md:text-lg font-bold text-primary leading-tight">
                Hyreskalkylator 2027 — vad får du kvar efter skatt?
              </h3>
            </div>
            <p className="text-xs text-nordic-600 mt-0.5">
              Skatteverkets schablonavdrag (40 000 kr + {kind === 'house' ? '20 %' : 'avgift'}) · 0 kr avgift till StayOnSite
            </p>
          </div>
        </div>

        {/* Bostadstyp */}
        <div className="inline-flex rounded-lg border border-nordic-200 bg-nordic-50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              markInteracted();
              setKind('house');
            }}
            aria-pressed={kind === 'house'}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              kind === 'house' ? 'bg-primary text-white' : 'text-nordic-700 hover:text-primary'
            }`}
          >
            Villa / radhus
          </button>
          <button
            type="button"
            onClick={() => {
              markInteracted();
              setKind('brf');
            }}
            aria-pressed={kind === 'brf'}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              kind === 'brf' ? 'bg-primary text-white' : 'text-nordic-700 hover:text-primary'
            }`}
          >
            Bostadsrätt
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-4 mb-5">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor={sliderId} className="text-xs font-semibold text-nordic-700">
              Exempelhyra per månad
            </label>
            <span className="text-base md:text-lg font-bold tabular-nums text-primary">
              {fmtKr(monthlyRent)}/mån
            </span>
          </div>
          <input
            id={sliderId}
            type="range"
            min={9000}
            max={35000}
            step={1000}
            value={monthlyRent}
            onChange={(e) => {
              markInteracted();
              setMonthlyRent(Number(e.target.value));
            }}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-nordic-200 accent-accent"
          />
          <div className="flex justify-between text-[11px] tabular-nums text-nordic-500">
            <span>9 000 kr</span>
            <span>22 000 kr</span>
            <span>35 000 kr</span>
          </div>
        </div>

        {kind === 'brf' && (
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={feeSliderId} className="text-xs font-semibold text-nordic-700">
                Din månadsavgift till föreningen
              </label>
              <span className="text-sm font-bold tabular-nums text-primary">
                {fmtKr(brfFee)}/mån
              </span>
            </div>
            <input
              id={feeSliderId}
              type="range"
              min={1500}
              max={10000}
              step={500}
              value={brfFee}
              onChange={(e) => setBrfFee(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-nordic-200 accent-accent"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-nordic-700">Uthyrningsperiod under 2027</span>
          <div className="flex gap-1.5">
            {MONTH_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  markInteracted();
                  setMonths(m);
                }}
                aria-pressed={months === m}
                className={`h-8 rounded-lg border px-3 text-xs font-semibold tabular-nums transition-colors ${
                  months === m
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-nordic-200 bg-white text-nordic-700 hover:border-nordic-400'
                }`}
              >
                {m} mån
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-xl border border-nordic-100 bg-nordic-50 p-3">
          <div className="text-xs text-nordic-600">Hyra ({months} mån)</div>
          <div className="mt-0.5 text-sm md:text-base font-bold tabular-nums text-primary">
            {fmtKr(grossTotal)}
          </div>
        </div>
        <div className="rounded-xl border border-nordic-100 bg-nordic-50 p-3">
          <div className="text-xs text-nordic-600">Skatt (ca)</div>
          <div className="mt-0.5 text-sm md:text-base font-bold tabular-nums text-nordic-700">
            {fmtKr(tax)}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <div className="text-xs font-semibold text-emerald-800">Kvar efter skatt</div>
          <div className="mt-0.5 text-sm md:text-base font-bold tabular-nums text-emerald-900">
            {fmtKr(netTotal)}
          </div>
          <div className="text-[11px] font-medium tabular-nums text-emerald-800">
            ≈ {fmtKr(netPerMonth)}/mån
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-nordic-500">
          Riktlinje enligt Skatteverkets schablonavdrag (40 000 kr/år per bostad). Du får 100 % av avtalad hyra — vi tar ut vår marginal mot företagskunden.
        </p>
        {showCta && (
          <Link
            href={ctaHref}
            onClick={trackCalculatorCtaClick}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#cc4700]"
          >
            Få hyresbedömning
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

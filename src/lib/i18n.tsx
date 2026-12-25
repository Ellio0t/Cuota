import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  BillingCycle,
  CardNetwork,
  CurrencyCode,
  PartnerArea,
  PaymentMethodType,
  SubscriptionCategory,
} from '../types';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type LanguageCode,
  type LanguageOption,
  type TranslationDict,
} from './translations';

export { LANGUAGE_OPTIONS, type LanguageCode, type LanguageOption, type TranslationDict };

export type LanguagePreference = 'auto' | LanguageCode;

const LANG_STORAGE_KEY = 'cuota_lang_v1';

const EUROZONE_COUNTRIES = new Set([
  'ES', 'DE', 'FR', 'IT', 'PT', 'NL', 'BE', 'AT', 'IE', 'FI',
  'GR', 'LU', 'SK', 'SI', 'EE', 'LV', 'LT', 'CY', 'MT', 'HR',
]);

function getBrowserLocales(): string[] {
  if (typeof navigator === 'undefined') return [];
  const raw = [navigator.language, ...(navigator.languages || [])].filter(Boolean);
  return Array.from(new Set(raw));
}

export function detectBrowserLanguage(): LanguageCode {
  try {
    for (const raw of getBrowserLocales()) {
      const base = raw.toLowerCase().split('-')[0];
      if (LANGUAGE_OPTIONS.some((l) => l.code === base)) {
        return base as LanguageCode;
      }
    }
  } catch {
    // ignore navigator errors
  }
  return 'en';
}

export function detectBrowserCurrency(): CurrencyCode {
  try {
    const locales = getBrowserLocales();
    for (const raw of locales) {
      const parts = raw.replace(/_/g, '-').split('-');
      const region = parts.slice(1).find((p) => /^[a-zA-Z]{2}$/.test(p))?.toUpperCase();
      if (region === 'MX') return 'MXN';
      if (region === 'AR') return 'ARS';
      if (region === 'CO') return 'COP';
      if (region === 'CL') return 'CLP';
      if (region === 'BR') return 'BRL';
      if (region === 'GB' || region === 'UK') return 'GBP';
      if (region && EUROZONE_COUNTRIES.has(region)) return 'EUR';
      if (region === 'US') return 'USD';
    }
    // Language-only fallback when no country subtag is provided
    for (const raw of locales) {
      const base = raw.toLowerCase().split('-')[0];
      if (base === 'pt') return 'BRL';
      if (base === 'fr' || base === 'de' || base === 'it') return 'EUR';
    }
  } catch {
    // ignore navigator errors
  }
  return 'USD';
}

function readInitialLanguagePreference(): LanguagePreference {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'auto') return 'auto';
    if (saved && LANGUAGE_OPTIONS.some((l) => l.code === saved)) {
      return saved as LanguageCode;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

interface I18nContextValue {
  lang: LanguageCode;
  langPreference: LanguagePreference;
  setLang: (next: LanguageCode) => void;
  setLangPreference: (next: LanguagePreference) => void;
  dir: 'ltr' | 'rtl';
  locale: string;
  t: TranslationDict;
  months: TranslationDict['months'];
  monthsShort: TranslationDict['monthsShort'];
  weekdaysShortMon: TranslationDict['weekdaysShortMon'];
  catLabel: (cat: SubscriptionCategory) => string;
  catHint: (cat: SubscriptionCategory) => string;
  cycleLabel: (cycle: BillingCycle) => string;
  cycleShortLabel: (cycle: BillingCycle) => string;
  cycleHint: (cycle: BillingCycle) => string;
  pmTypeLabel: (type: PaymentMethodType) => string;
  pmTypeHint: (type: PaymentMethodType) => string;
  networkLabel: (network: CardNetwork) => string;
  partnerAreaLabel: (area: PartnerArea) => string;
  fmtMoney: (amount: number, currency?: CurrencyCode) => string;
  fmtChargeDate: (year: number, monthIndex0: number, day: number) => string;
  fmtMonthDay: (day: number, month1: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [langPreference, setLangPreferenceState] = useState<LanguagePreference>(
    readInitialLanguagePreference
  );
  const [browserLang, setBrowserLang] = useState<LanguageCode>(detectBrowserLanguage);

  useEffect(() => {
    const onLanguageChange = () => setBrowserLang(detectBrowserLanguage());
    window.addEventListener('languagechange', onLanguageChange);
    return () => window.removeEventListener('languagechange', onLanguageChange);
  }, []);

  const lang: LanguageCode = langPreference === 'auto' ? browserLang : langPreference;

  const meta = useMemo(
    () =>
      LANGUAGE_OPTIONS.find((l) => l.code === lang) ||
      LANGUAGE_OPTIONS.find((l) => l.code === 'en') ||
      LANGUAGE_OPTIONS[0],
    [lang]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.lang = meta.code;
    root.dir = meta.dir;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, langPreference);
    } catch {
      // ignore storage failures
    }
  }, [meta, langPreference]);

  const value = useMemo<I18nContextValue>(() => {
    const dict = TRANSLATIONS[lang];
    return {
      lang,
      langPreference,
      setLang: setLangPreferenceState,
      setLangPreference: setLangPreferenceState,
      dir: meta.dir,
      locale: meta.locale,
      t: dict,
      months: dict.months,
      monthsShort: dict.monthsShort,
      weekdaysShortMon: dict.weekdaysShortMon,
      catLabel: (cat) => dict.categories[cat],
      catHint: (cat) => dict.categoryHints[cat],
      cycleLabel: (cycle) => dict.cycles[cycle],
      cycleShortLabel: (cycle) => dict.cycleShort[cycle],
      cycleHint: (cycle) => dict.cycleHints[cycle],
      pmTypeLabel: (type) => dict.pmTypes[type],
      pmTypeHint: (type) => dict.pmTypeHints[type],
      networkLabel: (network) => dict.networks[network],
      partnerAreaLabel: (area) => dict.partnerAreas[area],
      fmtMoney: (amount, currency = 'USD') => {
        const zeroDecimals = currency === 'CLP' || currency === 'COP';
        try {
          return new Intl.NumberFormat(meta.locale, {
            style: 'currency',
            currency,
            minimumFractionDigits: zeroDecimals ? 0 : 2,
            maximumFractionDigits: zeroDecimals ? 0 : 2,
          }).format(amount);
        } catch {
          return `$${amount.toFixed(zeroDecimals ? 0 : 2)}`;
        }
      },
      fmtChargeDate: (year, monthIndex0, day) => {
        const d = new Date(year, monthIndex0, day);
        const weekday = dict.weekdaysFullSun[d.getDay()];
        const monthShort = dict.monthsShort[monthIndex0];
        return `${weekday}, ${day} ${monthShort}`;
      },
      fmtMonthDay: (day, month1) => {
        const mShort = dict.monthsShort[Math.max(0, Math.min(11, month1 - 1))];
        return `${day} ${mShort}`;
      },
    };
  }, [lang, langPreference, meta]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}

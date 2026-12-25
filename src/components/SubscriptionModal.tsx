import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Globe,
  Link2,
  Loader2,
  Minus,
  Plus,
  Search,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { FEATURED_BRANDS } from '../data/brandCatalog';
import {
  getBrandDescription,
  getBrandPlans,
  type BrandPlanOption,
} from '../data/brandPlans';
import { normalizeBrandSlug, useBrandRegistry } from '../lib/brandRegistry';
import {
  CATEGORY_COLORS,
  CURRENCY_OPTIONS,
  normalizeDomain,
} from '../lib/billing';
import {
  detectLinkKind,
  inferIconFit,
  resolveIconFromUrl,
  saveResolvedIconCache,
  type IconCandidate,
} from '../lib/iconResolver';
import { useI18n } from '../lib/i18n';
import {
  ALLOWED_CATEGORIES,
  ALLOWED_CYCLES,
  formatPaymentMethodLabel,
  sanitizeSubscriptionInput,
} from '../lib/validation';
import type {
  BillingCycle,
  BrandCatalogItem,
  CurrencyCode,
  PaymentMethod,
  Subscription,
  SubscriptionCategory,
  SubscriptionInput,
} from '../types';
import { BrandLogo } from './BrandLogo';
import { CustomSelect } from './CustomSelect';

interface SubscriptionModalProps {
  isOpen: boolean;
  editing: Subscription | null;
  presetDay?: number;
  presetBrand?: BrandCatalogItem | null;
  defaultCurrency: CurrencyCode;
  currentMonthIndex0: number;
  paymentMethods: PaymentMethod[];
  onOpenWallet: () => void;
  onClose: () => void;
  onSave: (data: SubscriptionInput, editingId?: string) => Promise<void>;
}

const ACCENT_SWATCHES = [
  '#2563EB',
  '#111827',
  '#E50914',
  '#1ED760',
  '#6366F1',
  '#0D9488',
  '#F47521',
  '#10B981',
];

const PICKER_TAB_IDS: ('all' | 'featured' | SubscriptionCategory)[] = [
  'all',
  'ai',
  'featured',
  'automation',
  'crm',
  'entertainment',
  'music',
  'productivity',
  'design',
  'cloud',
];

const QUICK_DAYS = [1, 5, 10, 15, 20, 25];

function formatShortCurrency(amount: number, currency: CurrencyCode): string {
  const num = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  if (currency === 'USD') return `US$${num}`;
  const symbol = CURRENCY_OPTIONS.find((c) => c.code === currency)?.symbol ?? '$';
  return `${symbol}${num}`;
}

export function SubscriptionModal({
  isOpen,
  editing,
  presetDay,
  presetBrand,
  defaultCurrency,
  currentMonthIndex0,
  paymentMethods,
  onOpenWallet,
  onClose,
  onSave,
}: SubscriptionModalProps) {
  const {
    lang,
    t,
    months,
    catLabel,
    catHint,
    cycleLabel,
    cycleHint,
  } = useI18n();
  const isEs = lang === 'es';
  const copy = useMemo(
    () => ({
      changeService: isEs ? 'Cambiar' : 'Change',
      pickPlan: isEs ? 'Elige un plan' : 'Choose a plan',
      customPlan: isEs ? 'Otro monto' : 'Custom',
      popularBadge: isEs ? 'Popular' : 'Popular',
      usdRefNote: isEs
        ? 'Precios de referencia en USD · usa "Otro monto" para otra moneda o tarifa.'
        : 'USD reference pricing · choose "Custom" for another currency or rate.',
      pickDay: isEs ? 'Día de cobro' : 'Billing day',
      today: isEs ? 'Hoy' : 'Today',
      dayPrefix: isEs ? 'Día' : 'Day',
      moreOptions: isEs ? 'Más detalles e icono' : 'More details & icon',
      hideOptions: isEs ? 'Ocultar detalles' : 'Hide details',
      addCustomTitle: isEs ? 'Agregar por enlace o manual' : 'Add via link or manually',
      addCustomBtn: isEs ? 'Crear personalizado / pegar enlace' : 'Create custom / paste link',
      planPrefix: isEs ? 'Plan' : 'Plan',
      searchOrPasteHint: isEs
        ? 'Buscar marca o pegar enlace de Play Store / App Store / web...'
        : 'Search brand or paste Play Store / App Store / web link...',
      perCycleShort: (cycle: BillingCycle) => {
        if (cycle === 'yearly') return isEs ? '/año' : '/yr';
        if (cycle === 'quarterly') return isEs ? '/trim' : '/qtr';
        if (cycle === 'weekly') return isEs ? '/sem' : '/wk';
        return isEs ? '/mes' : '/mo';
      },
    }),
    [isEs]
  );

  const [catalogQuery, setCatalogQuery] = useState('');
  const [pickerTab, setPickerTab] = useState<'all' | 'featured' | SubscriptionCategory>('all');
  const [step, setStep] = useState<'pick' | 'configure'>('pick');
  const [selectedBrand, setSelectedBrand] = useState<BrandCatalogItem | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [showCustomPrice, setShowCustomPrice] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const [name, setName] = useState('');
  const [serviceKey, setServiceKey] = useState('');
  const [domain, setDomain] = useState('');
  const [category, setCategory] = useState<SubscriptionCategory>('entertainment');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [billingDay, setBillingDay] = useState(1);
  const [billingMonth, setBillingMonth] = useState(currentMonthIndex0 + 1);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [color, setColor] = useState('#2563EB');
  const [status, setStatus] = useState<'active' | 'paused'>('active');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [extractingIcon, setExtractingIcon] = useState(false);
  const [extractedCandidates, setExtractedCandidates] = useState<IconCandidate[]>([]);
  const [selectedIconUrl, setSelectedIconUrl] = useState('');
  const [selectedIconFit, setSelectedIconFit] = useState<'cover' | 'contain' | undefined>(undefined);
  const [iconStatus, setIconStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [iconErrorMsg, setIconErrorMsg] = useState('');

  const { mergedCatalog } = useBrandRegistry();
  const mergedCatalogRef = useRef(mergedCatalog);
  mergedCatalogRef.current = mergedCatalog;
  const todayDate = new Date().getDate();

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setCatalogQuery('');
    setPickerTab('all');
    setExtractingIcon(false);
    setExtractedCandidates([]);
    setSelectedIconUrl('');
    setSelectedIconFit(undefined);
    setIconStatus('idle');
    setIconErrorMsg('');

    const fallbackDay = presetDay ?? new Date().getDate();

    if (editing) {
      const matched =
        mergedCatalogRef.current.find((b) => b.key === editing.serviceKey) ?? null;
      setSelectedBrand(matched);
      setStep('configure');
      setShowDetails(true);
      setSelectedPlanId('custom');
      setShowCustomPrice(true);
      setName(editing.name);
      setServiceKey(editing.serviceKey);
      setDomain(editing.domain);
      setCategory(editing.category);
      setPrice(String(editing.price));
      setCurrency(editing.currency);
      setBillingCycle(editing.billingCycle);
      setBillingDay(editing.billingDay);
      setBillingMonth(editing.billingMonth);
      setPaymentMethod(editing.paymentMethod);
      setNotes(editing.notes);
      setColor(editing.color);
      setStatus(editing.status);
    } else if (presetBrand) {
      const plans = getBrandPlans(presetBrand.key);
      const defaultPlan = plans.find((p) => p.popular) ?? plans[0] ?? null;
      setSelectedBrand(presetBrand);
      setStep('configure');
      setShowDetails(false);
      setName(presetBrand.name);
      setServiceKey(presetBrand.key);
      setDomain(presetBrand.domain);
      setCategory(presetBrand.category);
      if (defaultPlan) {
        setSelectedPlanId(defaultPlan.id);
        setShowCustomPrice(false);
        setPrice(String(defaultPlan.price));
        setCurrency('USD');
        setBillingCycle(defaultPlan.cycle);
        setNotes(`${copy.planPrefix} ${defaultPlan.label}`);
      } else {
        setSelectedPlanId('custom');
        setShowCustomPrice(true);
        setPrice(String(presetBrand.defaultPrice));
        setCurrency(defaultCurrency);
        setBillingCycle('monthly');
        setNotes(presetBrand.tagline ?? '');
      }
      setBillingDay(fallbackDay);
      setBillingMonth(currentMonthIndex0 + 1);
      setPaymentMethod('');
      setColor(presetBrand.color);
      setStatus('active');
    } else {
      setSelectedBrand(null);
      setStep('pick');
      setShowDetails(false);
      setSelectedPlanId('');
      setShowCustomPrice(false);
      setName('');
      setServiceKey('');
      setDomain('');
      setCategory('entertainment');
      setPrice('');
      setCurrency(defaultCurrency);
      setBillingCycle('monthly');
      setBillingDay(fallbackDay);
      setBillingMonth(currentMonthIndex0 + 1);
      setPaymentMethod('');
      setNotes('');
      setColor('#2563EB');
      setStatus('active');
    }
  }, [isOpen, editing, presetDay, presetBrand, defaultCurrency, currentMonthIndex0, copy.planPrefix]);

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    const list = mergedCatalog.filter((b) => {
      if (q) {
        return (
          b.name.toLowerCase().includes(q) ||
          b.domain.toLowerCase().includes(q) ||
          (b.aliases?.some((a) => a.includes(q)) ?? false) ||
          catLabel(b.category).toLowerCase().includes(q)
        );
      }
      if (pickerTab === 'all') return true;
      if (pickerTab === 'featured') return Boolean(b.featured);
      return b.category === pickerTab;
    });

    if (!q && pickerTab === 'all') {
      // Always keep every AI subscription first in Popular, followed by the rest of the catalog
      const aiBrands = list.filter((b) => b.category === 'ai');
      const otherBrands = list.filter((b) => b.category !== 'ai' && !b.featured);
      return [...aiBrands, ...otherBrands].slice(0, 60);
    }

    return list.slice(0, q ? 36 : pickerTab === 'ai' ? 60 : 30);
  }, [mergedCatalog, catalogQuery, pickerTab, catLabel]);

  const activePlans = useMemo(() => {
    if (!serviceKey) return [];
    return getBrandPlans(serviceKey);
  }, [serviceKey]);

  const headerTitle = editing
    ? `${t.editPrefix} ${editing.name}`
    : name.trim()
      ? name.trim()
      : t.newSubscription;

  const headerSubtitle = useMemo(() => {
    if (serviceKey || selectedBrand) {
      const desc = getBrandDescription(
        serviceKey || selectedBrand?.key || '',
        lang,
        selectedBrand?.tagline
      );
      if (desc) return desc;
    }
    if (editing && domain) {
      return `${catLabel(category)} · ${normalizeDomain(domain)}`;
    }
    if (name.trim()) {
      return domain
        ? `${catLabel(category)} · ${normalizeDomain(domain)}`
        : catHint(category);
    }
    return `${mergedCatalog.length} ${t.brandsIntegratedOrDomain}`;
  }, [serviceKey, selectedBrand, lang, editing, domain, name, category, catLabel, catHint, mergedCatalog.length, t.brandsIntegratedOrDomain]);

  if (!isOpen) return null;

  function applyBrand(brand: BrandCatalogItem) {
    const plans = getBrandPlans(brand.key);
    const defaultPlan = plans.find((p) => p.popular) ?? plans[0] ?? null;

    setError('');
    setSelectedBrand(brand);
    setName(brand.name);
    setServiceKey(brand.key);
    setDomain(brand.domain);
    setCategory(brand.category);
    setColor(brand.color);
    setStep('configure');
    setShowDetails(false);

    if (defaultPlan) {
      setSelectedPlanId(defaultPlan.id);
      setShowCustomPrice(false);
      setPrice(String(defaultPlan.price));
      setCurrency('USD');
      setBillingCycle(defaultPlan.cycle);
      setNotes(`${copy.planPrefix} ${defaultPlan.label}`);
    } else {
      setSelectedPlanId('custom');
      setShowCustomPrice(true);
      setPrice(String(brand.defaultPrice));
      setCurrency(defaultCurrency);
      setBillingCycle('monthly');
      setNotes(brand.tagline ?? '');
    }
  }

  function openCustomFlow(prefillLinkOrQuery?: string) {
    const raw = (prefillLinkOrQuery ?? catalogQuery).trim();
    const isLink = Boolean(detectLinkKind(raw));
    setError('');
    setSelectedBrand(null);
    setServiceKey('');
    setStep('configure');
    setSelectedPlanId('custom');
    setShowCustomPrice(true);
    setShowDetails(true);
    if (isLink) {
      setDomain(raw);
      void handleResolveIcon(raw);
    } else if (raw) {
      setName(raw.slice(0, 60));
    }
  }

  function selectPlan(plan: BrandPlanOption) {
    setError('');
    setSelectedPlanId(plan.id);
    setShowCustomPrice(false);
    setPrice(String(plan.price));
    setCurrency('USD');
    setBillingCycle(plan.cycle);
    setNotes(`${copy.planPrefix} ${plan.label}`);
  }

  function selectCustomPlan() {
    setError('');
    setSelectedPlanId('custom');
    setShowCustomPrice(true);
    if (!price) {
      setCurrency(defaultCurrency);
    }
  }

  function handleNameChange(value: string) {
    setName(value);
    const q = value.trim().toLowerCase();
    const matched = q
      ? mergedCatalog.find(
          (b) =>
            b.key === q ||
            b.name.toLowerCase() === q ||
            b.domain.toLowerCase() === q ||
            (b.aliases?.some((a) => a === q) ?? false)
        )
      : undefined;
    if (matched) {
      setSelectedBrand(matched);
      setServiceKey(matched.key);
      if (!domain) setDomain(matched.domain);
      setColor(matched.color);
    } else if (serviceKey) {
      setSelectedBrand(null);
      setServiceKey('');
    }
  }

  async function handleResolveIcon(rawTarget?: string) {
    const target = (rawTarget ?? domain).trim();
    if (!target || !detectLinkKind(target)) return;
    setExtractingIcon(true);
    setIconStatus('idle');
    setIconErrorMsg('');
    try {
      const result = await resolveIconFromUrl(target);
      if (!result.ok || !result.iconUrl) {
        setIconStatus('error');
        setIconErrorMsg(result.error || t.iconFetchError);
        return;
      }
      const nextName = name.trim() || result.title || result.domain.split('.')[0] || 'App';
      const nextKey = serviceKey.trim() || normalizeBrandSlug(nextName);
      const nextDomain =
        result.domain || (result.sourceKind === 'website' ? normalizeDomain(target) : '');

      if (!name.trim() && result.title) setName(result.title.slice(0, 60));
      if (!serviceKey.trim() && nextKey) setServiceKey(nextKey);
      if (nextDomain) setDomain(nextDomain);
      if (result.themeColor) setColor(result.themeColor);

      setExtractedCandidates(result.candidates);
      setSelectedIconUrl(result.iconUrl);
      setSelectedIconFit(result.iconFit);
      setIconStatus('ok');

      // Cache immediately so BrandLogo preview updates live across the app
      saveResolvedIconCache(
        { serviceKey: nextKey, domain: nextDomain },
        result.iconUrl,
        inferIconFit(result.iconUrl, result.iconFit)
      );
    } catch {
      setIconStatus('error');
      setIconErrorMsg(t.iconFetchError);
    } finally {
      setExtractingIcon(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const finalServiceKey =
        serviceKey.trim() || (selectedIconUrl ? normalizeBrandSlug(name) : '');
      const cleanDomain =
        /play\.google\.com|apps\.apple\.com|itunes\.apple\.com/i.test(domain)
          ? ''
          : normalizeDomain(domain);
      const clean = sanitizeSubscriptionInput({
        name,
        serviceKey: finalServiceKey,
        domain: cleanDomain,
        category,
        price: Number(price),
        currency,
        billingCycle,
        billingDay,
        billingMonth,
        paymentMethod,
        notes,
        color,
        status,
        paidMonths: editing?.paidMonths ?? [],
      });
      if (selectedIconUrl) {
        saveResolvedIconCache(
          { serviceKey: clean.serviceKey, domain: clean.domain },
          selectedIconUrl,
          inferIconFit(selectedIconUrl, selectedIconFit)
        );
      }
      setSaving(true);
      await onSave(clean, editing?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la suscripción.');
    } finally {
      setSaving(false);
    }
  }

  const numericPrice = Number(price);
  const hasValidPrice = price !== '' && Number.isFinite(numericPrice) && numericPrice >= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/55 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#13161E] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto">
        {/* Dynamic brand-aware Header */}
        <div className="px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo
              serviceKey={serviceKey}
              name={name || 'S'}
              domain={domain}
              color={color}
              size="lg"
              className="shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h2
                id="sub-modal-title"
                className="text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate leading-snug"
              >
                {headerTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mt-0.5">
                {headerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!editing && step === 'configure' && (
              <button
                type="button"
                onClick={() => setStep('pick')}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 dark:text-slate-300 dark:hover:text-white dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {copy.changeService}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Step 1: Visual Brand Picker (McDonald's Kiosk style) */}
        {!editing && step === 'pick' ? (
          <div className="p-5 sm:p-6 space-y-4 max-h-[76vh] overflow-y-auto">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={catalogQuery}
                onChange={(e) => setCatalogQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (detectLinkKind(catalogQuery)) {
                      openCustomFlow(catalogQuery);
                    } else if (filteredCatalog.length === 1) {
                      applyBrand(filteredCatalog[0]);
                    }
                  }
                }}
                placeholder={copy.searchOrPasteHint}
                className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0264FE]"
              />
            </div>

            {/* Paste-link instant shortcut when user types/pastes a URL */}
            {Boolean(detectLinkKind(catalogQuery)) && (
              <button
                type="button"
                onClick={() => openCustomFlow(catalogQuery)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-blue-50/90 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-left hover:bg-blue-100/70 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#0264FE] dark:text-blue-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {t.fetchIconHd}: {catalogQuery.trim()}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#0264FE] dark:text-blue-400 shrink-0">
                  →
                </span>
              </button>
            )}

            {/* Category quick tabs */}
            {!catalogQuery && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {PICKER_TAB_IDS.map((tabId) => {
                  const active = pickerTab === tabId;
                  const label =
                    tabId === 'all'
                      ? t.tabPopular
                      : tabId === 'featured'
                        ? t.tabFeatured
                        : catLabel(tabId);
                  return (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => setPickerTab(tabId)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Subtle featured strip for NodyFlow and Winit */}
            {!catalogQuery && pickerTab === 'all' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {FEATURED_BRANDS.map((brand) => (
                  <button
                    key={brand.key}
                    type="button"
                    onClick={() => applyBrand(brand)}
                    className="flex items-center gap-2.5 p-2.5 rounded-2xl border bg-slate-50/80 dark:bg-[#181C26] border-slate-200/80 dark:border-slate-800 hover:border-[#0264FE]/50 hover:bg-blue-50/40 dark:hover:bg-blue-500/10 text-left transition-all cursor-pointer"
                  >
                    <BrandLogo
                      serviceKey={brand.key}
                      name={brand.name}
                      domain={brand.domain}
                      color={brand.color}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {brand.name}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {t.recommended} · ${brand.defaultPrice.toFixed(2)}{t.perMonthShort}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Logo Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-[300px] overflow-y-auto pr-0.5">
              {filteredCatalog.map((brand) => (
                <button
                  key={brand.key}
                  type="button"
                  onClick={() => applyBrand(brand)}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border bg-white dark:bg-[#1A1E28] border-slate-200/80 dark:border-slate-800 hover:border-[#0264FE]/60 hover:bg-blue-50/40 dark:hover:bg-blue-500/10 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <BrandLogo
                    serviceKey={brand.key}
                    name={brand.name}
                    domain={brand.domain}
                    color={brand.color}
                    size="sm"
                  />
                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-full">
                    {brand.name.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>

            {filteredCatalog.length === 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-2">
                {t.noCatalogMatch}
              </p>
            )}

            {/* Bottom link to add custom app via Play Store / App Store / Web link */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {copy.addCustomTitle}
              </span>
              <button
                type="button"
                onClick={() => openCustomFlow()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{copy.addCustomBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Zero-Friction Kiosk Configurator + Full Edit Form */
          <form onSubmit={handleSubmit} className="flex flex-col">
            <div className="p-5 sm:p-6 space-y-5 max-h-[66vh] overflow-y-auto">
              {/* Plan picker chips (McDonald's style!) */}
              {activePlans.length > 0 && (
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {copy.pickPlan}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {activePlans.map((plan) => {
                      const active = selectedPlanId === plan.id && !showCustomPrice;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => selectPlan(plan)}
                          className={`relative text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-blue-50/90 border-[#0264FE] ring-2 ring-[#0264FE]/20 dark:bg-[#0264FE]/15 dark:border-[#0264FE]'
                              : 'bg-slate-50/70 border-slate-200/90 hover:border-slate-300 hover:bg-white dark:bg-[#181C26] dark:border-slate-800 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {plan.label}
                            </span>
                            {active ? (
                              <span className="w-4 h-4 rounded-full bg-[#0264FE] text-white inline-flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            ) : plan.popular ? (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide bg-slate-900 text-white dark:bg-white dark:text-slate-900 shrink-0">
                                {copy.popularBadge}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1.5 text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatShortCurrency(plan.price, 'USD')}
                            <span className="text-[11px] font-sans font-medium text-slate-500 dark:text-slate-400 ms-0.5">
                              {copy.perCycleShort(plan.cycle)}
                            </span>
                          </p>
                        </button>
                      );
                    })}

                    {/* Custom amount tile */}
                    <button
                      type="button"
                      onClick={selectCustomPlan}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                        showCustomPrice
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                          : 'bg-white border-dashed border-slate-300 hover:border-slate-400 text-slate-700 dark:bg-[#13161E] dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500'
                      }`}
                    >
                      <span className="text-xs font-bold">{copy.customPlan}</span>
                      <span
                        className={`mt-1.5 text-[11px] font-medium ${
                          showCustomPrice
                            ? 'text-white/80 dark:text-slate-600'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {currency} · 0.00
                      </span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    {copy.usdRefNote}
                  </p>
                </div>
              )}

              {/* Custom price + currency + cycle (shown when editing, no preset plans, or "Custom" tapped) */}
              {(showCustomPrice || activePlans.length === 0 || editing) && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      {t.priceLabel}
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100000}
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0264FE]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      {t.currency}
                    </label>
                    <CustomSelect<CurrencyCode>
                      ariaLabel={t.currency}
                      value={currency}
                      onChange={(val) => setCurrency(val)}
                      options={CURRENCY_OPTIONS.map((c) => ({
                        value: c.code,
                        label: c.code,
                        badge: c.symbol,
                      }))}
                      menuMinWidth={168}
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      {t.cycleLabel}
                    </label>
                    <CustomSelect<BillingCycle>
                      ariaLabel={t.cycleLabel}
                      value={billingCycle}
                      onChange={(val) => setBillingCycle(val)}
                      options={ALLOWED_CYCLES.map((c) => ({
                        value: c,
                        label: cycleLabel(c),
                        hint: cycleHint(c),
                      }))}
                      menuMinWidth={210}
                    />
                  </div>
                </div>
              )}

              {/* Billing Day quick-tap chips + stepper (zero typing!) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {copy.pickDay}
                  </label>
                  <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800/80 p-0.5">
                    <button
                      type="button"
                      onClick={() => setBillingDay((d) => (d <= 1 ? 31 : d - 1))}
                      aria-label="-1"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      required
                      min={1}
                      max={31}
                      value={billingDay}
                      onChange={(e) =>
                        setBillingDay(Math.max(1, Math.min(31, Number(e.target.value) || 1)))
                      }
                      aria-label={t.billingDayLabel}
                      className="w-10 text-center bg-transparent text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => setBillingDay((d) => (d >= 31 ? 1 : d + 1))}
                      aria-label="+1"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setBillingDay(todayDate)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      billingDay === todayDate
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 dark:bg-[#181C26] dark:text-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {copy.today} ({todayDate})
                  </button>
                  {QUICK_DAYS.filter((d) => d !== todayDate).map((d) => {
                    const active = billingDay === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setBillingDay(d)}
                        className={`min-w-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold font-mono tabular-nums border transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 dark:bg-[#181C26] dark:text-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>

                {(billingCycle === 'yearly' || billingCycle === 'quarterly') && (
                  <div className="pt-1 max-w-[220px]">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      {t.renewalMonthLabel}
                    </label>
                    <CustomSelect
                      ariaLabel={t.renewalMonthLabel}
                      value={String(billingMonth)}
                      onChange={(val) => setBillingMonth(Number(val))}
                      options={months.map((m, idx) => ({
                        value: String(idx + 1),
                        label: m,
                        badge: String(idx + 1).padStart(2, '0'),
                      }))}
                      menuMinWidth={190}
                    />
                  </div>
                )}
              </div>

              {/* Payment method tap chips (always super quick) */}
              {(paymentMethods.length > 0 || showDetails) && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {t.paymentMethodRefLabel}
                    </label>
                    <button
                      type="button"
                      onClick={onOpenWallet}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0264FE] hover:text-blue-700 dark:text-blue-400 cursor-pointer"
                    >
                      <Wallet className="w-3 h-3" />
                      {t.wallet}
                    </button>
                  </div>
                  {paymentMethods.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {paymentMethods.map((pm) => {
                        const label = formatPaymentMethodLabel(pm);
                        const active = paymentMethod === label;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethod(active ? '' : label)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                              active
                                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 dark:bg-[#181C26] dark:text-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: pm.color }}
                            />
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Expandable Advanced Details & Icon Extractor */}
              <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowDetails((v) => !v)}
                  className="inline-flex items-center gap-1.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      showDetails ? 'rotate-180' : ''
                    }`}
                  />
                  <span>{showDetails ? copy.hideOptions : copy.moreOptions}</span>
                </button>

                {showDetails && (
                  <div className="mt-3 space-y-4">
                    {/* Name + Domain / Store Icon Extractor */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          {t.serviceNameLabel}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={name}
                          onChange={(e) => handleNameChange(e.target.value)}
                          placeholder={t.serviceNamePlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0264FE]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                            {t.iconSourceLabel}
                          </label>
                          {detectLinkKind(domain) && (
                            <button
                              type="button"
                              disabled={extractingIcon}
                              onClick={() => void handleResolveIcon()}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0264FE] hover:text-blue-700 dark:text-blue-400 cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              {extractingIcon ? (
                                <>
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  {t.fetchingIcon}
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3 h-3" />
                                  {t.fetchIconHd}
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Globe className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            maxLength={350}
                            value={domain}
                            onChange={(e) => {
                              setDomain(e.target.value);
                              if (iconStatus !== 'idle') setIconStatus('idle');
                            }}
                            onPaste={(e) => {
                              const pasted = e.clipboardData.getData('text').trim();
                              const kind = detectLinkKind(pasted);
                              if (kind === 'google_play' || kind === 'app_store' || /^https?:\/\//i.test(pasted)) {
                                setDomain(pasted);
                                void handleResolveIcon(pasted);
                              }
                            }}
                            placeholder={t.domainPlaceholder}
                            className="w-full ps-10 pe-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0264FE]"
                          />
                        </div>
                        {iconStatus === 'ok' && (
                          <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 mt-1">
                            {t.iconExtracted}
                          </p>
                        )}
                        {iconStatus === 'error' && iconErrorMsg && (
                          <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400 mt-1">
                            {iconErrorMsg}
                          </p>
                        )}
                        {extractedCandidates.length > 1 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {extractedCandidates.map((cand) => (
                              <button
                                key={cand.url}
                                type="button"
                                onClick={() => {
                                  setSelectedIconUrl(cand.url);
                                  setSelectedIconFit(cand.fit);
                                  const nextKey = serviceKey.trim() || normalizeBrandSlug(name || domain || 'app');
                                  saveResolvedIconCache(
                                    { serviceKey: nextKey, domain: normalizeDomain(domain) },
                                    cand.url,
                                    inferIconFit(cand.url, cand.fit)
                                  );
                                }}
                                title={cand.label}
                                className={`inline-flex items-center gap-1.5 pe-2 rounded-lg border transition-colors cursor-pointer bg-white dark:bg-[#181C26] ${
                                  selectedIconUrl === cand.url
                                    ? 'border-[#0264FE] ring-1 ring-[#0264FE]/30'
                                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                                }`}
                              >
                                <span className="w-6 h-6 rounded-[6px] bg-white overflow-hidden inline-flex items-center justify-center shrink-0">
                                  <img
                                    src={cand.url}
                                    alt={cand.label}
                                    referrerPolicy="no-referrer"
                                    className={
                                      cand.fit === 'cover'
                                        ? 'w-full h-full object-cover'
                                        : 'w-[78%] h-[78%] object-contain'
                                    }
                                  />
                                </span>
                                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {cand.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Category + Payment Text + Color */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          {t.categoryLabel}
                        </label>
                        <CustomSelect<SubscriptionCategory>
                          ariaLabel={t.categoryLabel}
                          value={category}
                          onChange={(val) => setCategory(val)}
                          options={ALLOWED_CATEGORIES.map((cat) => ({
                            value: cat,
                            label: catLabel(cat),
                            hint: catHint(cat),
                            dotColor: CATEGORY_COLORS[cat],
                          }))}
                          menuMinWidth={240}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                          {t.paymentMethodRefLabel}
                        </label>
                        <input
                          type="text"
                          maxLength={50}
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          placeholder={t.paymentMethodPlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0264FE]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                        {t.fallbackColorLabel}
                      </label>
                      <div className="flex items-center gap-2">
                        {ACCENT_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setColor(hex)}
                            aria-label={hex}
                            className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                              color.toLowerCase() === hex.toLowerCase()
                                ? 'scale-110 ring-2 ring-offset-2 ring-[#0264FE] dark:ring-offset-[#13161E]'
                                : 'hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                        {t.notesLabel}
                      </label>
                      <textarea
                        rows={2}
                        maxLength={300}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t.notesPlaceholder}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0264FE] resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-xl px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}
            </div>

            {/* Sticky summary & action bar */}
            <div className="px-5 sm:px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1219] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {name.trim() && hasValidPrice ? (
                  <>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatShortCurrency(numericPrice, currency)}
                    </span>
                    <span>{copy.perCycleShort(billingCycle)}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>
                      {copy.dayPrefix} {billingDay}
                    </span>
                  </>
                ) : (
                  <span>{catLabel(category)}</span>
                )}
              </div>

              <div className="flex items-center gap-2.5 ms-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {saving ? t.saving : editing ? t.saveChanges : t.addSubscription}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

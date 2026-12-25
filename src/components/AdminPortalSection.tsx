import { useMemo, useState } from 'react';
import {
  BarChart2,
  Bell,
  Check,
  Edit3,
  EyeOff,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { CATEGORY_LABELS, CYCLE_LABELS, normalizeDomain } from '../lib/billing';
import { normalizeBrandSlug, sanitizeCustomBrandInput } from '../lib/brandRegistry';
import {
  detectLinkKind,
  inferIconFit,
  resolveIconFromUrl,
  saveResolvedIconCache,
  type IconCandidate,
} from '../lib/iconResolver';
import { PLACEMENT_LABELS } from '../lib/partners';
import { ALLOWED_CATEGORIES } from '../lib/validation';
import type {
  CustomBrand,
  CustomBrandInput,
  PartnerClickEvent,
  PartnerOffer,
  PartnerPlacement,
  SubscriptionCategory,
  SubscriptionEvent,
} from '../types';
import { BrandLogo } from './BrandLogo';
import { CustomSelect } from './CustomSelect';

interface AdminPortalSectionProps {
  offers: PartnerOffer[];
  customBrands: CustomBrand[];
  subscriptionEvents: SubscriptionEvent[];
  clickEvents: PartnerClickEvent[];
  onSaveCustomBrand: (input: CustomBrandInput) => Promise<void>;
  onDeleteCustomBrand: (brandKey: string) => Promise<void>;
  renderLinksEditor: () => React.ReactNode;
}

type AdminSubTab = 'alerts' | 'metrics' | 'links';

interface AggregatedUnknown {
  brandKey: string;
  brandName: string;
  domain: string;
  category: SubscriptionCategory;
  currency: string;
  count: number;
  avgMonthly: number;
}

export function AdminPortalSection({
  offers,
  customBrands,
  subscriptionEvents,
  clickEvents,
  onSaveCustomBrand,
  onDeleteCustomBrand,
  renderLinksEditor,
}: AdminPortalSectionProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('alerts');

  // Custom brand editor state
  const [brandFormOpen, setBrandFormOpen] = useState(false);
  const [bKey, setBKey] = useState('');
  const [bName, setBName] = useState('');
  const [bDomain, setBDomain] = useState('');
  const [bLogoUrl, setBLogoUrl] = useState('');
  const [bCategory, setBCategory] = useState<SubscriptionCategory>('other');
  const [bColor, setBColor] = useState('#2563EB');
  const [bPrice, setBPrice] = useState('9.99');
  const [bActive, setBActive] = useState(true);
  const [bError, setBError] = useState('');
  const [bSaving, setBSaving] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [sourceUrl, setSourceUrl] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extractedCandidates, setExtractedCandidates] = useState<IconCandidate[]>([]);
  const [extractedFit, setExtractedFit] = useState<'cover' | 'contain' | undefined>(undefined);
  const [extractHint, setExtractHint] = useState('');
  const [storeResults, setStoreResults] = useState<{ title: string; seller: string; iconUrl: string }[]>([]);
  const [storeSearching, setStoreSearching] = useState(false);

  const customBrandMap = useMemo(() => {
    const map = new Map<string, CustomBrand>();
    for (const cb of customBrands) {
      map.set(cb.key.toLowerCase(), cb);
    }
    return map;
  }, [customBrands]);

  const affiliateServiceKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const o of offers) {
      if (!o.active) continue;
      if (o.serviceKey) keys.add(o.serviceKey.toLowerCase());
      for (const mk of o.matchServiceKeys || []) {
        keys.add(mk.toLowerCase());
      }
    }
    return keys;
  }, [offers]);

  const pendingUnknowns = useMemo<AggregatedUnknown[]>(() => {
    const map = new Map<
      string,
      {
        brandKey: string;
        brandName: string;
        domain: string;
        category: SubscriptionCategory;
        currency: string;
        count: number;
        totalMonthly: number;
      }
    >();

    for (const ev of subscriptionEvents) {
      if (!ev.isUnknownBrand) continue;
      const key = normalizeBrandSlug(ev.brandKey || ev.brandName);
      if (customBrandMap.has(key)) continue;

      const curr = map.get(key);
      if (curr) {
        curr.count += 1;
        curr.totalMonthly += ev.priceMonthly || 0;
        if (!curr.domain && ev.domain) curr.domain = ev.domain;
      } else {
        map.set(key, {
          brandKey: key,
          brandName: ev.brandName,
          domain: ev.domain || '',
          category: ev.category || 'other',
          currency: ev.currency || 'USD',
          count: 1,
          totalMonthly: ev.priceMonthly || 0,
        });
      }
    }

    return Array.from(map.values())
      .map((item) => ({
        brandKey: item.brandKey,
        brandName: item.brandName,
        domain: item.domain,
        category: item.category,
        currency: item.currency,
        count: item.count,
        avgMonthly: item.count > 0 ? item.totalMonthly / item.count : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [subscriptionEvents, customBrandMap]);

  const analytics = useMemo(() => {
    const byBrand = new Map<
      string,
      {
        key: string;
        name: string;
        domain: string;
        category: SubscriptionCategory;
        count: number;
        totalMonthly: number;
        currency: string;
      }
    >();
    const byCategory = new Map<SubscriptionCategory, number>();
    const byCycle = new Map<string, number>();
    const byCurrency = new Map<string, number>();

    for (const ev of subscriptionEvents) {
      const k = ev.brandKey.toLowerCase();
      const existing = byBrand.get(k);
      if (existing) {
        existing.count += 1;
        existing.totalMonthly += ev.priceMonthly || 0;
        if (!existing.domain && ev.domain) existing.domain = ev.domain;
      } else {
        byBrand.set(k, {
          key: k,
          name: ev.brandName,
          domain: ev.domain || '',
          category: ev.category,
          count: 1,
          totalMonthly: ev.priceMonthly || 0,
          currency: ev.currency || 'USD',
        });
      }
      byCategory.set(ev.category, (byCategory.get(ev.category) || 0) + 1);
      byCycle.set(ev.billingCycle, (byCycle.get(ev.billingCycle) || 0) + 1);
      byCurrency.set(ev.currency, (byCurrency.get(ev.currency) || 0) + 1);
    }

    const topBrands = Array.from(byBrand.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const maxBrandCount = topBrands[0]?.count || 1;

    const topCategories = Array.from(byCategory.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const cycles = Array.from(byCycle.entries()).sort((a, b) => b[1] - a[1]);
    const currencies = Array.from(byCurrency.entries()).sort((a, b) => b[1] - a[1]);

    const byPlacement = new Map<PartnerPlacement, number>();
    let ecoClicks = 0;
    let affClicks = 0;
    for (const c of clickEvents) {
      byPlacement.set(c.placement, (byPlacement.get(c.placement) || 0) + 1);
      if (c.kind === 'ecosystem') ecoClicks += 1;
      else affClicks += 1;
    }

    return {
      totalEvents: subscriptionEvents.length,
      uniqueBrands: byBrand.size,
      topBrands,
      maxBrandCount,
      topCategories,
      cycles,
      currencies,
      totalClicks: clickEvents.length,
      ecoClicks,
      affClicks,
      byPlacement,
    };
  }, [subscriptionEvents, clickEvents]);

  function resetBrandForm() {
    setBrandFormOpen(false);
    setBKey('');
    setBName('');
    setBDomain('');
    setBLogoUrl('');
    setBCategory('other');
    setBColor('#2563EB');
    setBPrice('9.99');
    setBActive(true);
    setBError('');
    setPreviewFailed(false);
    setSourceUrl('');
    setExtracting(false);
    setExtractedCandidates([]);
    setExtractedFit(undefined);
    setExtractHint('');
    setStoreResults([]);
    setStoreSearching(false);
  }

  async function handleExtractFromUrl(overrideUrl?: string) {
    const target = (overrideUrl ?? sourceUrl).trim();
    if (!target) return;
    setExtracting(true);
    setBError('');
    setExtractHint('');
    setExtractedCandidates([]);
    try {
      const result = await resolveIconFromUrl(target);
      if (!result.ok || !result.iconUrl) {
        setBError(result.error || 'No se pudo extraer el icono desde ese enlace.');
        return;
      }
      setPreviewFailed(false);
      setBLogoUrl(result.iconUrl);
      setExtractedFit(result.iconFit);
      setExtractedCandidates(result.candidates);
      if (result.title && !bName.trim()) {
        setBName(result.title.slice(0, 50));
      }
      if (!bKey.trim() && (result.title || result.domain)) {
        setBKey(normalizeBrandSlug(result.title || result.domain.split('.')[0] || 'app'));
      }
      if (result.domain && !bDomain.trim()) {
        setBDomain(result.domain);
      }
      if (result.themeColor) {
        setBColor(result.themeColor);
      }
      const kindLabel =
        result.sourceKind === 'google_play'
          ? 'Google Play'
          : result.sourceKind === 'app_store'
          ? 'App Store'
          : 'Web / PWA';
      setExtractHint(`Icono HD extraído de ${kindLabel}`);
    } catch {
      setBError('No se pudo conectar para extraer el icono.');
    } finally {
      setExtracting(false);
    }
  }

  async function handleSearchStoreIcons() {
    const q = (bName || bDomain || bKey).trim();
    if (!q) return;
    setStoreSearching(true);
    setBError('');
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=software&limit=5`
      );
      if (!res.ok) throw new Error('store');
      const data = (await res.json()) as {
        results?: { trackName?: string; sellerName?: string; artworkUrl512?: string; artworkUrl100?: string }[];
      };
      const mapped = (data.results || [])
        .map((r) => ({
          title: r.trackName || '',
          seller: r.sellerName || '',
          iconUrl: (r.artworkUrl512 || r.artworkUrl100 || '').replace('512x512bb', '256x256bb'),
        }))
        .filter((r) => r.iconUrl.startsWith('https://'));
      setStoreResults(mapped);
      if (mapped.length === 0) {
        setBError('No se encontraron iconos en la tienda para ese nombre.');
      }
    } catch {
      setBError('No se pudo consultar la tienda ahora mismo.');
    } finally {
      setStoreSearching(false);
    }
  }

  function openBrandFromUnknown(u: AggregatedUnknown) {
    setBKey(u.brandKey);
    setBName(u.brandName);
    setBDomain(u.domain);
    setBLogoUrl(
      u.domain
        ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(normalizeDomain(u.domain))}&sz=128`
        : ''
    );
    setBCategory(u.category);
    setBColor('#2563EB');
    setBPrice(u.avgMonthly > 0 ? u.avgMonthly.toFixed(2) : '9.99');
    setBActive(true);
    setBError('');
    setPreviewFailed(false);
    setSourceUrl(u.domain ? `https://${normalizeDomain(u.domain)}` : '');
    setExtractedCandidates([]);
    setExtractedFit(undefined);
    setExtractHint('');
    setStoreResults([]);
    setBrandFormOpen(true);
  }

  function openEditCustomBrand(cb: CustomBrand) {
    setBKey(cb.key);
    setBName(cb.name);
    setBDomain(cb.domain);
    setBLogoUrl(cb.logoUrl);
    setBCategory(cb.category);
    setBColor(cb.color);
    setBPrice(String(cb.defaultPrice));
    setBActive(cb.active);
    setBError('');
    setPreviewFailed(false);
    setSourceUrl(cb.domain ? `https://${normalizeDomain(cb.domain)}` : '');
    setExtractedCandidates([]);
    setExtractedFit(undefined);
    setExtractHint('');
    setBrandFormOpen(true);
  }

  async function handleDismissUnknown(u: AggregatedUnknown) {
    try {
      const clean = sanitizeCustomBrandInput({
        key: u.brandKey,
        name: u.brandName,
        domain: u.domain,
        logoUrl: '',
        category: u.category,
        color: '#64748B',
        defaultPrice: u.avgMonthly || 0,
        active: false,
      });
      await onSaveCustomBrand(clean);
    } catch (err) {
      setBError(err instanceof Error ? err.message : 'No se pudo ocultar la alerta.');
    }
  }

  async function handleBrandSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBError('');
    try {
      const clean = sanitizeCustomBrandInput({
        key: bKey || bName,
        name: bName,
        domain: bDomain,
        logoUrl: bLogoUrl,
        category: bCategory,
        color: bColor,
        defaultPrice: Number(bPrice),
        active: bActive,
      });
      setBSaving(true);
      await onSaveCustomBrand(clean);
      if (clean.logoUrl) {
        saveResolvedIconCache(
          { serviceKey: clean.key, domain: clean.domain },
          clean.logoUrl,
          inferIconFit(clean.logoUrl, extractedFit)
        );
      }
      resetBrandForm();
    } catch (err) {
      setBError(err instanceof Error ? err.message : 'No se pudo guardar la marca.');
    } finally {
      setBSaving(false);
    }
  }

  const cleanDraftDomain = normalizeDomain(bDomain);

  return (
    <div className="space-y-5">
      {/* Admin sub-tabs */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div
          className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90"
          role="tablist"
          aria-label="Secciones del portal admin"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'alerts'}
            onClick={() => setSubTab('alerts')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'alerts'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#13161E] dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            Alertas y logos
            {pendingUnknowns.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-amber-500 text-white leading-none">
                {pendingUnknowns.length}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'metrics'}
            onClick={() => setSubTab('metrics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'metrics'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#13161E] dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Métricas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'links'}
            onClick={() => setSubTab('links')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'links'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#13161E] dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Enlaces
          </button>
        </div>
      </div>

      {/* === TAB 1: UNKNOWN APP ALERTS + CUSTOM VERIFIED LOGOS === */}
      {subTab === 'alerts' && (
        <div className="space-y-5">
          {brandFormOpen ? (
            <form
              onSubmit={handleBrandSubmit}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                    {bLogoUrl && !previewFailed ? (
                      <img
                        src={bLogoUrl}
                        alt="Vista previa del logo"
                        referrerPolicy="no-referrer"
                        decoding="async"
                        onError={() => setPreviewFailed(true)}
                        className={
                          inferIconFit(bLogoUrl, extractedFit) === 'cover'
                            ? 'w-full h-full object-cover'
                            : 'w-[78%] h-[78%] object-contain'
                        }
                      />
                    ) : (
                      <BrandLogo
                        serviceKey={bKey}
                        name={bName || 'App'}
                        domain={bDomain}
                        color={bColor}
                        size="md"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {bKey && customBrandMap.has(bKey) ? `Editar ${bName}` : 'Publicar logo oficial'}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Se aplica al instante para todos los usuarios y se agrega al buscador
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetBrandForm}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              {/* Auto-extract HD icon from Google Play, App Store, or SaaS/PWA URL */}
              <div className="p-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <Link2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Pega enlace de Google Play, App Store o web SaaS/PWA
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData('text').trim();
                      if (detectLinkKind(pasted)) {
                        setSourceUrl(pasted);
                        void handleExtractFromUrl(pasted);
                      }
                    }}
                    placeholder="https://play.google.com/store/apps/details?id=... o https://apps.apple.com/..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    disabled={extracting || !sourceUrl.trim()}
                    onClick={() => void handleExtractFromUrl()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    {extracting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Extrayendo...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Extraer icono HD
                      </>
                    )}
                  </button>
                </div>
                {extractHint && (
                  <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    {extractHint}
                  </p>
                )}
                {extractedCandidates.length > 1 && (
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {extractedCandidates.map((cand) => (
                      <button
                        key={cand.url}
                        type="button"
                        onClick={() => {
                          setPreviewFailed(false);
                          setBLogoUrl(cand.url);
                          setExtractedFit(cand.fit);
                        }}
                        className={`flex items-center gap-2 pe-2.5 rounded-xl border transition-colors cursor-pointer bg-slate-50 dark:bg-[#0F1219] ${
                          bLogoUrl === cand.url
                            ? 'border-blue-500 ring-2 ring-blue-500/20'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-[10px] bg-white overflow-hidden inline-flex items-center justify-center shrink-0">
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
                        <span className="text-[10px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {cand.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Nombre de la app
                  </label>
                  <input
                    type="text"
                    required
                    value={bName}
                    onChange={(e) => {
                      setBName(e.target.value);
                      if (!bKey) setBKey(normalizeBrandSlug(e.target.value));
                    }}
                    placeholder="Ej. ChatGPT, Linear, NodyFlow"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Identificador (slug)
                  </label>
                  <input
                    type="text"
                    required
                    value={bKey}
                    onChange={(e) => setBKey(normalizeBrandSlug(e.target.value))}
                    placeholder="ej. chatgpt"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Dominio oficial
                  </label>
                  <input
                    type="text"
                    value={bDomain}
                    onChange={(e) => setBDomain(e.target.value)}
                    placeholder="ej. chatgpt.com"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Categoría
                  </label>
                  <CustomSelect<SubscriptionCategory>
                    value={bCategory}
                    onChange={setBCategory}
                    options={ALLOWED_CATEGORIES.map((c) => ({
                      value: c,
                      label: CATEGORY_LABELS[c],
                    }))}
                    variant="compact"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      URL del logo oficial (HTTPS)
                    </label>
                    <div className="flex items-center gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={handleSearchStoreIcons}
                        disabled={storeSearching}
                        className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <Search className="w-3 h-3" />
                        {storeSearching ? 'Buscando...' : 'Buscar en tienda'}
                      </button>
                      {cleanDraftDomain && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewFailed(false);
                              setExtractedFit('contain');
                              setBLogoUrl(
                                `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDraftDomain)}&sz=256`
                              );
                            }}
                            className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            Google HD
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <input
                    type="url"
                    value={bLogoUrl}
                    onChange={(e) => {
                      setPreviewFailed(false);
                      setBLogoUrl(e.target.value);
                    }}
                    placeholder="https://sitio.com/logo.png o busca en tienda"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  {storeResults.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {storeResults.map((item) => (
                        <button
                          key={item.iconUrl}
                          type="button"
                          onClick={() => {
                            setPreviewFailed(false);
                            setExtractedFit('cover');
                            setBLogoUrl(item.iconUrl);
                          }}
                          title={`${item.title} · ${item.seller}`}
                          className={`group flex items-center gap-2 pr-2.5 rounded-xl border transition-colors cursor-pointer bg-white dark:bg-[#13161E] ${
                            bLogoUrl === item.iconUrl
                              ? 'border-blue-500 ring-2 ring-blue-500/20'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <img
                            src={item.iconUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-[10px] object-cover shrink-0"
                          />
                          <span className="text-[10px] font-medium text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                            {item.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Precio sugerido
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={bPrice}
                    onChange={(e) => setBPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Color de respaldo
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={bColor}
                      onChange={(e) => setBColor(e.target.value)}
                      className="w-9 h-8 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-300">{bColor}</span>
                  </div>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bActive}
                  onChange={(e) => setBActive(e.target.checked)}
                  className="w-4 h-4 rounded accent-slate-900 dark:accent-white"
                />
                Visible en el catálogo y en todos los dispositivos
              </label>

              {bError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{bError}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetBrandForm}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={bSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {bSaving ? 'Guardando...' : 'Publicar logo'}
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Unknown app alerts */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Nuevas apps sin logo verificado ({pendingUnknowns.length})
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Cada vez que un usuario agrega una app fuera del catálogo, aparece aquí sin datos personales.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetBrandForm();
                      setBrandFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar marca
                  </button>
                </div>

                {pendingUnknowns.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/70 dark:border-slate-800 text-center">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Todo al día · No hay apps pendientes de logo oficial
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
                    {pendingUnknowns.map((u) => (
                      <div
                        key={u.brandKey}
                        className="p-3.5 flex items-center justify-between gap-3 bg-white dark:bg-[#0F1219]"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <BrandLogo
                            serviceKey={u.brandKey}
                            name={u.brandName}
                            domain={u.domain}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {u.brandName}
                              <span className="ml-1.5 font-normal text-amber-600 dark:text-amber-400 tabular-nums">
                                · {u.count} {u.count === 1 ? 'alta' : 'altas'}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {u.domain || 'Sin dominio'} · {CATEGORY_LABELS[u.category]}
                              {u.avgMonthly > 0 ? ` · ~${u.avgMonthly.toFixed(2)} ${u.currency}/mes` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openBrandFromUnknown(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 cursor-pointer"
                          >
                            <ImagePlus className="w-3 h-3" />
                            Subir logo
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissUnknown(u)}
                            aria-label={`Ocultar ${u.brandName}`}
                            title="Ocultar alerta"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Verified custom brands */}
              {customBrands.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Logos verificados en la nube ({customBrands.length})
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
                    {customBrands.map((cb) => (
                      <div
                        key={cb.key}
                        className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-[#0F1219]"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <BrandLogo
                            serviceKey={cb.key}
                            name={cb.name}
                            domain={cb.domain}
                            color={cb.color}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {cb.name}
                              {!cb.active && (
                                <span className="ml-1.5 font-normal text-slate-400">· Oculta</span>
                              )}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                              {cb.domain || cb.key}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditCustomBrand(cb)}
                            aria-label={`Editar ${cb.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteKey === cb.key ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteCustomBrand(cb.key);
                                setConfirmDeleteKey(null);
                              }}
                              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 text-white cursor-pointer"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(cb.key)}
                              aria-label={`Eliminar ${cb.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* === TAB 2: COMMERCIAL METRICS === */}
      {subTab === 'metrics' && (
        <div className="space-y-5">
          {/* Top KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Altas registradas</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                {analytics.totalEvents}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Apps distintas</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                {analytics.uniqueBrands}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Alertas pendientes</p>
              <p className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                {pendingUnknowns.length}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Clics a aliados</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                {analytics.totalClicks}
              </p>
            </div>
          </div>

          {/* Most popular apps + affiliate gap hint */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Apps con más suscripciones
            </h4>
            {analytics.topBrands.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/70 dark:border-slate-800 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aún no hay altas registradas. Cada nueva suscripción sumará estadísticas anónimas aquí.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {analytics.topBrands.map((b) => {
                  const pct = Math.max(8, Math.round((b.count / analytics.maxBrandCount) * 100));
                  const avgMonthly = b.count > 0 ? b.totalMonthly / b.count : 0;
                  const hasAffiliate = affiliateServiceKeys.has(b.key);
                  return (
                    <div
                      key={b.key}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/70 dark:border-slate-800 flex items-center gap-3"
                    >
                      <BrandLogo serviceKey={b.key} name={b.name} domain={b.domain} size="sm" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {b.name}
                            {!hasAffiliate && (
                              <span className="ml-2 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                                Sin aliado
                              </span>
                            )}
                          </p>
                          <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                            {b.count} · ~{avgMonthly.toFixed(0)} {b.currency}/m
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-slate-900 dark:bg-white transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Categories + Billing cycle + Currency */}
          {analytics.totalEvents > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 space-y-2">
                <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Categorías más demandadas
                </h5>
                <div className="space-y-1.5">
                  {analytics.topCategories.map(([cat, count]) => (
                    <div key={cat} className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">{CATEGORY_LABELS[cat]}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {Math.round((count / analytics.totalEvents) * 100)}% ({count})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="space-y-1.5">
                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Frecuencia de cobro
                  </h5>
                  {analytics.cycles.map(([cycle, count]) => (
                    <div key={cycle} className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">
                        {CYCLE_LABELS[cycle as keyof typeof CYCLE_LABELS] || cycle}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {Math.round((count / analytics.totalEvents) * 100)}%
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Monedas:</span>
                  {analytics.currencies.map(([cur, count]) => (
                    <span key={cur} className="font-mono tabular-nums">
                      {cur} ({count})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Partner Clicks Breakdown */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                <BarChart2 className="w-3.5 h-3.5" />
                Rendimiento de enlaces
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                Ecosistema: <strong>{analytics.ecoClicks}</strong> · Afiliados:{' '}
                <strong>{analytics.affClicks}</strong>
              </span>
            </div>
            {analytics.totalClicks > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                {Array.from(analytics.byPlacement.entries()).map(([pl, count]) => (
                  <span key={pl} className="tabular-nums">
                    {PLACEMENT_LABELS[pl]}: <strong className="text-slate-800 dark:text-slate-100">{count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === TAB 3: PARTNER LINKS EDITOR === */}
      {subTab === 'links' && renderLinksEditor()}
    </div>
  );
}

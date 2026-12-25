import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Gift,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { BRAND_CATALOG } from '../data/brandCatalog';
import { useI18n } from '../lib/i18n';
import { localizePartnerOffer } from '../lib/partnerI18n';
import {
  ALLOWED_PARTNER_AREAS,
  buildPartnerOutboundUrl,
  sanitizePartnerOfferInput,
} from '../lib/partners';
import type {
  BrandCatalogItem,
  CustomBrand,
  CustomBrandInput,
  LegalTab,
  PartnerArea,
  PartnerClickEvent,
  PartnerKind,
  PartnerOffer,
  PartnerOfferInput,
  PartnerPlacement,
  Subscription,
  SubscriptionCategory,
  SubscriptionEvent,
} from '../types';
import { AdminPortalSection } from './AdminPortalSection';
import { BrandLogo } from './BrandLogo';
import { CustomSelect } from './CustomSelect';

interface PartnerBenefitsModalProps {
  isOpen: boolean;
  offers: PartnerOffer[];
  subscriptions: Subscription[];
  isAdmin: boolean;
  clickEvents: PartnerClickEvent[];
  customBrands: CustomBrand[];
  subscriptionEvents: SubscriptionEvent[];
  pendingUnknownCount: number;
  onClose: () => void;
  onTrackClick: (offer: PartnerOffer, placement: PartnerPlacement) => void;
  onAddBrandToCalendar: (brand: BrandCatalogItem) => void;
  onSaveOffer: (input: PartnerOfferInput, editingId?: string) => Promise<void>;
  onDeleteOffer: (offer: PartnerOffer) => Promise<void>;
  onSaveCustomBrand: (input: CustomBrandInput) => Promise<void>;
  onDeleteCustomBrand: (brandKey: string) => Promise<void>;
  onOpenLegal: (tab: LegalTab) => void;
}

type HubTab = 'ecosystem' | 'affiliates' | 'admin';

export function PartnerBenefitsModal({
  isOpen,
  offers,
  subscriptions,
  isAdmin,
  clickEvents,
  customBrands,
  subscriptionEvents,
  pendingUnknownCount,
  onClose,
  onTrackClick,
  onAddBrandToCalendar,
  onSaveOffer,
  onDeleteOffer,
  onSaveCustomBrand,
  onDeleteCustomBrand,
  onOpenLegal,
}: PartnerBenefitsModalProps) {
  const { t, lang, partnerAreaLabel, catLabel } = useI18n();
  const [activeTab, setActiveTab] = useState<HubTab>('ecosystem');
  const [areaFilter, setAreaFilter] = useState<'all' | PartnerArea>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Admin editor state
  const [editingFormOpen, setEditingFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [kind, setKind] = useState<PartnerKind>('affiliate');
  const [area, setArea] = useState<PartnerArea>('automation');
  const [serviceKey, setServiceKey] = useState('');
  const [domain, setDomain] = useState('');
  const [color, setColor] = useState('#2563EB');
  const [tagline, setTagline] = useState('');
  const [benefit, setBenefit] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Ver oferta');
  const [destinationUrl, setDestinationUrl] = useState('https://');
  const [matchKeysCsv, setMatchKeysCsv] = useState('');
  const [priority, setPriority] = useState(80);
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const ecosystemOffers = useMemo(
    () => offers.filter((o) => o.active && o.kind === 'ecosystem'),
    [offers]
  );

  const affiliateOffers = useMemo(
    () =>
      offers.filter(
        (o) => o.active && o.kind === 'affiliate' && (areaFilter === 'all' || o.area === areaFilter)
      ),
    [offers, areaFilter]
  );

  const clickStats = useMemo(() => {
    const byOffer = new Map<string, number>();
    for (const ev of clickEvents) {
      byOffer.set(ev.offerId, (byOffer.get(ev.offerId) || 0) + 1);
    }
    return { byOffer };
  }, [clickEvents]);

  if (!isOpen) return null;

  function handleCopyCode(offer: PartnerOffer) {
    if (!offer.promoCode) return;
    navigator.clipboard?.writeText(offer.promoCode).catch(() => {
      // ignore clipboard restrictions
    });
    setCopiedId(offer.id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === offer.id ? null : curr));
    }, 1800);
  }

  function resetAdminForm() {
    setEditingFormOpen(false);
    setEditingId(null);
    setName('');
    setSlug('');
    setKind('affiliate');
    setArea('automation');
    setServiceKey('');
    setDomain('');
    setColor('#2563EB');
    setTagline('');
    setBenefit('');
    setPromoCode('');
    setCtaLabel('Ver oferta');
    setDestinationUrl('https://');
    setMatchKeysCsv('');
    setPriority(80);
    setActive(true);
    setFormError('');
  }

  function openEditOffer(offer: PartnerOffer) {
    setEditingId(offer.id);
    setName(offer.name);
    setSlug(offer.slug);
    setKind(offer.kind);
    setArea(offer.area);
    setServiceKey(offer.serviceKey);
    setDomain(offer.domain);
    setColor(offer.color);
    setTagline(offer.tagline);
    setBenefit(offer.benefit);
    setPromoCode(offer.promoCode);
    setCtaLabel(offer.ctaLabel);
    setDestinationUrl(offer.destinationUrl);
    setMatchKeysCsv(offer.matchServiceKeys.join(', '));
    setPriority(offer.priority);
    setActive(offer.active);
    setFormError('');
    setEditingFormOpen(true);
  }

  function areaToDefaultCategories(targetArea: PartnerArea): SubscriptionCategory[] {
    if (targetArea === 'automation') return ['automation'];
    if (targetArea === 'ai_productivity') return ['ai', 'productivity'];
    if (targetArea === 'fintech') return ['utilities'];
    if (targetArea === 'crm_design') return ['crm', 'design'];
    return ['automation', 'productivity'];
  }

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const clean = sanitizePartnerOfferInput({
        name,
        slug: slug || name,
        kind,
        area: kind === 'ecosystem' ? 'ecosystem' : area,
        serviceKey,
        domain,
        color,
        tagline,
        benefit,
        promoCode,
        ctaLabel,
        destinationUrl,
        categories: areaToDefaultCategories(kind === 'ecosystem' ? 'ecosystem' : area),
        matchServiceKeys: matchKeysCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        priority,
        active,
      });
      await onSaveOffer(clean, editingId ?? undefined);
      resetAdminForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Revisa los datos ingresados.');
    } finally {
      setSaving(false);
    }
  }

  function resolveBrandItem(offer: PartnerOffer): BrandCatalogItem {
    const existing = BRAND_CATALOG.find(
      (b) => b.key === offer.serviceKey || b.name.toLowerCase() === offer.name.toLowerCase()
    );
    if (existing) return existing;
    return {
      key: offer.serviceKey || offer.slug,
      name: offer.name,
      domain: offer.domain,
      category: offer.categories[0] || 'other',
      defaultPrice: 9.99,
      color: offer.color,
      tagline: offer.tagline,
    };
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="benefits-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          resetAdminForm();
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] bg-white dark:bg-[#13161E] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="benefits-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white truncate"
              >
                {t.benefitsTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {t.benefitsSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              resetAdminForm();
              onClose();
            }}
            aria-label={t.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-6 pt-4 pb-2 flex items-center justify-between gap-3 flex-wrap">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90"
            role="tablist"
            aria-label={t.benefitsTitle}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ecosystem'}
              onClick={() => setActiveTab('ecosystem')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'ecosystem'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#13161E] dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t.tabOurApps}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'affiliates'}
              onClick={() => setActiveTab('affiliates')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'affiliates'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#13161E] dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t.tabAffiliates}
            </button>
            {isAdmin && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'admin'}
                onClick={() => setActiveTab('admin')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#13161E] dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                {t.tabAdmin}
                {pendingUnknownCount > 0 && (
                  <span className="ms-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-amber-500 text-white leading-none">
                    {pendingUnknownCount}
                  </span>
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenLegal('disclosure')}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline underline-offset-4 cursor-pointer"
          >
            {t.howItWorks}
          </button>
        </div>

        {/* Body */}
        <div className="p-6 pt-3 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'ecosystem' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.ourAppsIntro}
              </p>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-b border-slate-100 dark:border-slate-800/80">
                {ecosystemOffers.map((rawOffer) => {
                  const offer = localizePartnerOffer(rawOffer, lang);
                  const outboundUrl = buildPartnerOutboundUrl(offer, 'benefits_hub');
                  const alreadyTracked = subscriptions.some(
                    (s) =>
                      (offer.serviceKey && s.serviceKey === offer.serviceKey) ||
                      s.name.toLowerCase() === offer.name.toLowerCase()
                  );
                  return (
                    <div
                      key={offer.id}
                      className="py-5 first:pt-4 last:pb-4 flex flex-col sm:flex-row sm:items-center gap-4"
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <BrandLogo
                          serviceKey={offer.serviceKey}
                          name={offer.name}
                          domain={offer.domain}
                          color={offer.color}
                          size="lg"
                          className="shadow-sm shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              {offer.name}
                            </h3>
                            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              · {offer.benefit}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                            {offer.tagline}
                          </p>
                          {offer.promoCode && (
                            <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                              <span>{t.codeLabel}:</span>
                              <button
                                type="button"
                                onClick={() => handleCopyCode(offer)}
                                className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                              >
                                <span>{offer.promoCode}</span>
                                {copiedId === offer.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                                )}
                              </button>
                              {copiedId === offer.id && (
                                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                                  {t.copied}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                        <a
                          href={outboundUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onTrackClick(offer, 'benefits_hub')}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors whitespace-nowrap"
                        >
                          <span>{offer.ctaLabel}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onAddBrandToCalendar(resolveBrandItem(offer));
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {alreadyTracked ? t.alreadyInCalendar : t.trackInCuota}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'affiliates' && (
            <div className="space-y-4">
              {/* Area filter controls */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'all', label: t.allFilter },
                    { id: 'fintech', label: t.virtualCards },
                    { id: 'automation', label: catLabel('automation') },
                    { id: 'ai_productivity', label: t.aiProductivity },
                    { id: 'crm_design', label: t.crmDesign },
                  ] as const
                ).map((item) => {
                  const selected = areaFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAreaFilter(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-b border-slate-100 dark:border-slate-800/80">
                {affiliateOffers.map((rawOffer) => {
                  const offer = localizePartnerOffer(rawOffer, lang);
                  const outboundUrl = buildPartnerOutboundUrl(offer, 'benefits_hub');
                  return (
                    <div
                      key={offer.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center gap-4"
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <BrandLogo
                          serviceKey={offer.serviceKey}
                          name={offer.name}
                          domain={offer.domain}
                          color={offer.color}
                          size="md"
                          className="shrink-0 mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              {offer.name}
                            </h3>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              · {partnerAreaLabel(offer.area)}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mt-0.5">
                            {offer.benefit}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                            {offer.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={outboundUrl}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          onClick={() => onTrackClick(offer, 'benefits_hub')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                        >
                          <span>{offer.ctaLabel}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.affiliatesFooterNote}{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal('disclosure')}
                  className="underline underline-offset-2 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {t.readFullDisclosure}
                </button>
              </p>
            </div>
          )}

          {activeTab === 'admin' && isAdmin && (
            <AdminPortalSection
              offers={offers}
              customBrands={customBrands}
              subscriptionEvents={subscriptionEvents}
              clickEvents={clickEvents}
              onSaveCustomBrand={onSaveCustomBrand}
              onDeleteCustomBrand={onDeleteCustomBrand}
              renderLinksEditor={() => (
                <div className="space-y-4">
              {editingFormOpen ? (
                <form onSubmit={handleAdminSubmit} className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {editingId ? 'Editar enlace de partner' : 'Nuevo partner o app'}
                    </h3>
                    <button
                      type="button"
                      onClick={resetAdminForm}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Nombre
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={50}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ej. Make"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Tipo
                      </label>
                      <CustomSelect<PartnerKind>
                        ariaLabel="Tipo de partner"
                        value={kind}
                        onChange={(val) => setKind(val)}
                        options={[
                          { value: 'ecosystem', label: 'Ecosistema propio', hint: 'Apps creadas por tu equipo' },
                          { value: 'affiliate', label: 'Afiliado útil', hint: 'Enlace externo con comisión' },
                        ]}
                        menuMinWidth={225}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      URL de destino / enlace de afiliado (https://)
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={300}
                      value={destinationUrl}
                      onChange={(e) => setDestinationUrl(e.target.value)}
                      placeholder="https://www.make.com/en/register?pc=tu_codigo"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Cuota añade parámetros UTM automáticamente sin sobrescribir tus parámetros de afiliado.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Beneficio destacado
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={70}
                        value={benefit}
                        onChange={(e) => setBenefit(e.target.value)}
                        placeholder="Ej. 30 días gratis · Ahorra 20%"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Código promocional (opcional)
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        placeholder="Ej. CUOTA20"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Descripción útil (1 línea)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="Explica en lenguaje simple por qué ayuda al usuario"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Área
                      </label>
                      <CustomSelect<PartnerArea>
                        ariaLabel="Área"
                        variant="compact"
                        value={kind === 'ecosystem' ? 'ecosystem' : area}
                        disabled={kind === 'ecosystem'}
                        onChange={(val) => setArea(val)}
                        options={ALLOWED_PARTNER_AREAS.map((a) => ({
                          value: a,
                          label: partnerAreaLabel(a),
                        }))}
                        menuMinWidth={195}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Dominio (logo)
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        placeholder="make.com"
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Texto del botón
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={36}
                        value={ctaLabel}
                        onChange={(e) => setCtaLabel(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Prioridad (0-100)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={priority}
                        onChange={(e) => setPriority(Number(e.target.value) || 0)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Apps que activan esta sugerencia (serviceKeys)
                      </label>
                      <input
                        type="text"
                        value={matchKeysCsv}
                        onChange={(e) => setMatchKeysCsv(e.target.value)}
                        placeholder="zapier, make, n8n"
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={(e) => setActive(e.target.checked)}
                        className="w-4 h-4 rounded accent-slate-900 dark:accent-white"
                      />
                      Visible para todos los usuarios
                    </label>
                  </div>

                  {formError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={resetAdminForm}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? 'Guardando...' : 'Guardar en Firestore'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pega tus enlaces reales de afiliado y actualiza códigos en tiempo real para todos los usuarios.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        resetAdminForm();
                        setEditingFormOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Nuevo enlace
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-b border-slate-100 dark:border-slate-800/80">
                    {offers.map((offer) => {
                      const clicks = clickStats.byOffer.get(offer.id) || 0;
                      return (
                        <div
                          key={offer.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <BrandLogo
                              serviceKey={offer.serviceKey}
                              name={offer.name}
                              domain={offer.domain}
                              color={offer.color}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {offer.name}
                                {!offer.active && (
                                  <span className="font-normal text-slate-400 ms-1.5">· Oculto</span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                                {offer.destinationUrl}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              {clicks} {clicks === 1 ? 'clic' : 'clics'}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditOffer(offer)}
                              aria-label={`Editar ${offer.name}`}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteId === offer.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteOffer(offer);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 text-white cursor-pointer"
                              >
                                Confirmar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(offer.id)}
                                aria-label={`Restaurar o eliminar ${offer.name}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
                </div>
              )}
            />
          )}
        </div>
      </div>
    </div>
  );
}

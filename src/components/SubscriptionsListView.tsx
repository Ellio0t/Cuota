import { useMemo, useState } from 'react';
import { Download, ExternalLink, Pause, Play, Plus, Search, Trash2 } from 'lucide-react';
import { FEATURED_BRANDS } from '../data/brandCatalog';
import {
  exportSubscriptionsToCsv,
  getMonthlyEquivalent,
} from '../lib/billing';
import { useI18n } from '../lib/i18n';
import { localizeBrandTagline, localizePartnerOffer } from '../lib/partnerI18n';
import { buildPartnerOutboundUrl } from '../lib/partners';
import type {
  BrandCatalogItem,
  CurrencyCode,
  PartnerOffer,
  PartnerPlacement,
  Subscription,
  SubscriptionCategory,
} from '../types';
import { BrandLogo } from './BrandLogo';

interface SubscriptionsListViewProps {
  subscriptions: Subscription[];
  partnerOffers: PartnerOffer[];
  defaultCurrency: CurrencyCode;
  onSelectSubscription: (sub: Subscription) => void;
  onToggleStatus: (sub: Subscription) => void;
  onDeleteSubscription: (sub: Subscription) => void;
  onNewSubscription: (presetBrand?: BrandCatalogItem) => void;
  onOpenBenefits: () => void;
  onTrackPartnerClick: (offer: PartnerOffer, placement: PartnerPlacement) => void;
}

export function SubscriptionsListView({
  subscriptions,
  partnerOffers,
  defaultCurrency,
  onSelectSubscription,
  onToggleStatus,
  onDeleteSubscription,
  onNewSubscription,
  onOpenBenefits,
  onTrackPartnerClick,
}: SubscriptionsListViewProps) {
  const { t, lang, monthsShort, catLabel, cycleLabel, fmtMoney } = useI18n();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SubscriptionCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const presentCategories = useMemo(() => {
    const set = new Set<SubscriptionCategory>();
    subscriptions.forEach((s) => set.add(s.category));
    return Array.from(set);
  }, [subscriptions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions
      .filter((sub) => {
        if (categoryFilter !== 'all' && sub.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
        if (q) {
          return (
            sub.name.toLowerCase().includes(q) ||
            sub.domain.toLowerCase().includes(q) ||
            sub.paymentMethod.toLowerCase().includes(q) ||
            catLabel(sub.category).toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => getMonthlyEquivalent(b) - getMonthlyEquivalent(a));
  }, [subscriptions, search, categoryFilter, statusFilter, catLabel]);

  const totalMonthlyEq = filtered.reduce((acc, s) => acc + getMonthlyEquivalent(s), 0);

  return (
    <section className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80"
            role="group"
            aria-label={t.filterByStatusAria}
          >
            {(
              [
                { id: 'all', label: t.filterAll },
                { id: 'active', label: t.filterActive },
                { id: 'paused', label: t.filterPaused },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#13161E] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {subscriptions.length > 0 && (
            <button
              type="button"
              onClick={() => exportSubscriptionsToCsv(filtered)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-[#13161E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportCsv}
            </button>
          )}
        </div>
      </div>

      {/* Category segmented filter strip */}
      {presentCategories.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {t.allCategories}
          </button>
          {presentCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {catLabel(cat)}
            </button>
          ))}
        </div>
      )}

      {/* Table container */}
      <div className="bg-white dark:bg-[#13161E] rounded-3xl border border-slate-200/90 dark:border-slate-800/90 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-white mb-1">
              {subscriptions.length === 0 ? t.noSubsTitle : t.noMatchesTitle}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              {subscriptions.length === 0 ? t.noSubsDesc : t.noMatchesDesc}
            </p>
            <button
              type="button"
              onClick={() => onNewSubscription()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.addSubscription}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 ps-6 pe-4">{t.colService}</th>
                  <th className="py-3.5 px-4 hidden sm:table-cell">{t.colCategory}</th>
                  <th className="py-3.5 px-4 hidden md:table-cell">{t.colBilling}</th>
                  <th className="py-3.5 px-4 hidden lg:table-cell">{t.colMethod}</th>
                  <th className="py-3.5 px-4 text-end">{t.colPrice}</th>
                  <th className="py-3.5 ps-4 pe-6 text-end">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filtered.map((sub) => {
                  const isPaused = sub.status === 'paused';
                  const confirmingDelete = confirmDeleteId === sub.id;
                  return (
                    <tr
                      key={sub.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-3.5 ps-6 pe-4">
                        <button
                          type="button"
                          onClick={() => onSelectSubscription(sub)}
                          className="flex items-center gap-3.5 text-start min-w-0 cursor-pointer group"
                        >
                          <BrandLogo
                            serviceKey={sub.serviceKey}
                            name={sub.name}
                            domain={sub.domain}
                            color={sub.color}
                            size="md"
                            className={`shadow-sm ${isPaused ? 'opacity-50 grayscale' : ''}`}
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors ${
                                isPaused
                                  ? 'text-slate-500 dark:text-slate-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {sub.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {sub.domain || t.customService}
                              {isPaused ? ` · ${t.pausedLabel}` : ''}
                            </p>
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-600 dark:text-slate-300 hidden sm:table-cell whitespace-nowrap">
                        {catLabel(sub.category)}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-600 dark:text-slate-300 hidden md:table-cell whitespace-nowrap">
                        <span>{cycleLabel(sub.billingCycle)}</span>
                        <span className="text-slate-400 dark:text-slate-500">
                          {' · '}
                          {sub.billingCycle === 'yearly'
                            ? `${sub.billingDay} ${monthsShort[sub.billingMonth - 1]}`
                            : `${t.dayPrefix} ${sub.billingDay}`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-500 dark:text-slate-400 hidden lg:table-cell whitespace-nowrap">
                        {sub.paymentMethod || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-end whitespace-nowrap">
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {fmtMoney(sub.price, sub.currency)}
                        </p>
                        {sub.billingCycle !== 'monthly' && !isPaused && (
                          <p className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                            {fmtMoney(getMonthlyEquivalent(sub), sub.currency)}{t.perMonthShort}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 ps-4 pe-6 text-end whitespace-nowrap">
                        {confirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSubscription(sub);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                            >
                              {t.deleteConfirm}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {t.cancel}
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleStatus(sub)}
                              aria-label={isPaused ? `${t.reactivate} ${sub.name}` : `${t.pause} ${sub.name}`}
                              title={isPaused ? t.reactivate : t.pause}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              {isPaused ? (
                                <Play className="w-3.5 h-3.5" />
                              ) : (
                                <Pause className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(sub.id)}
                              aria-label={`${t.delete} ${sub.name}`}
                              title={t.delete}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="px-6 py-3.5 bg-slate-50/70 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                {filtered.length}{' '}
                {filtered.length === 1 ? t.subShownSingular : t.subShownPlural}
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                {t.activeMonthlyEq}: {fmtMoney(totalMonthlyEq, defaultCurrency)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Subtle featured apps discovery strip (Own Ecosystem) */}
      <div className="pt-2">
        <div className="flex items-baseline justify-between mb-3 px-1 gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {t.ecosystemTitle}
          </h3>
          <button
            type="button"
            onClick={onOpenBenefits}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white underline underline-offset-4 whitespace-nowrap cursor-pointer"
          >
            {t.viewAllBenefits}
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FEATURED_BRANDS.map((brand) => {
            const alreadyAdded = subscriptions.some(
              (s) => s.serviceKey === brand.key || s.name.toLowerCase() === brand.name.toLowerCase()
            );
            const rawEcoOffer = partnerOffers.find(
              (o) => o.active && o.kind === 'ecosystem' && o.serviceKey === brand.key
            );
            const ecoOffer = rawEcoOffer ? localizePartnerOffer(rawEcoOffer, lang) : undefined;
            return (
              <div
                key={brand.key}
                className="p-4 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3.5">
                  <BrandLogo
                    serviceKey={brand.key}
                    name={brand.name}
                    domain={brand.domain}
                    color={brand.color}
                    size="lg"
                    className="shadow-sm shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {brand.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {localizeBrandTagline(brand.key, brand.tagline, lang)}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 truncate mt-1">
                      {ecoOffer ? ecoOffer.benefit : `${fmtMoney(brand.defaultPrice, defaultCurrency)}${t.perMonthShort}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  {ecoOffer ? (
                    <a
                      href={buildPartnerOutboundUrl(ecoOffer, 'list')}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onTrackPartnerClick(ecoOffer, 'list')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                    >
                      <span>{ecoOffer.promoCode ? `${t.codeLabel} ${ecoOffer.promoCode}` : t.viewBenefit}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {fmtMoney(brand.defaultPrice, defaultCurrency)}{t.perMonthShort}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onNewSubscription(brand)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {alreadyAdded ? t.addAnother : t.add}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}


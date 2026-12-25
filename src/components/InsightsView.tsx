import { useMemo } from 'react';
import { CreditCard, ExternalLink, Gift, Wallet } from 'lucide-react';
import {
  CATEGORY_COLORS,
  getMonthlyChargeForCalendar,
  getMonthlyEquivalent,
  getYearlyEquivalent,
} from '../lib/billing';
import { useI18n } from '../lib/i18n';
import { localizePartnerOffer } from '../lib/partnerI18n';
import { buildPartnerOutboundUrl, getContextualPartnerOffers } from '../lib/partners';
import { formatPaymentMethodLabel } from '../lib/validation';
import type {
  CurrencyCode,
  LegalTab,
  PartnerOffer,
  PartnerPlacement,
  PaymentMethod,
  Subscription,
  SubscriptionCategory,
} from '../types';
import { BrandLogo } from './BrandLogo';

interface InsightsViewProps {
  year: number;
  subscriptions: Subscription[];
  paymentMethods: PaymentMethod[];
  partnerOffers: PartnerOffer[];
  defaultCurrency: CurrencyCode;
  monthlyBudget: number;
  onUpdateBudget: (value: number) => void;
  onOpenWallet: () => void;
  onOpenBenefits: () => void;
  onTrackPartnerClick: (offer: PartnerOffer, placement: PartnerPlacement) => void;
  onOpenLegal: (tab: LegalTab) => void;
  onSelectSubscription: (sub: Subscription) => void;
}

export function InsightsView({
  year,
  subscriptions,
  paymentMethods,
  partnerOffers,
  defaultCurrency,
  monthlyBudget,
  onUpdateBudget,
  onOpenWallet,
  onOpenBenefits,
  onTrackPartnerClick,
  onOpenLegal,
  onSelectSubscription,
}: InsightsViewProps) {
  const { t, lang, monthsShort, catLabel, pmTypeLabel, fmtMoney } = useI18n();
  const activeSubs = useMemo(
    () => subscriptions.filter((s) => s.status === 'active'),
    [subscriptions]
  );

  const monthlyEqTotal = useMemo(
    () => activeSubs.reduce((sum, s) => sum + getMonthlyEquivalent(s), 0),
    [activeSubs]
  );

  const yearlyTotal = useMemo(
    () => activeSubs.reduce((sum, s) => sum + getYearlyEquivalent(s), 0),
    [activeSubs]
  );

  const averagePerSub = activeSubs.length > 0 ? monthlyEqTotal / activeSubs.length : 0;

  const mostExpensive = useMemo(() => {
    if (activeSubs.length === 0) return null;
    return [...activeSubs].sort((a, b) => getMonthlyEquivalent(b) - getMonthlyEquivalent(a))[0];
  }, [activeSubs]);

  const byCategory = useMemo(() => {
    const map = new Map<SubscriptionCategory, { total: number; count: number }>();
    for (const sub of activeSubs) {
      const prev = map.get(sub.category) || { total: 0, count: 0 };
      map.set(sub.category, {
        total: prev.total + getMonthlyEquivalent(sub),
        count: prev.count + 1,
      });
    }
    return Array.from(map.entries())
      .map(([category, info]) => ({
        category,
        total: info.total,
        count: info.count,
        pct: monthlyEqTotal > 0 ? (info.total / monthlyEqTotal) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [activeSubs, monthlyEqTotal]);

  const monthlyProjection = useMemo(() => {
    return Array.from({ length: 12 }, (_, mIdx) => {
      const total = activeSubs.reduce(
        (sum, s) => sum + getMonthlyChargeForCalendar(s, year, mIdx),
        0
      );
      return { monthIndex: mIdx, label: monthsShort[mIdx], total };
    });
  }, [activeSubs, year, monthsShort]);

  const maxMonthTotal = Math.max(1, ...monthlyProjection.map((m) => m.total));

  const byPaymentMethod = useMemo(() => {
    const pmByLabel = new Map<string, PaymentMethod>();
    for (const pm of paymentMethods) {
      pmByLabel.set(formatPaymentMethodLabel(pm).toLowerCase(), pm);
      pmByLabel.set(pm.alias.toLowerCase(), pm);
    }

    const groups = new Map<
      string,
      { label: string; subLabel: string; color: string; last4: string; total: number; count: number }
    >();

    for (const sub of activeSubs) {
      if (sub.isIncomingShared) continue;
      const rawLabel = (sub.paymentMethod || '').trim();
      const matched = rawLabel ? pmByLabel.get(rawLabel.toLowerCase()) : undefined;
      const key = matched ? `pm:${matched.id}` : rawLabel ? `raw:${rawLabel.toLowerCase()}` : 'none';
      const existing = groups.get(key);
      const amt = getMonthlyEquivalent(sub);
      if (existing) {
        existing.total += amt;
        existing.count += 1;
      } else {
        groups.set(key, {
          label: matched ? matched.alias : rawLabel || t.noMethodAssigned,
          subLabel: matched
            ? `${matched.institution} · ${pmTypeLabel(matched.type)}`
            : rawLabel
            ? t.manualRef
            : t.assignCardOrBank,
          color: matched?.color || '#64748B',
          last4: matched?.last4 || '',
          total: amt,
          count: 1,
        });
      }
    }

    return Array.from(groups.entries())
      .map(([key, info]) => ({
        key,
        ...info,
        pct: monthlyEqTotal > 0 ? (info.total / monthlyEqTotal) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [activeSubs, paymentMethods, monthlyEqTotal, pmTypeLabel, t.noMethodAssigned, t.manualRef, t.assignCardOrBank]);

  const currentMonthIdx = new Date().getFullYear() === year ? new Date().getMonth() : -1;

  return (
    <section className="space-y-6">
      {/* Top 4-column summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.insightsMonthlyEq}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {fmtMoney(monthlyEqTotal, defaultCurrency)}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            {activeSubs.length} {activeSubs.length === 1 ? t.activeSingular : t.activePlural}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.insightsYearlyProj}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {fmtMoney(yearlyTotal, defaultCurrency)}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            {t.includesYearlyQuarterly}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.insightsAvgService}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {fmtMoney(averagePerSub, defaultCurrency)}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            {t.avgMonthlyCost}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.monthlyBudget}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={1000000}
              step="5"
              value={monthlyBudget || ''}
              onChange={(e) => {
                const v = Number(e.target.value);
                onUpdateBudget(Number.isFinite(v) && v >= 0 ? v : 0);
              }}
              placeholder={t.noLimit}
              aria-label={t.monthlyBudget}
              className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">
            {monthlyBudget > 0
              ? monthlyEqTotal > monthlyBudget
                ? `${t.overBudgetBy} ${fmtMoney(monthlyEqTotal - monthlyBudget, defaultCurrency)}`
                : `${t.availableBudget}: ${fmtMoney(monthlyBudget - monthlyEqTotal, defaultCurrency)}`
              : t.optionalBudgetHint}
          </p>
        </div>
      </div>

      {/* Main 2-column analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 12-month bar chart */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90">
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {t.cashFlowYear.replace('{year}', String(year))}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.cashFlowDesc}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2 sm:gap-3 items-end h-52 pt-4">
            {monthlyProjection.map((item) => {
              const heightPct = item.total > 0 ? Math.max(8, (item.total / maxMonthTotal) * 100) : 2;
              const isCurrent = item.monthIndex === currentMonthIdx;
              const overBudget = monthlyBudget > 0 && item.total > monthlyBudget;
              return (
                <div
                  key={item.monthIndex}
                  className="flex flex-col items-center justify-end h-full gap-2 group"
                  title={`${item.label}: ${fmtMoney(item.total, defaultCurrency)}`}
                >
                  <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {fmtMoney(item.total, defaultCurrency)}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        overBudget
                          ? 'bg-rose-500 dark:bg-rose-400'
                          : isCurrent
                          ? 'bg-blue-600 dark:bg-blue-500'
                          : item.total > 0
                          ? 'bg-slate-800/85 dark:bg-slate-200/85 group-hover:bg-blue-600 dark:group-hover:bg-blue-400'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      isCurrent
                        ? 'text-blue-600 dark:text-blue-400 font-semibold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category breakdown */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90 flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.categoryDistribution}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-6">
            {t.categoryDistDesc}
          </p>

          {byCategory.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500 py-8">
              {t.addSubsForBreakdown}
            </div>
          ) : (
            <div className="space-y-4 flex-1">
              {byCategory.map((row) => (
                <div key={row.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {catLabel(row.category)}
                      <span className="text-xs text-slate-400 dark:text-slate-500 ms-1.5">
                        · {row.count}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {fmtMoney(row.total, defaultCurrency)}
                      <span className="text-xs font-normal text-slate-400 dark:text-slate-500 ms-1.5">
                        {row.pct.toFixed(0)}%
                      </span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, row.pct)}%`,
                        backgroundColor: CATEGORY_COLORS[row.category],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {mostExpensive && (
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.heaviestSub}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectSubscription(mostExpensive)}
                  className="mt-1.5 inline-flex items-center gap-2.5 text-start cursor-pointer group"
                >
                  <BrandLogo
                    serviceKey={mostExpensive.serviceKey}
                    name={mostExpensive.name}
                    domain={mostExpensive.domain}
                    color={mostExpensive.color}
                    size="sm"
                  />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                    {mostExpensive.name}
                  </span>
                </button>
              </div>
              <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white shrink-0">
                {fmtMoney(getMonthlyEquivalent(mostExpensive), defaultCurrency)}{t.perMonthShort}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Debit breakdown by bank, card, or digital wallet */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              {t.debitsByCard}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.debitsByCardDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenWallet}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" />
            {t.manageWallet}
          </button>
        </div>

        {byPaymentMethod.length === 0 ? (
          <p className="text-sm text-slate-400 dark:text-slate-500 py-4">
            {t.assignWalletHint}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {byPaymentMethod.map((row) => (
              <div
                key={row.key}
                className="p-4 rounded-2xl bg-slate-50/70 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-7 rounded-md text-white text-[9px] font-bold font-mono tabular-nums flex items-center justify-center shrink-0"
                    style={{ backgroundColor: row.color }}
                  >
                    {row.last4 ? `··${row.last4}` : 'PAY'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {row.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {row.subLabel} · {row.count} {row.count === 1 ? t.chargeSingular : t.chargeWordPlural}
                    </p>
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {fmtMoney(row.total, defaultCurrency)}
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {row.pct.toFixed(0)}% {t.ofMonth}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, row.pct)}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contextual Savings & Own Ecosystem Recommendations */}
      {(() => {
        const matched = getContextualPartnerOffers(subscriptions, partnerOffers, 3);
        if (matched.length === 0) return null;
        return (
          <div className="p-6 rounded-3xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Gift className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  {t.savingsOpportunities}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.savingsOpportunitiesDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenBenefits}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {t.viewAllBenefits}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {matched.map(({ offer: rawOffer, reason }) => {
                const offer = localizePartnerOffer(rawOffer, lang);
                const href = buildPartnerOutboundUrl(offer, 'insights');
                const isAff = offer.kind === 'affiliate';
                return (
                  <div
                    key={offer.id}
                    className="p-4 rounded-2xl bg-slate-50/70 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        <BrandLogo
                          serviceKey={offer.serviceKey}
                          name={offer.name}
                          domain={offer.domain}
                          color={offer.color}
                          size="md"
                          className="shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {offer.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {offer.kind === 'ecosystem' ? t.fromCuotaTeam : t.affiliateLink}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {offer.benefit}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {reason}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/80">
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {offer.promoCode ? `${t.codeLabel}: ${offer.promoCode}` : offer.domain}
                      </span>
                      <a
                        href={href}
                        target="_blank"
                        rel={isAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}
                        onClick={() => onTrackPartnerClick(offer, 'insights')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400 whitespace-nowrap shrink-0"
                      >
                        <span>{offer.ctaLabel}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {t.transparencyNote}{' '}
              <button
                type="button"
                onClick={() => onOpenLegal('disclosure')}
                className="underline underline-offset-2 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
              >
                {t.transparencyLink}
              </button>
            </p>
          </div>
        );
      })()}
    </section>
  );
}


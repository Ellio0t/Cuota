import { useState } from 'react';
import { Check, Edit3, ExternalLink, Pause, Play, Share2, Trash2, X } from 'lucide-react';
import {
  getMonthlyEquivalent,
  getYearlyEquivalent,
  monthKey,
} from '../lib/billing';
import { useI18n } from '../lib/i18n';
import { localizePartnerOffer } from '../lib/partnerI18n';
import { buildPartnerOutboundUrl, getOfferForSubscription } from '../lib/partners';
import type { PartnerOffer, PartnerPlacement, Subscription } from '../types';
import { BrandLogo } from './BrandLogo';
import { ParticipantsQuotaList } from './ParticipantsQuotaList';

interface SubscriptionDetailDrawerProps {
  subscription: Subscription | null;
  partnerOffers: PartnerOffer[];
  year: number;
  monthIndex0: number;
  currentUserEmail?: string | null;
  currentUserUid?: string | null;
  onClose: () => void;
  onEdit: (sub: Subscription) => void;
  onShare: (sub: Subscription) => void;
  onTogglePaid: (sub: Subscription, targetMonthKey: string) => void;
  onToggleMemberPaid: (sub: Subscription, memberEmail: string, targetMonthKey: string) => void;
  onToggleStatus: (sub: Subscription) => void;
  onDelete: (sub: Subscription) => void;
  onTrackPartnerClick: (offer: PartnerOffer, placement: PartnerPlacement) => void;
}

export function SubscriptionDetailDrawer({
  subscription,
  partnerOffers,
  year,
  monthIndex0,
  currentUserEmail,
  currentUserUid,
  onClose,
  onEdit,
  onShare,
  onTogglePaid,
  onToggleMemberPaid,
  onToggleStatus,
  onDelete,
  onTrackPartnerClick,
}: SubscriptionDetailDrawerProps) {
  const { t, lang, monthsShort, catLabel, cycleLabel, cycleShortLabel, fmtMoney } = useI18n();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!subscription) return null;

  const currentKey = monthKey(year, monthIndex0);
  const isPaidThisMonth = subscription.paidMonths.includes(currentKey);
  const isPaused = subscription.status === 'paused';

  // Recent 6 months ending at the currently viewed month
  const historyMonths = Array.from({ length: 6 }, (_, idx) => {
    const offset = idx - 5;
    const d = new Date(year, monthIndex0 + offset, 1);
    const key = monthKey(d.getFullYear(), d.getMonth());
    return {
      key,
      label: monthsShort[d.getMonth()],
      year: d.getFullYear(),
      paid: subscription.paidMonths.includes(key),
    };
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${t.subDetailTitle}: ${subscription.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmingDelete(false);
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md h-full bg-white dark:bg-[#13161E] border-s border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.subDetailTitle}
          </span>
          <button
            type="button"
            onClick={() => {
              setConfirmingDelete(false);
              onClose();
            }}
            aria-label={t.closePanel}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Identity */}
          <div className="flex items-start gap-4">
            <BrandLogo
              serviceKey={subscription.serviceKey}
              name={subscription.name}
              domain={subscription.domain}
              color={subscription.color}
              size="xl"
              className="shadow-md"
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                {subscription.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {catLabel(subscription.category)}
                {subscription.domain ? ` · ${subscription.domain}` : ''}
                {isPaused ? ` · ${t.pausedStatus}` : ` · ${t.activeStatus}`}
              </p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-3">
                {fmtMoney(subscription.price, subscription.currency)}
                <span className="text-sm font-normal font-sans text-slate-400 dark:text-slate-500 ms-1">
                  {cycleShortLabel(subscription.billingCycle)}
                </span>
              </p>
            </div>
          </div>

          {/* Primary actions: Mark as paid + Share & Alerts */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onTogglePaid(subscription, currentKey)}
              className={`w-full py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isPaidThisMonth
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 dark:hover:bg-emerald-500/20'
                  : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100'
              }`}
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              {isPaidThisMonth
                ? `${t.paidInMonth} ${monthsShort[monthIndex0]} ${year}`
                : `${t.markPaidMonth} (${monthsShort[monthIndex0]} ${year})`}
            </button>

            <button
              type="button"
              onClick={() => onShare(subscription)}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              {subscription.isShared && (subscription.sharedWithEmails?.length || 0) > 0
                ? `${t.sharedLabel} (${1 + (subscription.sharedWithEmails?.length || 0)}) · ${t.sharedEmailAlerts}`
                : t.shareAndAlerts}
            </button>
          </div>

          {/* Participants & per-member cuota checkmarks */}
          {subscription.isShared && (subscription.sharedWithEmails?.length || 0) > 0 && (
            <ParticipantsQuotaList
              subscription={subscription}
              targetMonthKey={currentKey}
              monthIndex0={monthIndex0}
              currentUserEmail={currentUserEmail}
              currentUserUid={currentUserUid}
              onToggleMemberPaid={onToggleMemberPaid}
            />
          )}

          {/* Details list */}
          <dl className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-b border-slate-100 dark:border-slate-800/80 text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.cycleLabel}</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {cycleLabel(subscription.billingCycle)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.billingDayLabel}</dt>
              <dd className="font-medium font-mono tabular-nums text-slate-900 dark:text-white">
                {subscription.billingCycle === 'yearly'
                  ? `${subscription.billingDay} ${monthsShort[subscription.billingMonth - 1]}`
                  : t.billingDayCycleDesc.replace('{day}', String(subscription.billingDay))}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.monthlyEquivalent}</dt>
              <dd className="font-medium font-mono tabular-nums text-slate-900 dark:text-white">
                {fmtMoney(getMonthlyEquivalent(subscription), subscription.currency)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.estimatedYearlyCost}</dt>
              <dd className="font-medium font-mono tabular-nums text-slate-900 dark:text-white">
                {fmtMoney(getYearlyEquivalent(subscription), subscription.currency)}
              </dd>
            </div>
            {!subscription.isIncomingShared && (
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{t.paymentMethodLabel}</dt>
                <dd className="font-medium text-slate-900 dark:text-white truncate">
                  {subscription.paymentMethod || t.unspecified}
                </dd>
              </div>
            )}
          </dl>

          {/* Subtle contextual savings / ecosystem tip (only when directly relevant) */}
          {(() => {
            const match = getOfferForSubscription(subscription, partnerOffers);
            if (!match) return null;
            const { offer: rawOffer, reason } = match;
            const offer = localizePartnerOffer(rawOffer, lang);
            const href = buildPartnerOutboundUrl(offer, 'drawer');
            const isAff = offer.kind === 'affiliate';
            return (
              <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                <BrandLogo
                  serviceKey={offer.serviceKey}
                  name={offer.name}
                  domain={offer.domain}
                  color={offer.color}
                  size="sm"
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {offer.name} ·{' '}
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {offer.benefit}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {reason}
                    {offer.promoCode ? ` · ${t.codeLabel} ${offer.promoCode}` : ''}
                    {isAff ? ` · ${t.affiliatesShort}` : ''}
                  </p>
                </div>
                <a
                  href={href}
                  target="_blank"
                  rel={isAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}
                  onClick={() => onTrackPartnerClick(offer, 'drawer')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  <span>{t.viewAction}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            );
          })()}

          {/* 6-month payment history toggle */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
              {t.paymentHistoryHint}
            </p>
            <div className="grid grid-cols-6 gap-2">
              {historyMonths.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onTogglePaid(subscription, item.key)}
                  className={`py-2.5 px-1 rounded-xl border text-center transition-colors cursor-pointer ${
                    item.paid
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500'
                  }`}
                >
                  <span className="block text-[11px] font-semibold leading-tight">
                    {item.label}
                  </span>
                  <span className="block text-[10px] opacity-80 tabular-nums mt-0.5">
                    {String(item.year).slice(-2)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {subscription.notes && (
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t.notesLabel}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {subscription.notes}
              </p>
            </div>
          )}
        </div>

        {/* Footer actions (only owner can pause/delete/edit) */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          {subscription.isIncomingShared ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.sharedBy} {subscription.ownerName || subscription.ownerEmail}
            </p>
          ) : confirmingDelete ? (
            <div className="flex items-center justify-between w-full gap-3">
              <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {t.confirmDeleteQ}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(subscription);
                    setConfirmingDelete(false);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                >
                  {t.yesDelete}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleStatus(subscription)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {isPaused ? t.reactivate : t.pause}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.delete}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onEdit(subscription)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                {t.edit}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

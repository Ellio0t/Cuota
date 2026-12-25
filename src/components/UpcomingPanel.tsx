import { Check, Plus, X } from 'lucide-react';
import {
  getBillingDaysInMonth,
  monthKey,
} from '../lib/billing';
import { useI18n } from '../lib/i18n';
import type { CurrencyCode, Subscription } from '../types';
import { BrandLogo } from './BrandLogo';
import { CustomSelect } from './CustomSelect';

export type SortMode = 'date' | 'amount' | 'name';

interface UpcomingPanelProps {
  year: number;
  monthIndex0: number;
  subscriptions: Subscription[];
  selectedDay: number | null;
  sortMode: SortMode;
  defaultCurrency: CurrencyCode;
  monthlyBudget: number;
  monthlyTotal: number;
  onChangeSort: (mode: SortMode) => void;
  onClearSelectedDay: () => void;
  onSelectSubscription: (sub: Subscription) => void;
  onTogglePaid: (sub: Subscription, targetMonthKey: string) => void;
  onNewSubscription: (presetDay?: number) => void;
}

interface OccurrenceRow {
  key: string;
  sub: Subscription;
  day: number;
  isPaid: boolean;
  statusLabel: string;
  statusTone: 'paid' | 'today' | 'upcoming' | 'past';
}

export function UpcomingPanel({
  year,
  monthIndex0,
  subscriptions,
  selectedDay,
  sortMode,
  defaultCurrency,
  monthlyBudget,
  monthlyTotal,
  onChangeSort,
  onClearSelectedDay,
  onSelectSubscription,
  onTogglePaid,
  onNewSubscription,
}: UpcomingPanelProps) {
  const {
    t,
    locale,
    months,
    cycleShortLabel,
    fmtMoney,
    fmtChargeDate,
    fmtMonthDay,
  } = useI18n();
  const mKey = monthKey(year, monthIndex0);
  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() === monthIndex0;
  const todayDate = now.getDate();

  const occurrences: OccurrenceRow[] = [];
  for (const sub of subscriptions) {
    const days = getBillingDaysInMonth(sub, year, monthIndex0);
    const isPaid = sub.paidMonths.includes(mKey);
    for (const day of days) {
      if (selectedDay !== null && day !== selectedDay) continue;
      let statusLabel = t.statusUpcoming;
      let statusTone: OccurrenceRow['statusTone'] = 'upcoming';
      if (isPaid) {
        statusLabel = t.statusPaid;
        statusTone = 'paid';
      } else if (isCurrentMonth && day === todayDate) {
        statusLabel = t.statusToday;
        statusTone = 'today';
      } else if (
        year < now.getFullYear() ||
        (year === now.getFullYear() && monthIndex0 < now.getMonth()) ||
        (isCurrentMonth && day < todayDate)
      ) {
        statusLabel = t.statusPendingConfirm;
        statusTone = 'past';
      }
      occurrences.push({
        key: `${sub.id}-${day}`,
        sub,
        day,
        isPaid,
        statusLabel,
        statusTone,
      });
    }
  }

  occurrences.sort((a, b) => {
    if (sortMode === 'amount') return b.sub.price - a.sub.price || a.day - b.day;
    if (sortMode === 'name') return a.sub.name.localeCompare(b.sub.name, locale);
    return a.day - b.day || a.sub.name.localeCompare(b.sub.name, locale);
  });

  const budgetRatio = monthlyBudget > 0 ? Math.min(1, monthlyTotal / monthlyBudget) : 0;
  const overBudget = monthlyBudget > 0 && monthlyTotal > monthlyBudget;

  return (
    <aside className="flex flex-col h-full pt-2 lg:pt-[20px]">
      <div className="flex flex-col flex-1 overflow-hidden lg:bg-white lg:dark:bg-[#13161E] lg:rounded-3xl lg:border lg:border-slate-200/90 lg:dark:border-slate-800/90 transition-colors duration-200">
        {/* Header */}
        <div className="px-1 lg:px-6 pt-2 lg:pt-5 pb-3 lg:pb-4 flex items-center justify-between gap-3 lg:border-b lg:border-slate-100 lg:dark:border-slate-800/70">
          <div className="min-w-0">
            <h3 className="text-[20px] lg:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {selectedDay !== null
                ? fmtMonthDay(selectedDay, monthIndex0 + 1)
                : t.upcoming}
            </h3>
            <p className="hidden lg:block text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {occurrences.length === 1
                ? `1 ${t.chargeSingle}`
                : `${occurrences.length} ${t.chargePlural} ${
                    selectedDay !== null ? t.thisDay : months[monthIndex0].toLowerCase()
                  }`}
            </p>
          </div>

          {selectedDay !== null ? (
            <button
              type="button"
              onClick={onClearSelectedDay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-200/80 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {t.viewAll}
            </button>
          ) : (
            <CustomSelect<SortMode>
              ariaLabel={t.sortAria}
              variant="pill"
              align="right"
              value={sortMode}
              onChange={(val) => onChangeSort(val)}
              options={[
                { value: 'date', label: t.sortDate, hint: t.sortDateHint },
                { value: 'amount', label: t.sortAmount, hint: t.sortAmountHint },
                { value: 'name', label: t.sortName, hint: t.sortNameHint },
              ]}
              menuMinWidth={210}
            />
          )}
        </div>

        {/* Optional budget progress line (quiet, clean) */}
        {monthlyBudget > 0 && selectedDay === null && (
          <div className="px-1 lg:px-6 py-3 lg:border-b lg:border-slate-100 lg:dark:border-slate-800/70">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                {t.monthlyBudget}
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  overBudget
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {fmtMoney(monthlyTotal, defaultCurrency)} / {fmtMoney(monthlyBudget, defaultCurrency)}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  overBudget
                    ? 'bg-rose-500'
                    : budgetRatio > 0.85
                    ? 'bg-amber-500'
                    : 'bg-blue-600 dark:bg-blue-500'
                }`}
                style={{ width: `${Math.round(budgetRatio * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200/60 dark:divide-slate-800/70">
          {occurrences.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {selectedDay !== null
                  ? t.noChargesToday
                  : t.noPaymentsInMonth.replace('{month}', months[monthIndex0].toLowerCase())}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                {selectedDay !== null
                  ? t.addRecurringForDate
                  : t.addServiceToSeeCalendar}
              </p>
              <button
                type="button"
                onClick={() => onNewSubscription(selectedDay ?? undefined)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.addSubscription}
              </button>
            </div>
          ) : (
            occurrences.map(({ key, sub, day, isPaid, statusLabel, statusTone }) => (
              <div
                key={key}
                className="group px-1 lg:px-6 py-3 flex items-center gap-3 hover:bg-slate-200/35 lg:hover:bg-slate-50/90 dark:hover:bg-slate-800/40 rounded-2xl lg:rounded-none transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectSubscription(sub)}
                  className="flex items-center gap-3.5 flex-1 min-w-0 text-start cursor-pointer"
                >
                  <BrandLogo
                    serviceKey={sub.serviceKey}
                    name={sub.name}
                    domain={sub.domain}
                    color={sub.color}
                    size="md"
                    className={`shadow-xs ${isPaid ? 'opacity-60' : ''}`}
                  />

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[15px] lg:text-sm font-semibold truncate ${
                        isPaid
                          ? 'text-slate-500 dark:text-slate-400 line-through decoration-slate-300 dark:decoration-slate-600'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {sub.name}
                    </p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 truncate flex items-center gap-1.5">
                      <span>{fmtChargeDate(year, monthIndex0, day)}</span>
                      {sub.isShared && (sub.sharedWithEmails?.length || 0) > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                            {t.sharedLabel} ({1 + (sub.sharedWithEmails?.length || 0)})
                          </span>
                        </>
                      )}
                      {statusTone !== 'upcoming' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              statusTone === 'paid'
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : statusTone === 'today'
                                ? 'text-blue-600 dark:text-blue-400 font-medium'
                                : 'text-amber-600 dark:text-amber-400 font-medium'
                            }
                          >
                            {statusLabel}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="text-end shrink-0">
                    <p
                      className={`text-[15px] lg:text-sm font-bold tabular-nums font-mono ${
                        isPaid
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {fmtMoney(sub.price, sub.currency)}
                    </p>
                    {sub.billingCycle !== 'monthly' && (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {cycleShortLabel(sub.billingCycle)}
                      </p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onTogglePaid(sub, mKey)}
                  aria-label={`${sub.name}: ${isPaid ? t.markAsPending : t.markAsPaid}`}
                  title={isPaid ? t.markAsPending : t.markAsPaid}
                  className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                    isPaid
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 text-transparent hover:border-emerald-500 hover:text-emerald-500'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}

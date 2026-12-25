import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  buildCalendarGrid,
  getBillingDaysInMonth,
  monthKey,
} from '../lib/billing';
import { useI18n } from '../lib/i18n';
import type { Subscription } from '../types';
import { BrandLogo } from './BrandLogo';

interface SubscriptionCalendarProps {
  year: number;
  monthIndex0: number;
  subscriptions: Subscription[];
  selectedDay: number | null;
  onSelectDay: (day: number | null) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  onQuickAddDay: (day: number) => void;
}

export function SubscriptionCalendar({
  year,
  monthIndex0,
  subscriptions,
  selectedDay,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  onQuickAddDay,
}: SubscriptionCalendarProps) {
  const { t, months, weekdaysShortMon } = useI18n();
  const cells = buildCalendarGrid(year, monthIndex0);
  const currentMonthKey = monthKey(year, monthIndex0);

  // Build map: dayOfMonth -> Subscription[]
  const subsByDay = new Map<number, Subscription[]>();
  for (const sub of subscriptions) {
    const days = getBillingDaysInMonth(sub, year, monthIndex0);
    for (const d of days) {
      const existing = subsByDay.get(d);
      if (existing) {
        existing.push(sub);
      } else {
        subsByDay.set(d, [sub]);
      }
    }
  }

  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() === monthIndex0;

  // 11 unified binding stations so each ring always plunges into the exact center of its punched hole
  const spiralCount = 11;

  return (
    <section
      aria-label={t.calendarAria
        .replace('{month}', months[monthIndex0])
        .replace('{year}', String(year))}
      className="relative pt-[20px] pb-3"
    >
      {/* Subtle stacked paper pages peeking underneath (signature tactile desk-calendar look) */}
      <div
        aria-hidden="true"
        className="absolute left-5 right-5 sm:left-7 sm:right-7 bottom-0.5 h-8 rounded-b-[26px] bg-white/90 dark:bg-[#0F1219] border border-slate-300/75 dark:border-slate-800/80 shadow-[0_6px_14px_-8px_rgba(15,23,42,0.16)]"
      />
      <div
        aria-hidden="true"
        className="absolute left-2.5 right-2.5 sm:left-3.5 sm:right-3.5 bottom-[7px] h-8 rounded-b-[28px] bg-white dark:bg-[#11151D] border border-slate-300/85 dark:border-slate-800/90 shadow-[0_6px_16px_-8px_rgba(15,23,42,0.14)]"
      />

      {/* Main calendar surface with crisp light-mode border + subtle ambient glow/shadow */}
      <div className="relative bg-white dark:bg-[#13161E] rounded-[28px] sm:rounded-3xl border border-slate-300/85 dark:border-slate-800/90 ring-1 ring-slate-900/[0.04] dark:ring-white/[0.03] shadow-[0_14px_36px_-14px_rgba(15,23,42,0.16),0_2px_10px_-2px_rgba(15,23,42,0.06),0_0_24px_-6px_rgba(59,130,246,0.10)] dark:shadow-[0_14px_38px_-16px_rgba(0,0,0,0.72)] transition-colors duration-200">
        {/* Unified spiral binding rail: card top edge aligns precisely with y=22 inside each SVG */}
        <div
          className="absolute -top-[20px] sm:-top-[22px] inset-x-4 sm:inset-x-9 flex items-start justify-between z-10 pointer-events-none"
          aria-hidden="true"
        >
          {Array.from({ length: spiralCount }).map((_, idx) => (
            <svg
              key={idx}
              viewBox="0 0 28 48"
              className="w-[20px] h-[35px] sm:w-[28px] sm:h-[48px] shrink-0 overflow-visible"
            >
              <defs>
                {/* Brushed steel metallic gradient (light mode) */}
                <linearGradient id={`coil-light-${idx}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#475569" />
                  <stop offset="28%" stopColor="#CBD5E1" />
                  <stop offset="50%" stopColor="#F8FAFC" />
                  <stop offset="72%" stopColor="#94A3B8" />
                  <stop offset="100%" stopColor="#334155" />
                </linearGradient>
                {/* Anodized titanium metallic gradient (dark mode) */}
                <linearGradient id={`coil-dark-${idx}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1E293B" />
                  <stop offset="26%" stopColor="#64748B" />
                  <stop offset="48%" stopColor="#E2E8F0" />
                  <stop offset="74%" stopColor="#475569" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
                {/* Soft vertical depth shade */}
                <linearGradient id={`coil-vshade-${idx}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0F172A" stopOpacity="0.28" />
                  <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.22" />
                  <stop offset="78%" stopColor="#0F172A" stopOpacity="0.10" />
                  <stop offset="100%" stopColor="#0F172A" stopOpacity="0.55" />
                </linearGradient>
              </defs>

              <ellipse
                cx="14"
                cy="36"
                rx="7.5"
                ry="4"
                className="fill-slate-900/12 dark:fill-black/55"
              />
              <circle
                cx="14"
                cy="34.5"
                r="7.1"
                className="fill-slate-300/70 dark:fill-slate-700/80"
              />
              <circle
                cx="14"
                cy="34.8"
                r="6.2"
                className="fill-[#2A3342] dark:fill-[#030508]"
              />
              <ellipse
                cx="14"
                cy="33.5"
                rx="5.4"
                ry="4.2"
                className="fill-[#0F172A] dark:fill-black"
              />
              <rect
                x="11.2"
                y="21"
                width="7.8"
                height="13.5"
                rx="3.9"
                className="fill-slate-900/15 dark:fill-black/50"
              />
              <rect
                x="10.4"
                y="2.5"
                width="7.2"
                height="19.5"
                rx="3.6"
                className="fill-slate-500/35 dark:fill-slate-950/60"
              />
              <rect
                x="10"
                y="3"
                width="8"
                height="32.5"
                rx="4"
                fill={`url(#coil-light-${idx})`}
                className="dark:hidden"
              />
              <rect
                x="10"
                y="3"
                width="8"
                height="32.5"
                rx="4"
                fill={`url(#coil-dark-${idx})`}
                className="hidden dark:block"
              />
              <rect
                x="10"
                y="3"
                width="8"
                height="32.5"
                rx="4"
                fill={`url(#coil-vshade-${idx})`}
              />
              <rect
                x="12.3"
                y="6"
                width="1.8"
                height="21"
                rx="0.9"
                className="fill-white/75 dark:fill-white/55"
              />
              <path
                d="M9.6 34.4c0 2.5 2 4.5 4.4 4.5s4.4-2 4.4-4.5c0-.3 0-.5-.1-.8-.7 1.6-2.3 2.7-4.3 2.7s-3.6-1.1-4.3-2.7c-.1.3-.1.5-.1.8z"
                className="fill-[#1E293B] dark:fill-[#030508]"
              />
            </svg>
          ))}
        </div>

        {/* Calendar Header Controls */}
        <div className="px-5 sm:px-7 pt-8 sm:pt-11 pb-3 sm:pb-4 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-[19px] sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {months[monthIndex0]}
            </h2>
            <span className="text-[19px] sm:text-2xl font-medium text-slate-400 dark:text-slate-500 tabular-nums">
              {year}
            </span>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={onJumpToday}
                className="px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.today}
              </button>
            )}
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label={t.prevMonth}
              className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label={t.nextMonth}
              className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Weekday labels */}
        <div className="grid grid-cols-7 px-3 sm:px-6 pt-1 pb-2">
          {weekdaysShortMon.map((label, idx) => (
            <div
              key={`${label}-${idx}`}
              className="text-center text-[11px] sm:text-xs font-medium text-slate-400 dark:text-slate-500 select-none"
            >
              {label}
            </div>
          ))}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7 gap-y-1.5 gap-x-0.5 sm:gap-2 px-3 sm:px-6 pb-5 sm:pb-6 pt-0.5">
          {cells.map((cell) => {
            const daySubs = cell.inCurrentMonth ? subsByDay.get(cell.day) || [] : [];
            const hasSubs = daySubs.length > 0;
            const isSelected = cell.inCurrentMonth && selectedDay === cell.day;
            const allPaid =
              hasSubs && daySubs.every((s) => s.paidMonths.includes(currentMonthKey));
            // Gentle playful alternating tilt inspired by the reference calendar
            const tiltClass =
              cell.day % 4 === 2
                ? '-rotate-[5deg] group-hover:rotate-0'
                : cell.day % 4 === 0
                ? 'rotate-[4deg] group-hover:rotate-0'
                : cell.day % 3 === 0
                ? 'rotate-[3deg] group-hover:rotate-0'
                : '-rotate-[3deg] group-hover:rotate-0';

            if (!cell.inCurrentMonth) {
              return (
                <div
                  key={cell.key}
                  className="aspect-square flex items-center justify-center text-[13px] sm:text-sm font-medium text-slate-300 dark:text-slate-700 tabular-nums select-none"
                >
                  {cell.day}
                </div>
              );
            }

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => {
                  if (hasSubs) {
                    onSelectDay(isSelected ? null : cell.day);
                  } else {
                    onQuickAddDay(cell.day);
                  }
                }}
                aria-label={
                  hasSubs
                    ? `${cell.day} ${months[monthIndex0]}: ${daySubs
                        .map((s) => s.name)
                        .join(', ')}`
                    : t.addSubOnDayAria.replace('{day}', String(cell.day))
                }
                className={`group relative aspect-square rounded-2xl flex flex-col items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-50/90 dark:bg-blue-500/15 ring-2 ring-blue-600 dark:ring-blue-400'
                    : hasSubs
                    ? 'hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                    : cell.isToday
                    ? 'bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700/70'
                    : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                }`}
              >
                {hasSubs ? (
                  <div className="relative flex items-center justify-center">
                    {daySubs.length === 1 ? (
                      <BrandLogo
                        serviceKey={daySubs[0].serviceKey}
                        name={daySubs[0].name}
                        domain={daySubs[0].domain}
                        color={daySubs[0].color}
                        size="lg"
                        className={`!w-[34px] !h-[34px] sm:!w-[46px] sm:!h-[46px] !rounded-[10px] sm:!rounded-[13px] shadow-[0_6px_14px_-4px_rgba(15,23,42,0.28)] dark:shadow-[0_6px_16px_-4px_rgba(0,0,0,0.65)] transition-transform duration-200 group-hover:scale-105 ${
                          isSelected ? 'rotate-0 scale-105' : tiltClass
                        } ${allPaid ? 'opacity-65' : ''}`}
                      />
                    ) : (
                      <div className="relative w-10 h-9 sm:w-14 sm:h-12 flex items-center justify-center">
                        <BrandLogo
                          serviceKey={daySubs[0].serviceKey}
                          name={daySubs[0].name}
                          domain={daySubs[0].domain}
                          color={daySubs[0].color}
                          size="md"
                          className="!w-7 !h-7 sm:!w-9 sm:!h-9 !rounded-[9px] sm:!rounded-[11px] absolute left-0 top-0.5 shadow-md ring-2 ring-white dark:ring-[#13161E] -rotate-6 group-hover:rotate-0 transition-transform"
                        />
                        <BrandLogo
                          serviceKey={daySubs[1].serviceKey}
                          name={daySubs[1].name}
                          domain={daySubs[1].domain}
                          color={daySubs[1].color}
                          size="md"
                          className="!w-7 !h-7 sm:!w-9 sm:!h-9 !rounded-[9px] sm:!rounded-[11px] absolute right-0 bottom-0.5 shadow-md ring-2 ring-white dark:ring-[#13161E] rotate-6 group-hover:rotate-0 transition-transform"
                        />
                      </div>
                    )}

                    {/* Day number badge tucked into lower-right corner */}
                    <span
                      className={`absolute -bottom-1.5 -right-1.5 min-w-[18px] h-[18px] sm:min-w-[20px] sm:h-[20px] px-1 rounded-full flex items-center justify-center text-[10px] sm:text-[11px] font-bold tabular-nums shadow-sm border transition-colors ${
                        allPaid
                          ? 'bg-emerald-600 text-white border-white dark:border-[#13161E]'
                          : isSelected
                          ? 'bg-blue-600 text-white border-white dark:border-[#13161E]'
                          : 'bg-white text-slate-900 border-slate-200 dark:bg-[#1E2433] dark:text-slate-100 dark:border-slate-700'
                      }`}
                    >
                      {allPaid ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : cell.day}
                    </span>

                    {daySubs.length > 2 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                        +{daySubs.length - 2}
                      </span>
                    )}
                  </div>
                ) : (
                  <>
                    <span
                      className={`text-[14px] sm:text-[15px] font-semibold tabular-nums transition-opacity ${
                        cell.isToday
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-800 dark:text-slate-200 group-hover:opacity-0'
                      }`}
                    >
                      {cell.day}
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 dark:text-slate-500"
                    >
                      <Plus className="w-4 h-4" />
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import type { User } from 'firebase/auth';
import { Cloud, Gift, LogOut, Moon, Sun, Users, Wallet, X } from 'lucide-react';
import { CURRENCY_OPTIONS } from '../lib/billing';
import { LANGUAGE_OPTIONS, useI18n, type LanguagePreference } from '../lib/i18n';
import type { CurrencyCode, LegalTab, ThemeMode } from '../types';
import { CustomSelect } from './CustomSelect';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onToggleTheme: (next: ThemeMode) => void;
  defaultCurrency: CurrencyCode;
  onChangeCurrency: (next: CurrencyCode) => void;
  monthlyBudget: number;
  onUpdateBudget: (value: number) => void;
  onOpenWallet: () => void;
  onOpenSharedCalendars: () => void;
  onOpenBenefits: () => void;
  onOpenLegal: (tab: LegalTab) => void;
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function SettingsSheet({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  defaultCurrency,
  onChangeCurrency,
  monthlyBudget,
  onUpdateBudget,
  onOpenWallet,
  onOpenSharedCalendars,
  onOpenBenefits,
  onOpenLegal,
  user,
  authReady,
  authBusy,
  onSignIn,
  onSignOut,
}: SettingsSheetProps) {
  const { lang, langPreference, setLangPreference, t, fmtMoney } = useI18n();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-sm bg-white dark:bg-[#13161E] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2
            id="settings-sheet-title"
            className="text-base font-bold text-slate-900 dark:text-white"
          >
            {t.preferences}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closePreferences}
            className="w-8 h-8 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Theme */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {t.appearance}
          </span>
          <div
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90"
            role="group"
            aria-label={t.themeGroupAria}
          >
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              {t.light}
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#13161E] text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              {t.dark}
            </button>
          </div>
        </div>

        {/* Currency */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {t.mainCurrency}
          </span>
          <CustomSelect<CurrencyCode>
            ariaLabel={t.mainCurrency}
            variant="compact"
            align="right"
            value={defaultCurrency}
            onChange={(val) => onChangeCurrency(val)}
            options={CURRENCY_OPTIONS.map((opt) => ({
              value: opt.code,
              label: opt.code,
              badge: opt.symbol,
            }))}
            className="w-28"
            menuMinWidth={160}
          />
        </div>

        {/* Language */}
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {t.language}
          </span>
          <CustomSelect<LanguagePreference>
            ariaLabel={t.language}
            variant="compact"
            align="right"
            value={langPreference}
            onChange={(val) => setLangPreference(val)}
            options={[
              {
                value: 'auto',
                label: t.autoLanguage,
                badge: lang.toUpperCase(),
              },
              ...LANGUAGE_OPTIONS.map((opt) => ({
                value: opt.code as LanguagePreference,
                label: opt.label,
                badge: opt.short,
              })),
            ]}
            className="w-40"
            menuMinWidth={204}
          />
        </div>

        {/* Monthly Budget */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {t.monthlyBudget}
            </span>
            {monthlyBudget > 0 && (
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {fmtMoney(monthlyBudget, defaultCurrency)}
              </span>
            )}
          </div>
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
            placeholder={t.noLimitOptional}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Wallet, Shared calendars, Install App & Cloud Sync */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWallet();
            }}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" />
            {t.walletTitle}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSharedCalendars();
            }}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            {t.sharedCalendarsTitle}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBenefits();
            }}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5" />
            {t.benefitsTitle}
          </button>

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {t.mobileApp}
            </span>
            <PWAInstallButton />
          </div>

          {authReady && (
            user ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Profile'}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                )}
                <span className="truncate">
                  {user.displayName || user.email || t.connectedAccount}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-400 ms-auto shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignIn();
                }}
                disabled={authBusy}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                {t.saveToCloudGoogle}
              </button>
            )
          )}

          <div className="pt-2 flex items-center justify-center flex-wrap gap-x-2 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('disclosure');
              }}
              className="hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              {t.affiliatesShort}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('privacy');
              }}
              className="hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              {t.privacy}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal('terms');
              }}
              className="hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
            >
              {t.terms}
            </button>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">v{__APP_VERSION__}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

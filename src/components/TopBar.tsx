import type { User } from 'firebase/auth';
import { Bell, Cloud, LogOut, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import type { ActiveView, ThemeMode } from '../types';

interface TopBarProps {
  activeView: ActiveView;
  theme: ThemeMode;
  unreadNotifications: number;
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  onChangeView: (view: ActiveView) => void;
  onToggleTheme: () => void;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function TopBar({
  activeView,
  theme,
  unreadNotifications,
  user,
  authReady,
  authBusy,
  onChangeView,
  onToggleTheme,
  onOpenNotifications,
  onOpenSettings,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  const { t } = useI18n();

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'calendar', label: t.navCalendar },
    { id: 'list', label: t.navSubscriptions },
    { id: 'insights', label: t.navInsights },
  ];

  const mobileTitles: Record<ActiveView, string> = {
    calendar: t.mobileTitleCalendar,
    list: t.mobileTitleList,
    insights: t.mobileTitleInsights,
  };

  const notifAria =
    unreadNotifications > 0
      ? `${t.notifications} (${unreadNotifications} ${t.unreadNotifications})`
      : t.notifications;

  return (
    <header className="sticky top-0 z-30 bg-[#F6F7F9]/90 dark:bg-[#0A0C10]/90 backdrop-blur-md md:border-b md:border-slate-200/80 md:dark:border-slate-800/80 transition-colors duration-200">
      {/* Smartphone minimalist true-centered header */}
      <div className="md:hidden h-14 px-3 grid grid-cols-[minmax(72px,1fr)_auto_minmax(72px,1fr)] items-center gap-2">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
          className="justify-self-start w-9 h-9 inline-flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>

        <h1 className="justify-self-center min-w-0 max-w-full text-center text-[16px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
          {mobileTitles[activeView]}
        </h1>

        <div className="justify-self-end flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={notifAria}
            className="relative w-9 h-9 inline-flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold leading-none flex items-center justify-center tabular-nums ring-2 ring-[#F6F7F9] dark:ring-[#0A0C10]">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.openPreferencesAria}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* Desktop clean 3-zone Top Bar Contract */}
      <div className="hidden md:flex max-w-6xl mx-auto px-6 lg:px-8 h-16 items-center justify-between gap-8">
        <button
          type="button"
          dir="ltr"
          onClick={() => onChangeView('calendar')}
          aria-label="Cuota"
          className="inline-flex items-baseline font-display text-[28px] lg:text-[30px] font-extrabold leading-none tracking-[-0.025em] text-[#14181D] dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0264FE] rounded-md"
        >
          <span>CUOTA</span>
          <span
            className="inline-block w-[7px] h-[7px] rounded-full bg-[#0264FE] ml-[2.5px] shrink-0"
            aria-hidden="true"
          />
        </button>

        <nav className="flex items-center gap-7" aria-label={t.mainNavAria}>
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-slate-900 dark:bg-white rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            title={theme === 'dark' ? t.switchToLight : t.switchToDark}
            className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={notifAria}
            className="relative w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold leading-none flex items-center justify-center tabular-nums ring-2 ring-[#F6F7F9] dark:ring-[#0A0C10]">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          {authReady && (
            user ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                title={`${t.signedInAs} ${user.displayName || user.email || ''}. ${t.signOut}`}
                className="ms-1 h-10 inline-flex items-center gap-2 px-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0264FE]"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Profile'}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-200/80 dark:ring-slate-700"
                  />
                ) : (
                  <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
                <span className="max-w-[110px] truncate">
                  {user.displayName?.split(' ')[0] || t.synced}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="ms-1 h-10 inline-flex items-center gap-2 px-3.5 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0264FE]"
              >
                <Cloud className="w-4 h-4 text-[#0264FE] dark:text-blue-400" />
                <span>{t.saveToCloud}</span>
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
}

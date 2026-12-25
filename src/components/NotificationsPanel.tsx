import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  X,
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import type { AppNotification, Subscription } from '../types';
import { BrandLogo } from './BrandLogo';
import { ParticipantsQuotaList } from './ParticipantsQuotaList';

interface NotificationsPanelProps {
  isOpen: boolean;
  user: User | null;
  notifications: AppNotification[];
  sharedSubscriptions: Subscription[];
  currentMonthKey: string;
  monthIndex0: number;
  year: number;
  onClose: () => void;
  onSignIn: () => void;
  onRespondInvite: (notif: AppNotification, decision: 'accepted' | 'declined') => Promise<void>;
  onMarkRead: (notif: AppNotification) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onToggleMemberPaid: (sub: Subscription, memberEmail: string, targetMonthKey: string) => void;
  onOpenSubscription: (sub: Subscription) => void;
}

export function NotificationsPanel({
  isOpen,
  user,
  notifications,
  sharedSubscriptions,
  currentMonthKey,
  monthIndex0,
  year,
  onClose,
  onSignIn,
  onRespondInvite,
  onMarkRead,
  onMarkAllRead,
  onToggleMemberPaid,
  onOpenSubscription,
}: NotificationsPanelProps) {
  const { t, monthsShort, fmtMoney } = useI18n();
  const [selectedNotifId, setSelectedNotifId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedNotif = notifications.find((n) => n.id === selectedNotifId) ?? null;
  const linkedSub = selectedNotif
    ? sharedSubscriptions.find((s) => s.id === selectedNotif.targetId) ?? null
    : null;
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleRespond(notif: AppNotification, decision: 'accepted' | 'declined') {
    setBusyId(notif.id);
    try {
      await onRespondInvite(notif, decision);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.notifications}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedNotifId(null);
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md h-full bg-white dark:bg-[#13161E] border-s border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {selectedNotif && (
              <button
                type="button"
                onClick={() => setSelectedNotifId(null)}
                aria-label={t.notifications}
                className="w-8 h-8 -ms-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {selectedNotif ? selectedNotif.targetName : t.notifications}
            </h2>
            {!selectedNotif && unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tabular-nums">
                {unreadCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!selectedNotif && user && unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void onMarkAllRead()}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {t.markAllRead}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedNotifId(null);
                onClose();
              }}
              aria-label={t.close}
              className="w-8 h-8 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {!user ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 mx-auto flex items-center justify-center">
                <Bell className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.notSignedIn}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {t.notificationsDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignIn();
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 cursor-pointer"
              >
                {t.signInGoogle}
              </button>
            </div>
          ) : selectedNotif ? (
            /* Detailed view when tapping a notification: shows members, email subtitles, checkmark or pending cuota */
            <div className="space-y-5">
              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800">
                <BrandLogo
                  serviceKey={selectedNotif.serviceKey}
                  name={selectedNotif.targetName}
                  domain={selectedNotif.domain}
                  color={selectedNotif.color}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedNotif.targetName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {selectedNotif.message}
                  </p>
                  <p className="text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200 mt-2">
                    {fmtMoney(selectedNotif.price, selectedNotif.currency)} · {t.dayPrefix}{' '}
                    {selectedNotif.billingDay} {monthsShort[monthIndex0]} {year}
                  </p>
                </div>
              </div>

              {/* Pending invite accept/decline controls right inside detail */}
              {selectedNotif.type === 'subscription_invite' &&
                selectedNotif.status === 'pending' &&
                user.email?.toLowerCase() === selectedNotif.recipientEmail.toLowerCase() && (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      disabled={busyId === selectedNotif.id}
                      onClick={() => void handleRespond(selectedNotif, 'accepted')}
                      className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      {t.acceptSub}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === selectedNotif.id}
                      onClick={() => void handleRespond(selectedNotif, 'declined')}
                      className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                    >
                      {t.decline}
                    </button>
                  </div>
                )}

              {linkedSub ? (
                <>
                  <ParticipantsQuotaList
                    subscription={linkedSub}
                    targetMonthKey={currentMonthKey}
                    monthIndex0={monthIndex0}
                    currentUserEmail={user.email}
                    currentUserUid={user.uid}
                    onToggleMemberPaid={onToggleMemberPaid}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNotifId(null);
                      onClose();
                      onOpenSubscription(linkedSub);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t.viewFullDetail}
                  </button>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-5 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {selectedNotif.type === 'calendar_invite'
                      ? t.calendarInviteNote
                      : t.unsharedNote}
                  </p>
                </div>
              )}
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-14 space-y-2.5">
              <Bell className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t.allCaughtUp}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                {t.allCaughtUpDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((notif) => {
                const isRecipient =
                  user.email?.toLowerCase() === notif.recipientEmail.toLowerCase();
                const isPendingInvite =
                  notif.type === 'subscription_invite' &&
                  notif.status === 'pending' &&
                  isRecipient;
                const matchedSub = sharedSubscriptions.find((s) => s.id === notif.targetId);
                const memberCount = matchedSub
                  ? 1 + (matchedSub.sharedWithEmails?.length || 0)
                  : notif.memberCount;

                return (
                  <div
                    key={notif.id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      !notif.read
                        ? 'bg-blue-50/40 dark:bg-blue-500/8 border-blue-200/80 dark:border-blue-500/25'
                        : 'bg-white dark:bg-[#0F1219] border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNotifId(notif.id);
                        if (!notif.read) void onMarkRead(notif);
                      }}
                      className="w-full flex items-start gap-3 text-start cursor-pointer"
                    >
                      <div className="relative shrink-0">
                        <BrandLogo
                          serviceKey={notif.serviceKey}
                          name={notif.targetName}
                          domain={notif.domain}
                          color={notif.color}
                          size="md"
                        />
                        {!notif.read && (
                          <span
                            aria-label={t.unreadNotifications}
                            className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-blue-600 ring-2 ring-white dark:ring-[#13161E]"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {notif.targetName}
                          </p>
                          <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                            {notif.splitCost && memberCount > 1
                              ? `${fmtMoney(notif.price / memberCount, notif.currency)} ${t.eachShort}`
                              : fmtMoney(notif.price, notif.currency)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                          {notif.message}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                          {t.tapToSeeParticipants} ·{' '}
                          {notif.status === 'accepted'
                            ? t.accepted
                            : notif.status === 'declined'
                            ? t.declined
                            : t.pending}
                        </p>
                      </div>
                    </button>

                    {isPendingInvite && (
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          disabled={busyId === notif.id}
                          onClick={() => void handleRespond(notif, 'accepted')}
                          className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          {t.accept}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === notif.id}
                          onClick={() => void handleRespond(notif, 'declined')}
                          className="py-2 px-3.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
                        >
                          {t.decline}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

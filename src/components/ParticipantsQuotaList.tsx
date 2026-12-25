import { Check, Clock } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import {
  displayNameFromEmail,
  emailToMapKey,
  memberPaidEntryKey,
} from '../lib/validation';
import type { Subscription } from '../types';

interface ParticipantsQuotaListProps {
  subscription: Subscription;
  targetMonthKey: string;
  monthIndex0: number;
  currentUserEmail?: string | null;
  currentUserUid?: string | null;
  onToggleMemberPaid?: (sub: Subscription, memberEmail: string, targetMonthKey: string) => void;
}

export interface ParticipantRow {
  email: string;
  name: string;
  isOwner: boolean;
  inviteStatus: 'owner' | 'accepted' | 'pending' | 'declined';
  isPaid: boolean;
}

export function buildParticipantRows(
  subscription: Subscription,
  targetMonthKey: string
): ParticipantRow[] {
  const namesMap = subscription.memberNames || {};
  const accepted = new Set((subscription.acceptedEmails || []).map((e) => e.toLowerCase()));
  const declined = new Set((subscription.declinedEmails || []).map((e) => e.toLowerCase()));
  const paidEntries = new Set((subscription.memberPaidEntries || []).map((e) => e.toLowerCase()));

  const rows: ParticipantRow[] = [];

  if (subscription.ownerEmail) {
    const ownerEmail = subscription.ownerEmail.toLowerCase();
    const ownerKey = emailToMapKey(ownerEmail);
    rows.push({
      email: ownerEmail,
      name: subscription.ownerName || namesMap[ownerKey] || displayNameFromEmail(ownerEmail),
      isOwner: true,
      inviteStatus: 'owner',
      isPaid: paidEntries.has(memberPaidEntryKey(targetMonthKey, ownerEmail)),
    });
  }

  for (const rawEmail of subscription.sharedWithEmails || []) {
    const email = rawEmail.toLowerCase();
    if (subscription.ownerEmail && email === subscription.ownerEmail.toLowerCase()) continue;
    const key = emailToMapKey(email);
    const inviteStatus: ParticipantRow['inviteStatus'] = accepted.has(email)
      ? 'accepted'
      : declined.has(email)
      ? 'declined'
      : 'pending';
    rows.push({
      email,
      name: namesMap[key] || displayNameFromEmail(email),
      isOwner: false,
      inviteStatus,
      isPaid: paidEntries.has(memberPaidEntryKey(targetMonthKey, email)),
    });
  }

  return rows;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || '??').toUpperCase();
}

export function ParticipantsQuotaList({
  subscription,
  targetMonthKey,
  monthIndex0,
  currentUserEmail,
  currentUserUid,
  onToggleMemberPaid,
}: ParticipantsQuotaListProps) {
  const { t, monthsShort, fmtMoney } = useI18n();
  const rows = buildParticipantRows(subscription, targetMonthKey);
  if (rows.length === 0) return null;

  const isOwner = Boolean(currentUserUid && currentUserUid === subscription.ownerId);
  const callerEmail = (currentUserEmail || '').toLowerCase();
  const shareAmount = subscription.splitCost
    ? subscription.price / Math.max(1, rows.length)
    : subscription.price;
  const paidCount = rows.filter((r) => r.isPaid).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {t.participantsQuotas} · {monthsShort[monthIndex0]}
        </p>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
          {paidCount}/{rows.length} {t.upToDate}
          {subscription.splitCost ? ` · ${fmtMoney(shareAmount, subscription.currency)} ${t.eachShort}` : ''}
        </span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0F1219] overflow-hidden">
        {rows.map((member) => {
          const canToggle = Boolean(
            onToggleMemberPaid && (isOwner || (callerEmail && callerEmail === member.email))
          );

          return (
            <div
              key={member.email}
              className="px-3.5 py-3 flex items-center gap-3"
            >
              <div
                aria-hidden="true"
                className="w-9 h-9 rounded-full bg-slate-200/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center shrink-0"
              >
                {initialsOf(member.name)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {member.name}
                  </p>
                  {member.inviteStatus === 'owner' && (
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                      {t.organizer}
                    </span>
                  )}
                  {member.inviteStatus === 'pending' && (
                    <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 shrink-0">
                      {t.unaccepted}
                    </span>
                  )}
                  {member.inviteStatus === 'declined' && (
                    <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 shrink-0">
                      {t.declined}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {member.email}
                </p>
              </div>

              {canToggle ? (
                <button
                  type="button"
                  onClick={() => onToggleMemberPaid?.(subscription, member.email, targetMonthKey)}
                  aria-label={`${member.name}: ${member.isPaid ? t.markAsPending : t.markAsPaid}`}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    member.isPaid
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25'
                  }`}
                >
                  {member.isPaid ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                      {t.statusPaid}
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3" />
                      {t.pending}
                    </>
                  )}
                </button>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                    member.isPaid
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                  }`}
                >
                  {member.isPaid ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                      {t.statusPaid}
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3" />
                      {t.pending}
                    </>
                  )}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

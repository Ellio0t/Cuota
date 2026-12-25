import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Plus,
  Send,
  Users,
  X,
} from 'lucide-react';
import { ensureGmailAccessToken } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import {
  buildMailtoHref,
  buildSubscriptionAlertDraft,
  sendAlertEmailsViaGmail,
  type SendAlertResult,
} from '../lib/gmail';
import { isValidEmail, normalizeEmailList } from '../lib/validation';
import type { SharedCalendar, Subscription } from '../types';
import { BrandLogo } from './BrandLogo';
import { CustomSelect } from './CustomSelect';

interface ShareSubscriptionModalProps {
  subscription: Subscription | null;
  sharedCalendars: SharedCalendar[];
  user: User | null;
  year: number;
  monthIndex0: number;
  onClose: () => void;
  onSignIn: () => void;
  onSaveSharing: (
    sub: Subscription,
    payload: {
      sharedWithEmails: string[];
      splitCost: boolean;
      calendarId: string;
    }
  ) => Promise<void>;
  onSendInAppReminder: (
    sub: Subscription,
    recipients: string[],
    customNote: string
  ) => Promise<void>;
}

export function ShareSubscriptionModal({
  subscription,
  sharedCalendars,
  user,
  year,
  monthIndex0,
  onClose,
  onSignIn,
  onSaveSharing,
  onSendInAppReminder,
}: ShareSubscriptionModalProps) {
  const { t, months, fmtMoney } = useI18n();
  const [emails, setEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [splitCost, setSplitCost] = useState(true);
  const [calendarId, setCalendarId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Email alert confirmation step
  const [step, setStep] = useState<'share' | 'confirm-send' | 'results'>('share');
  const [customNote, setCustomNote] = useState('');
  const [sending, setSending] = useState(false);
  const [sendResults, setSendResults] = useState<SendAlertResult[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!subscription) return;
    setEmails(subscription.sharedWithEmails || []);
    setEmailInput('');
    setSplitCost(subscription.splitCost ?? true);
    setCalendarId(subscription.calendarId || '');
    setError('');
    setStep('share');
    setCustomNote('');
    setSendResults([]);
    setCopiedLink(false);
  }, [subscription]);

  if (!subscription) return null;

  const isOwner = !subscription.isIncomingShared;
  const totalMembers = Math.max(1, 1 + emails.length);
  const perPerson = splitCost ? subscription.price / totalMembers : subscription.price;
  const senderName = user?.displayName || user?.email?.split('@')[0] || 'Un contacto';

  const draft = buildSubscriptionAlertDraft({
    subscription: {
      ...subscription,
      sharedWithEmails: emails,
      splitCost,
    },
    recipients: emails,
    senderName,
    monthIndex0,
    year,
    customNote,
  });

  function handleAddEmail() {
    setError('');
    const candidate = emailInput.trim().toLowerCase();
    if (!candidate) return;
    if (!isValidEmail(candidate)) {
      setError('Ingresa un correo electrónico válido (ej. amigo@gmail.com).');
      return;
    }
    if (user?.email && candidate === user.email.toLowerCase()) {
      setError('Ya eres el organizador de esta suscripción.');
      return;
    }
    if (emails.includes(candidate)) {
      setEmailInput('');
      return;
    }
    if (emails.length >= 15) {
      setError('Puedes compartir con un máximo de 15 personas.');
      return;
    }
    setEmails((prev) => [...prev, candidate]);
    setEmailInput('');
  }

  function handleRemoveEmail(target: string) {
    setEmails((prev) => prev.filter((e) => e !== target));
  }

  function handleSelectCalendar(nextId: string) {
    setCalendarId(nextId);
    if (!nextId) return;
    const cal = sharedCalendars.find((c) => c.id === nextId);
    if (cal && cal.memberEmails.length > 0) {
      const merged = normalizeEmailList(
        [...emails, ...cal.memberEmails],
        15,
        user?.email
      );
      setEmails(merged);
    }
  }

  async function handleSave() {
    if (!subscription || !user) return;
    setError('');
    setSaving(true);
    try {
      await onSaveSharing(subscription, {
        sharedWithEmails: normalizeEmailList(emails, 15, user.email),
        splitCost,
        calendarId,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmSendAlerts() {
    if (!subscription || emails.length === 0) return;
    setSending(true);
    setError('');
    try {
      const accessToken = await ensureGmailAccessToken();
      const results = await sendAlertEmailsViaGmail(accessToken, draft);
      setSendResults(results);
      if (user) {
        const succeeded = results.filter((r) => r.ok).map((r) => r.email);
        if (succeeded.length > 0) {
          await onSendInAppReminder(subscription, succeeded, customNote);
        }
      }
      setStep('results');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con Gmail para enviar las alertas.'
      );
    } finally {
      setSending(false);
    }
  }

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-sub-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#13161E] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo
              serviceKey={subscription.serviceKey}
              name={subscription.name}
              domain={subscription.domain}
              color={subscription.color}
              size="md"
            />
            <div className="min-w-0">
              <h2
                id="share-sub-title"
                className="text-base font-bold text-slate-900 dark:text-white truncate"
              >
                {step === 'confirm-send'
                  ? t.confirmSendAlerts
                  : step === 'results'
                  ? t.sendStatus
                  : `${t.sharePrefix} ${subscription.name}`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {fmtMoney(subscription.price, subscription.currency)} · {t.dayPrefix} {subscription.billingDay} ·{' '}
                {months[monthIndex0]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {!user ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.connectGoogleToShare}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {t.connectGoogleToShareDesc}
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
          ) : step === 'share' ? (
            <>
              {/* Shared Calendar attachment */}
              {isOwner && sharedCalendars.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.sharedCalendarOpt}
                  </label>
                  <CustomSelect
                    ariaLabel={t.sharedCalendarOpt}
                    value={calendarId}
                    onChange={(val) => handleSelectCalendar(val)}
                    options={[
                      {
                        value: '',
                        label: t.onlyThisSub,
                        hint: t.withoutGroup,
                      },
                      ...sharedCalendars.map((cal) => ({
                        value: cal.id,
                        label: cal.name,
                        hint: t.peopleCount.replace('{n}', String(cal.memberEmails.length + 1)),
                        dotColor: cal.color,
                      })),
                    ]}
                    menuMinWidth={240}
                  />
                </div>
              )}

              {/* Add emails */}
              {isOwner && (
                <div className="space-y-2.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.emailsToShare}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddEmail();
                        }
                      }}
                      placeholder="amigo@gmail.com"
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      onClick={handleAddEmail}
                      className="px-3.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {t.add}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    {t.shareNotifyHint}
                  </p>
                </div>
              )}

              {/* Chips list */}
              {emails.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {emails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200"
                      >
                        <span className="truncate max-w-[200px]">{email}</span>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => handleRemoveEmail(email)}
                            aria-label={email}
                            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-dashed border-slate-200 dark:border-slate-800 px-4 py-5 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.noPeopleYet}
                  </p>
                </div>
              )}

              {/* Split cost toggle */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t.splitCostTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {splitCost
                      ? `${fmtMoney(perPerson, subscription.currency)} ${t.perPerson} (${totalMembers})`
                      : `${t.showFullAmount} (${fmtMoney(subscription.price, subscription.currency)})`}
                  </p>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={splitCost}
                    onClick={() => setSplitCost((v) => !v)}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                      splitCost ? 'bg-slate-900 dark:bg-white' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white dark:bg-slate-900 shadow-xs transition-transform ${
                        splitCost ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                )}
              </div>

              {/* Optional note + quick alert actions */}
              {emails.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      {t.reminderNoteOpt}
                    </label>
                    <input
                      type="text"
                      maxLength={180}
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      placeholder={t.reminderNotePlaceholder}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setStep('confirm-send');
                      }}
                      className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {t.sendGmailAlert} ({emails.length})
                    </button>
                    <a
                      href={buildMailtoHref(draft)}
                      className="py-2.5 px-3.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t.mailApp}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="py-2.5 px-3.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedLink ? t.copied : t.linkLabel}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}
            </>
          ) : step === 'confirm-send' ? (
            /* Mandatory explicit confirmation before calling Gmail send API */
            <div className="space-y-4">
              <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/20 p-4 space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  {t.confirmSendGmailTitle.replace('{n}', String(emails.length))}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.confirmSendGmailDesc}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.recipients} ({emails.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {emails.map((email) => (
                    <span
                      key={email}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200"
                    >
                      {email}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1219] p-4 space-y-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{draft.subject}</p>
                <pre className="text-xs font-sans text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {draft.bodyText}
                </pre>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}
            </div>
          ) : (
            /* Results after sending */
            <div className="space-y-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.sendSummary}
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {sendResults.map((res) => (
                  <div
                    key={res.email}
                    className="px-4 py-3 flex items-center justify-between gap-3 bg-white dark:bg-[#0F1219]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {res.email}
                      </p>
                      {!res.ok && res.error && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                          {res.error}
                        </p>
                      )}
                    </div>
                    {res.ok ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-xs font-semibold shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        {t.sent}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 text-xs font-semibold shrink-0">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {t.errorLabel}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {user && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            {step === 'share' && (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.close}
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? t.saving : t.saveAndNotify}
                  </button>
                )}
              </>
            )}

            {step === 'confirm-send' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('share');
                  }}
                  disabled={sending}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSendAlerts}
                  disabled={sending}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sending ? t.sending : t.confirmAndSend}
                </button>
              </>
            )}

            {step === 'results' && (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 cursor-pointer"
              >
                {t.done}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

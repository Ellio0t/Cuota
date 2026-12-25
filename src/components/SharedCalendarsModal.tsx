import { useState } from 'react';
import type { User } from 'firebase/auth';
import { CalendarPlus, Plus, Trash2, Users, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { isValidEmail, sanitizeCalendarInput } from '../lib/validation';
import type { SharedCalendar, SharedCalendarInput } from '../types';

interface SharedCalendarsModalProps {
  isOpen: boolean;
  user: User | null;
  sharedCalendars: SharedCalendar[];
  onClose: () => void;
  onSignIn: () => void;
  onSaveCalendar: (input: SharedCalendarInput, editingId?: string) => Promise<void>;
  onDeleteCalendar: (cal: SharedCalendar) => Promise<void>;
}

const CAL_COLORS = ['#2563EB', '#10B981', '#6366F1', '#F59E0B', '#EC4899', '#0EA5E9'];

export function SharedCalendarsModal({
  isOpen,
  user,
  sharedCalendars,
  onClose,
  onSignIn,
  onSaveCalendar,
  onDeleteCalendar,
}: SharedCalendarsModalProps) {
  const { t } = useI18n();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#2563EB');
  const [memberEmails, setMemberEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  function resetForm() {
    setEditingId(null);
    setCreating(false);
    setName('');
    setDescription('');
    setColor('#2563EB');
    setMemberEmails([]);
    setEmailInput('');
    setError('');
  }

  function startEdit(cal: SharedCalendar) {
    setEditingId(cal.id);
    setCreating(true);
    setName(cal.name);
    setDescription(cal.description);
    setColor(cal.color);
    setMemberEmails(cal.memberEmails);
    setEmailInput('');
    setError('');
  }

  function handleAddMember() {
    setError('');
    const clean = emailInput.trim().toLowerCase();
    if (!clean) return;
    if (!isValidEmail(clean)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (user?.email && clean === user.email.toLowerCase()) {
      setError('Tu correo ya forma parte como organizador.');
      return;
    }
    if (memberEmails.includes(clean)) {
      setEmailInput('');
      return;
    }
    if (memberEmails.length >= 20) {
      setError('Máximo 20 personas por calendario compartido.');
      return;
    }
    setMemberEmails((prev) => [...prev, clean]);
    setEmailInput('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const clean = sanitizeCalendarInput(
        { name, description, memberEmails, color },
        user?.email
      );
      setSaving(true);
      await onSaveCalendar(clean, editingId ?? undefined);
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shared-cals-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          resetForm();
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#13161E] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2
              id="shared-cals-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              {t.sharedCalendarsTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.sharedCalendarsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            aria-label={t.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {!user ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mx-auto flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.signInToShareCals}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                {t.signInToShareCalsDesc}
              </p>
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
          ) : creating ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.calendarNameLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.calendarNamePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.descriptionOpt}
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.descriptionPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                  {t.colorIdLabel}
                </label>
                <div className="flex items-center gap-2">
                  {CAL_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      aria-label={hex}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                        color === hex ? 'scale-110 ring-2 ring-offset-2 ring-blue-600 dark:ring-offset-[#13161E]' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.membersLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMember();
                      }
                    }}
                    placeholder="persona@gmail.com"
                    className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="px-3.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {t.add}
                  </button>
                </div>

                {memberEmails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {memberEmails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200"
                      >
                        <span className="truncate max-w-[190px]">{email}</span>
                        <button
                          type="button"
                          onClick={() => setMemberEmails((prev) => prev.filter((e) => e !== email))}
                          aria-label={email}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? t.saving : editingId ? t.saveChanges : t.createCalendar}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {sharedCalendars.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
                  <CalendarPlus className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t.noSharedCalsTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.noSharedCalsDesc}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {sharedCalendars.map((cal) => {
                    const isOwner = cal.ownerId === user.uid;
                    return (
                      <div
                        key={cal.id}
                        className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0F1219] flex items-start gap-3"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: cal.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {cal.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {isOwner ? t.organizedByYou : `${t.sharedBy} ${cal.ownerName || cal.ownerEmail}`}
                            {' · '}
                            {t.peopleCount.replace('{n}', String(cal.memberEmails.length + 1))}
                          </p>
                          {cal.description && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                              {cal.description}
                            </p>
                          )}
                        </div>

                        {isOwner && (
                          confirmDeleteId === cal.id ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                {t.cancel}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteCalendar(cal);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 text-white cursor-pointer"
                              >
                                {t.deleteConfirm}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEdit(cal)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                {t.edit}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(cal.id)}
                                aria-label={`${t.delete} ${cal.name}`}
                                className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setCreating(true)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t.newSharedCalendar}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

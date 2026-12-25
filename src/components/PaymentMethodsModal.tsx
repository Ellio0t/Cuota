import { useState } from 'react';
import { CreditCard, ExternalLink, Lock, Plus, ShieldCheck, Trash2, Wallet, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { localizePartnerOffer } from '../lib/partnerI18n';
import { buildPartnerOutboundUrl } from '../lib/partners';
import {
  ALLOWED_CARD_NETWORKS,
  ALLOWED_PM_TYPES,
  formatPaymentMethodLabel,
  sanitizePaymentMethodInput,
} from '../lib/validation';
import type {
  CardNetwork,
  CurrencyCode,
  PartnerOffer,
  PartnerPlacement,
  PaymentMethod,
  PaymentMethodInput,
  PaymentMethodType,
} from '../types';
import { CustomSelect } from './CustomSelect';

interface PaymentMethodsModalProps {
  isOpen: boolean;
  paymentMethods: PaymentMethod[];
  totalsByLabel: Map<string, { total: number; count: number }>;
  defaultCurrency: CurrencyCode;
  fintechOffer?: PartnerOffer | null;
  onClose: () => void;
  onSaveMethod: (input: PaymentMethodInput, editingId?: string) => Promise<void>;
  onDeleteMethod: (pm: PaymentMethod) => Promise<void>;
  onTrackPartnerClick?: (offer: PartnerOffer, placement: PartnerPlacement) => void;
}

const CARD_COLORS = [
  '#0F172A',
  '#1D4ED8',
  '#7C3AED',
  '#059669',
  '#DC2626',
  '#D97706',
  '#0E7490',
];

const QUICK_PRESETS: {
  label: string;
  institution: string;
  type: PaymentMethodType;
  network: CardNetwork;
  color: string;
}[] = [
  { label: 'Apple Pay', institution: 'Apple Pay', type: 'apple_pay', network: 'other', color: '#0F172A' },
  { label: 'Google Pay', institution: 'Google Pay', type: 'google_pay', network: 'other', color: '#1D4ED8' },
  { label: 'PayPal', institution: 'PayPal', type: 'paypal', network: 'other', color: '#0E7490' },
  { label: 'Nu', institution: 'Nu', type: 'credit', network: 'mastercard', color: '#7C3AED' },
  { label: 'BBVA', institution: 'BBVA', type: 'debit', network: 'visa', color: '#1D4ED8' },
  { label: 'Santander', institution: 'Santander', type: 'credit', network: 'mastercard', color: '#DC2626' },
  { label: 'Revolut', institution: 'Revolut', type: 'debit', network: 'visa', color: '#0F172A' },
  { label: 'Mercado Pago', institution: 'Mercado Pago', type: 'debit', network: 'mastercard', color: '#0284C7' },
];

export function PaymentMethodsModal({
  isOpen,
  paymentMethods,
  totalsByLabel,
  defaultCurrency,
  fintechOffer,
  onClose,
  onSaveMethod,
  onDeleteMethod,
  onTrackPartnerClick,
}: PaymentMethodsModalProps) {
  const { t, lang, pmTypeLabel, pmTypeHint, networkLabel, fmtMoney } = useI18n();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [alias, setAlias] = useState('');
  const [institution, setInstitution] = useState('');
  const [type, setType] = useState<PaymentMethodType>('credit');
  const [network, setNetwork] = useState<CardNetwork>('visa');
  const [last4, setLast4] = useState('');
  const [color, setColor] = useState('#0F172A');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  function resetForm() {
    setCreating(false);
    setEditingId(null);
    setAlias('');
    setInstitution('');
    setType('credit');
    setNetwork('visa');
    setLast4('');
    setColor('#0F172A');
    setError('');
  }

  function applyPreset(preset: (typeof QUICK_PRESETS)[number]) {
    setAlias(preset.label);
    setInstitution(preset.institution);
    setType(preset.type);
    setNetwork(preset.network);
    setColor(preset.color);
    setError('');
  }

  function startEdit(pm: PaymentMethod) {
    setEditingId(pm.id);
    setCreating(true);
    setAlias(pm.alias);
    setInstitution(pm.institution);
    setType(pm.type);
    setNetwork(pm.network);
    setLast4(pm.last4);
    setColor(pm.color);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const clean = sanitizePaymentMethodInput({
        alias,
        institution,
        type,
        network,
        last4,
        color,
      });
      setSaving(true);
      await onSaveMethod(clean, editingId ?? undefined);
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
      aria-labelledby="wallet-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          resetForm();
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#13161E] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Wallet className="w-5 h-5 text-slate-900 dark:text-white shrink-0" />
            <div className="min-w-0">
              <h2
                id="wallet-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white truncate"
              >
                {t.walletTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {t.walletSubtitle}
              </p>
            </div>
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

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Security notice */}
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/20">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-emerald-900 dark:text-emerald-200 leading-relaxed">
              <strong>{t.walletSecurityBold}</strong> {t.walletSecurityDesc}
            </p>
          </div>

          {creating ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!editingId && (
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    {t.quickShortcuts}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Live card preview */}
              <div
                className="rounded-2xl p-4 text-white flex flex-col justify-between h-24 shadow-md transition-colors"
                style={{ backgroundColor: color }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold opacity-90 truncate">
                    {institution || t.bankOrWallet}
                  </span>
                  <span className="text-[11px] font-medium opacity-80">
                    {pmTypeLabel(type)}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <p className="text-sm font-bold truncate">
                    {alias || institution || t.cardAliasDefault}
                  </p>
                  <span className="text-xs font-mono tabular-nums opacity-95 shrink-0">
                    {last4 ? `•••• ${last4}` : networkLabel(network)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.aliasNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={alias}
                    onChange={(e) => setAlias(e.target.value)}
                    placeholder={t.aliasPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.bankOrWallet} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder={t.bankPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.typeLabel}
                  </label>
                  <CustomSelect<PaymentMethodType>
                    ariaLabel={t.typeLabel}
                    variant="compact"
                    value={type}
                    onChange={(val) => setType(val)}
                    options={ALLOWED_PM_TYPES.map((pt) => ({
                      value: pt,
                      label: pmTypeLabel(pt),
                      hint: pmTypeHint(pt),
                    }))}
                    menuMinWidth={225}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.networkLabel}
                  </label>
                  <CustomSelect<CardNetwork>
                    ariaLabel={t.networkLabel}
                    variant="compact"
                    value={network}
                    onChange={(val) => setNetwork(val)}
                    options={ALLOWED_CARD_NETWORKS.map((n) => ({
                      value: n,
                      label: networkLabel(n),
                    }))}
                    menuMinWidth={165}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.last4Label}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      pattern="\d{0,4}"
                      value={last4}
                      onChange={(e) =>
                        setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder="4242"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                  {t.colorIdLabel}
                </label>
                <div className="flex items-center gap-2">
                  {CARD_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      aria-label={hex}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                        color === hex
                          ? 'scale-110 ring-2 ring-offset-2 ring-blue-600 dark:ring-offset-[#13161E]'
                          : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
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
                  {saving ? t.saving : editingId ? t.saveChanges : t.saveReference}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {paymentMethods.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0F1219] border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
                  <CreditCard className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t.noCardsTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                    {t.noCardsDesc}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {paymentMethods.map((pm) => {
                    const fullLabel = formatPaymentMethodLabel(pm);
                    const stats = totalsByLabel.get(fullLabel.toLowerCase()) ||
                      totalsByLabel.get(pm.alias.toLowerCase()) || { total: 0, count: 0 };

                    return (
                      <div
                        key={pm.id}
                        className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0F1219] flex items-center gap-3.5"
                      >
                        <div
                          className="w-12 h-8 rounded-lg text-white flex items-center justify-center text-[10px] font-bold font-mono tabular-nums shrink-0 shadow-xs"
                          style={{ backgroundColor: pm.color }}
                        >
                          {pm.last4 ? `··${pm.last4}` : pm.network === 'visa' ? 'VISA' : pm.network === 'mastercard' ? 'MC' : pm.network === 'amex' ? 'AMEX' : 'PAY'}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {pm.alias}
                            {pm.last4 ? (
                              <span className="text-xs font-mono font-normal text-slate-500 dark:text-slate-400 ms-1.5">
                                ••{pm.last4}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            {pm.institution} · {pmTypeLabel(pm.type)}
                            {stats.count > 0
                              ? ` · ${stats.count} ${stats.count === 1 ? t.chargeSingular : t.chargeWordPlural} (${fmtMoney(stats.total, defaultCurrency)}${t.perMonthShort})`
                              : ''}
                          </p>
                        </div>

                        {confirmDeleteId === pm.id ? (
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
                                await onDeleteMethod(pm);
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
                              onClick={() => startEdit(pm)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {t.edit}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(pm.id)}
                              aria-label={`${t.delete} ${pm.alias}`}
                              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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
                {t.addCardBankWallet}
              </button>

              {fintechOffer && fintechOffer.active && (() => {
                const locFintechOffer = localizePartnerOffer(fintechOffer, lang);
                return (
                <div className="p-3 rounded-2xl bg-slate-50/80 dark:bg-[#0F1219] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {locFintechOffer.name} ·{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        {t.affiliateLink}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {locFintechOffer.benefit}
                    </p>
                  </div>
                  <a
                    href={buildPartnerOutboundUrl(locFintechOffer, 'wallet')}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() => onTrackPartnerClick?.(locFintechOffer, 'wallet')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                  >
                    <span>{t.viewAction}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                );
              })()}

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 text-center pt-1">
                <Lock className="w-3 h-3 shrink-0" />
                {t.noReadCardsNote}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

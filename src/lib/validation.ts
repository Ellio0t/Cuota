import type {
  BillingCycle,
  CurrencyCode,
  SubscriptionCategory,
  SubscriptionInput,
  SubscriptionStatus,
} from '../types';
import { normalizeDomain } from './billing';

export const ALLOWED_CATEGORIES: SubscriptionCategory[] = [
  'entertainment',
  'productivity',
  'design',
  'cloud',
  'music',
  'ai',
  'automation',
  'crm',
  'utilities',
  'health',
  'other',
];

export const ALLOWED_CURRENCIES: CurrencyCode[] = [
  'USD',
  'EUR',
  'MXN',
  'ARS',
  'COP',
  'CLP',
  'GBP',
  'BRL',
];

export const ALLOWED_CYCLES: BillingCycle[] = [
  'monthly',
  'yearly',
  'quarterly',
  'weekly',
];

export const ALLOWED_STATUSES: SubscriptionStatus[] = ['active', 'paused'];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SERVICE_KEY_RE = /^[a-z0-9\-]*$/;
const MONTH_KEY_RE = /^\d{4}-\d{2}$/;

/**
 * Sanitizes and enforces the exact structural boundaries declared in
 * firebase-blueprint.json and firestore.rules before any write.
 */
export function sanitizeSubscriptionInput(input: SubscriptionInput): SubscriptionInput {
  const name = input.name.trim().slice(0, 60);
  if (!name) {
    throw new Error('Ingresa un nombre para la suscripción.');
  }

  const rawKey = (input.serviceKey || '').trim().toLowerCase().slice(0, 40);
  const serviceKey = SERVICE_KEY_RE.test(rawKey) ? rawKey : '';
  const domain = normalizeDomain(input.domain || '').slice(0, 120);

  const category: SubscriptionCategory = ALLOWED_CATEGORIES.includes(input.category)
    ? input.category
    : 'other';

  const priceNum = Number(input.price);
  if (!Number.isFinite(priceNum) || priceNum < 0 || priceNum > 100000) {
    throw new Error('El precio debe estar entre 0 y 100,000.');
  }
  const price = Math.round(priceNum * 100) / 100;

  const currency: CurrencyCode = ALLOWED_CURRENCIES.includes(input.currency)
    ? input.currency
    : 'USD';

  const billingCycle: BillingCycle = ALLOWED_CYCLES.includes(input.billingCycle)
    ? input.billingCycle
    : 'monthly';

  const billingDay = Math.max(1, Math.min(31, Math.trunc(Number(input.billingDay) || 1)));
  const billingMonth = Math.max(1, Math.min(12, Math.trunc(Number(input.billingMonth) || 1)));

  const paymentMethod = (input.paymentMethod || '').trim().slice(0, 50);
  const notes = (input.notes || '').trim().slice(0, 300);

  const color = HEX_COLOR_RE.test(input.color) ? input.color : '#2563EB';
  const status: SubscriptionStatus = ALLOWED_STATUSES.includes(input.status)
    ? input.status
    : 'active';

  const paidMonths = Array.from(
    new Set((input.paidMonths || []).filter((m) => MONTH_KEY_RE.test(m)))
  )
    .sort()
    .slice(-60);

  return {
    name,
    serviceKey,
    domain,
    category,
    price,
    currency,
    billingCycle,
    billingDay,
    billingMonth,
    paymentMethod,
    notes,
    color,
    status,
    paidMonths,
  };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(raw: string): boolean {
  const email = raw.trim().toLowerCase();
  return email.length >= 5 && email.length <= 120 && EMAIL_RE.test(email);
}

export function normalizeEmailList(
  emails: string[],
  maxItems: number,
  excludeEmail?: string | null
): string[] {
  const excluded = (excludeEmail || '').trim().toLowerCase();
  const unique = new Set<string>();
  for (const raw of emails) {
    const clean = raw.trim().toLowerCase().slice(0, 120);
    if (!clean || clean === excluded) continue;
    if (EMAIL_RE.test(clean)) {
      unique.add(clean);
      if (unique.size >= maxItems) break;
    }
  }
  return Array.from(unique);
}

export function sanitizeCalendarInput(input: {
  name: string;
  description: string;
  memberEmails: string[];
  color: string;
}, ownerEmail?: string | null) {
  const name = input.name.trim().slice(0, 50);
  if (!name) {
    throw new Error('Escribe un nombre para el calendario compartido.');
  }
  const description = (input.description || '').trim().slice(0, 200);
  const memberEmails = normalizeEmailList(input.memberEmails || [], 20, ownerEmail);
  const color = HEX_COLOR_RE.test(input.color) ? input.color : '#2563EB';
  return { name, description, memberEmails, color };
}

/** Converts an email into a safe Firestore map key containing only [a-z0-9_]. */
export function emailToMapKey(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .slice(0, 120);
}

/** Friendly fallback name when an invited collaborator hasn't accepted yet. */
export function displayNameFromEmail(email: string): string {
  const local = (email.split('@')[0] || email).replace(/[._+\-]+/g, ' ').trim();
  if (!local) return email;
  return local
    .split(/\s+/)
    .slice(0, 3)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
    .slice(0, 60);
}

export function memberPaidEntryKey(targetMonthKey: string, email: string): string {
  return `${targetMonthKey}|${email.trim().toLowerCase()}`;
}

export const ALLOWED_PM_TYPES = [
  'credit',
  'debit',
  'apple_pay',
  'google_pay',
  'paypal',
  'bank_transfer',
  'other',
] as const;

export const ALLOWED_CARD_NETWORKS = ['visa', 'mastercard', 'amex', 'other'] as const;

export const PM_TYPE_LABELS: Record<string, string> = {
  credit: 'Crédito',
  debit: 'Débito',
  apple_pay: 'Apple Pay',
  google_pay: 'Google Pay',
  paypal: 'PayPal',
  bank_transfer: 'Banco / Transf.',
  other: 'Otro',
};

export const NETWORK_LABELS: Record<string, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
  other: 'Otra red',
};

export function formatPaymentMethodLabel(pm: {
  alias?: string;
  institution?: string;
  last4?: string;
}): string {
  const base = (pm.alias || pm.institution || '').trim();
  const l4 = (pm.last4 || '').trim();
  if (base && l4) return `${base} ••${l4}`;
  if (base) return base;
  if (l4) return `Tarjeta ••${l4}`;
  return '';
}

/**
 * Enforces safe payment-reference boundaries: ONLY alias, bank/wallet name,
 * type, card network, and OPTIONAL last 4 digits. Never accepts full card
 * numbers, CVVs, or expiration dates.
 */
export function sanitizePaymentMethodInput(input: {
  alias: string;
  institution: string;
  type: string;
  network: string;
  last4: string;
  color: string;
}) {
  const alias = input.alias.trim().slice(0, 40);
  const institution = input.institution.trim().slice(0, 40);
  if (!alias && !institution) {
    throw new Error('Escribe el nombre de la tarjeta, banco o billetera.');
  }

  const rawDigits = input.last4.replace(/\s+/g, '');
  if (rawDigits.length > 0 && !/^\d{4}$/.test(rawDigits)) {
    throw new Error('Por seguridad ingresa solo los últimos 4 dígitos (o déjalo vacío).');
  }

  const type = ALLOWED_PM_TYPES.includes(input.type as (typeof ALLOWED_PM_TYPES)[number])
    ? (input.type as (typeof ALLOWED_PM_TYPES)[number])
    : 'other';

  const network = ALLOWED_CARD_NETWORKS.includes(
    input.network as (typeof ALLOWED_CARD_NETWORKS)[number]
  )
    ? (input.network as (typeof ALLOWED_CARD_NETWORKS)[number])
    : 'other';

  const color = HEX_COLOR_RE.test(input.color) ? input.color : '#1E293B';

  return {
    alias: alias || institution,
    institution: institution || alias,
    type,
    network,
    last4: rawDigits,
    color,
  };
}

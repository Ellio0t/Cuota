import type {
  BillingCycle,
  CurrencyCode,
  Subscription,
  SubscriptionCategory,
} from '../types';

export const CATEGORY_LABELS: Record<SubscriptionCategory, string> = {
  entertainment: 'Streaming',
  productivity: 'Productividad',
  design: 'Diseño',
  cloud: 'Nube',
  music: 'Música',
  ai: 'IA',
  automation: 'Automatización',
  crm: 'CRM y Ventas',
  utilities: 'Utilidades',
  health: 'Salud',
  other: 'Otros',
};

export const CATEGORY_COLORS: Record<SubscriptionCategory, string> = {
  entertainment: '#E11D48',
  productivity: '#0F172A',
  design: '#7C3AED',
  cloud: '#2563EB',
  music: '#16A34A',
  ai: '#0D9488',
  automation: '#6366F1',
  crm: '#EA580C',
  utilities: '#D97706',
  health: '#EC4899',
  other: '#64748B',
};

export const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: 'Mensual',
  yearly: 'Anual',
  quarterly: 'Trimestral',
  weekly: 'Semanal',
};

export const CYCLE_SHORT_LABELS: Record<BillingCycle, string> = {
  monthly: '/mes',
  yearly: '/año',
  quarterly: '/trim',
  weekly: '/sem',
};

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'USD ($)', symbol: '$' },
  { code: 'EUR', label: 'EUR (€)', symbol: '€' },
  { code: 'MXN', label: 'MXN ($)', symbol: '$' },
  { code: 'COP', label: 'COP ($)', symbol: '$' },
  { code: 'ARS', label: 'ARS ($)', symbol: '$' },
  { code: 'CLP', label: 'CLP ($)', symbol: '$' },
  { code: 'BRL', label: 'BRL (R$)', symbol: 'R$' },
  { code: 'GBP', label: 'GBP (£)', symbol: '£' },
];

export const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const MONTH_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export const WEEKDAY_SHORT_MON_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const WEEKDAY_FULL_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function formatMoney(amount: number, currency: CurrencyCode = 'USD'): string {
  const zeroDecimals = currency === 'CLP' || currency === 'COP';
  try {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency,
      minimumFractionDigits: zeroDecimals ? 0 : 2,
      maximumFractionDigits: zeroDecimals ? 0 : 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(zeroDecimals ? 0 : 2)}`;
  }
}

export function monthKey(year: number, monthIndex0: number): string {
  const m = String(monthIndex0 + 1).padStart(2, '0');
  return `${year}-${m}`;
}

export function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function clampedBillingDay(billingDay: number, year: number, monthIndex0: number): number {
  const maxDay = daysInMonth(year, monthIndex0);
  return Math.max(1, Math.min(billingDay, maxDay));
}

export function isSubscriptionDueInMonth(
  sub: Subscription,
  year: number,
  monthIndex0: number
): boolean {
  if (sub.status !== 'active') return false;
  const month1 = monthIndex0 + 1;
  if (sub.billingCycle === 'monthly' || sub.billingCycle === 'weekly') {
    return true;
  }
  if (sub.billingCycle === 'yearly') {
    return sub.billingMonth === month1;
  }
  if (sub.billingCycle === 'quarterly') {
    const diff = ((month1 - sub.billingMonth) % 12 + 12) % 12;
    return diff % 3 === 0;
  }
  return false;
}

/**
 * Returns the exact amount billed in a given calendar month (for weekly, counts
 * occurrences of the anchor weekday in that month, approximating via anchor day modulo 7).
 */
export function getMonthlyChargeForCalendar(
  sub: Subscription,
  year: number,
  monthIndex0: number
): number {
  if (!isSubscriptionDueInMonth(sub, year, monthIndex0)) return 0;
  if (sub.billingCycle === 'weekly') {
    const occurrences = getWeeklyBillingDaysInMonth(sub.billingDay, year, monthIndex0);
    return sub.price * occurrences.length;
  }
  return sub.price;
}

export function getWeeklyBillingDaysInMonth(
  anchorDay: number,
  year: number,
  monthIndex0: number
): number[] {
  const total = daysInMonth(year, monthIndex0);
  const clamped = Math.min(Math.max(1, anchorDay), total);
  const targetWeekday = new Date(year, monthIndex0, clamped).getDay();
  const result: number[] = [];
  for (let d = 1; d <= total; d++) {
    if (new Date(year, monthIndex0, d).getDay() === targetWeekday) {
      result.push(d);
    }
  }
  return result;
}

export function getBillingDaysInMonth(
  sub: Subscription,
  year: number,
  monthIndex0: number
): number[] {
  if (!isSubscriptionDueInMonth(sub, year, monthIndex0)) return [];
  if (sub.billingCycle === 'weekly') {
    return getWeeklyBillingDaysInMonth(sub.billingDay, year, monthIndex0);
  }
  return [clampedBillingDay(sub.billingDay, year, monthIndex0)];
}

export function getMonthlyEquivalent(sub: Subscription): number {
  if (sub.status !== 'active') return 0;
  switch (sub.billingCycle) {
    case 'monthly':
      return sub.price;
    case 'yearly':
      return sub.price / 12;
    case 'quarterly':
      return sub.price / 3;
    case 'weekly':
      return (sub.price * 52) / 12;
  }
}

export function getYearlyEquivalent(sub: Subscription): number {
  if (sub.status !== 'active') return 0;
  switch (sub.billingCycle) {
    case 'monthly':
      return sub.price * 12;
    case 'yearly':
      return sub.price;
    case 'quarterly':
      return sub.price * 4;
    case 'weekly':
      return sub.price * 52;
  }
}

export interface CalendarCell {
  date: Date;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  key: string;
}

/**
 * Generates a Monday-first calendar grid (35 or 42 cells) matching the concept layout.
 */
export function buildCalendarGrid(year: number, monthIndex0: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex0, 1);
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalInMonth = daysInMonth(year, monthIndex0);
  const totalCells = startOffset + totalInMonth > 35 ? 42 : 35;

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const date = new Date(year, monthIndex0, 1 - startOffset + i);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate()
    ).padStart(2, '0')}`;
    cells.push({
      date,
      day: date.getDate(),
      inCurrentMonth: date.getMonth() === monthIndex0 && date.getFullYear() === year,
      isToday: key === todayKey,
      key,
    });
  }
  return cells;
}

export function formatChargeDateEs(year: number, monthIndex0: number, day: number): string {
  const d = new Date(year, monthIndex0, day);
  const weekday = WEEKDAY_FULL_ES[d.getDay()];
  const monthShort = MONTH_SHORT_ES[monthIndex0];
  return `${weekday}, ${day} ${monthShort}`;
}

export function normalizeDomain(input: string): string {
  const cleaned = input.trim().toLowerCase();
  if (!cleaned) return '';
  return cleaned
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .replace(/[^a-z0-9.\-]/g, '');
}

export function exportSubscriptionsToCsv(subs: Subscription[]): void {
  const header = [
    'Servicio',
    'Dominio',
    'Categoría',
    'Precio',
    'Moneda',
    'Frecuencia',
    'Día de cobro',
    'Mes anual',
    'Método de pago',
    'Estado',
    'Notas',
  ];
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows = subs.map((s) =>
    [
      s.name,
      s.domain,
      CATEGORY_LABELS[s.category],
      s.price.toFixed(2),
      s.currency,
      CYCLE_LABELS[s.billingCycle],
      s.billingDay,
      s.billingMonth,
      s.paymentMethod,
      s.status === 'active' ? 'Activa' : 'Pausada',
      s.notes,
    ]
      .map(escape)
      .join(',')
  );
  const csv = [header.map(escape).join(','), ...rows].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cuota-suscripciones-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

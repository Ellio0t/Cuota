export type SubscriptionCategory =
  | 'entertainment'
  | 'productivity'
  | 'design'
  | 'cloud'
  | 'music'
  | 'ai'
  | 'automation'
  | 'crm'
  | 'utilities'
  | 'health'
  | 'other';

export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'MXN'
  | 'ARS'
  | 'COP'
  | 'CLP'
  | 'GBP'
  | 'BRL';

export type BillingCycle = 'monthly' | 'yearly' | 'quarterly' | 'weekly';

export type SubscriptionStatus = 'active' | 'paused';

export type ThemeMode = 'light' | 'dark';

export type ActiveView = 'calendar' | 'list' | 'insights';

export interface Subscription {
  id: string;
  ownerId: string;
  name: string;
  serviceKey: string;
  domain: string;
  category: SubscriptionCategory;
  price: number;
  currency: CurrencyCode;
  billingCycle: BillingCycle;
  billingDay: number; // 1..31
  billingMonth: number; // 1..12 (used for yearly / quarterly)
  paymentMethod: string;
  notes: string;
  color: string; // #RRGGBB
  status: SubscriptionStatus;
  paidMonths: string[]; // YYYY-MM strings (max 60)
  // Optional collaboration fields (present when shared via /sharedSubscriptions)
  isShared?: boolean;
  isIncomingShared?: boolean; // true when owned by another Google user
  ownerEmail?: string;
  ownerName?: string;
  sharedWithEmails?: string[];
  acceptedEmails?: string[];
  declinedEmails?: string[];
  memberNames?: Record<string, string>; // key = safe email key (a-z0-9_), value = display name
  memberPaidEntries?: string[]; // YYYY-MM|email strings (bounded)
  splitCost?: boolean;
  calendarId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type NotificationType = 'subscription_invite' | 'calendar_invite' | 'payment_reminder';
export type NotificationStatus = 'pending' | 'accepted' | 'declined';

export interface AppNotification {
  id: string;
  recipientEmail: string;
  recipientUid: string;
  senderId: string;
  senderEmail: string;
  senderName: string;
  type: NotificationType;
  targetId: string;
  targetName: string;
  serviceKey: string;
  domain: string;
  color: string;
  price: number;
  currency: CurrencyCode;
  billingDay: number;
  splitCost: boolean;
  memberCount: number;
  message: string;
  status: NotificationStatus;
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SharedCalendar {
  id: string;
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  name: string;
  description: string;
  memberEmails: string[];
  color: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SharedCalendarInput {
  name: string;
  description: string;
  memberEmails: string[];
  color: string;
}

export interface UserPreferences {
  ownerId: string;
  defaultCurrency: CurrencyCode;
  monthlyBudget: number;
  theme: ThemeMode;
  updatedAt?: unknown;
}

export interface SubscriptionInput {
  name: string;
  serviceKey: string;
  domain: string;
  category: SubscriptionCategory;
  price: number;
  currency: CurrencyCode;
  billingCycle: BillingCycle;
  billingDay: number;
  billingMonth: number;
  paymentMethod: string;
  notes: string;
  color: string;
  status: SubscriptionStatus;
  paidMonths: string[];
}

export type PaymentMethodType =
  | 'credit'
  | 'debit'
  | 'apple_pay'
  | 'google_pay'
  | 'paypal'
  | 'bank_transfer'
  | 'other';

export type CardNetwork = 'visa' | 'mastercard' | 'amex' | 'other';

/** Strictly non-sensitive payment reference (NO full PAN, NO CVV, NO expiry). */
export interface PaymentMethod {
  id: string;
  ownerId: string;
  alias: string; // e.g. "Nómina BBVA"
  institution: string; // e.g. "BBVA", "Nu", "Apple Pay", "Google Pay"
  type: PaymentMethodType;
  network: CardNetwork;
  last4: string; // "" or exactly 4 digits
  color: string; // #RRGGBB
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentMethodInput {
  alias: string;
  institution: string;
  type: PaymentMethodType;
  network: CardNetwork;
  last4: string;
  color: string;
}

export interface BrandCatalogItem {
  key: string;
  name: string;
  domain: string;
  category: SubscriptionCategory;
  defaultPrice: number;
  color: string;
  aliases?: string[];
  featured?: boolean;
  tagline?: string;
}

export type PartnerKind = 'ecosystem' | 'affiliate';

export type PartnerPlacement =
  | 'insights'
  | 'benefits_hub'
  | 'drawer'
  | 'wallet'
  | 'list';

export type PartnerArea =
  | 'ecosystem'
  | 'automation'
  | 'ai_productivity'
  | 'fintech'
  | 'crm_design';

export interface PartnerOffer {
  id: string;
  slug: string;
  kind: PartnerKind;
  area: PartnerArea;
  name: string;
  serviceKey: string;
  domain: string;
  color: string;
  tagline: string;
  benefit: string;
  promoCode: string;
  ctaLabel: string;
  destinationUrl: string;
  categories: SubscriptionCategory[];
  matchServiceKeys: string[];
  priority: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface PartnerOfferInput {
  slug: string;
  kind: PartnerKind;
  area: PartnerArea;
  name: string;
  serviceKey: string;
  domain: string;
  color: string;
  tagline: string;
  benefit: string;
  promoCode: string;
  ctaLabel: string;
  destinationUrl: string;
  categories: SubscriptionCategory[];
  matchServiceKeys: string[];
  priority: number;
  active: boolean;
}

export interface PartnerClickEvent {
  id: string;
  offerId: string;
  kind: PartnerKind;
  placement: PartnerPlacement;
  createdAt?: unknown;
}

export interface CustomBrand {
  id: string;
  key: string; // normalized slug matching doc ID (1..40, a-z0-9-)
  name: string;
  domain: string;
  logoUrl: string; // "" or strict https:// URL
  category: SubscriptionCategory;
  color: string; // #RRGGBB
  defaultPrice: number;
  active: boolean; // false = hidden/dismissed from alerts & catalog
  updatedAt?: unknown;
}

export interface CustomBrandInput {
  key: string;
  name: string;
  domain: string;
  logoUrl: string;
  category: SubscriptionCategory;
  color: string;
  defaultPrice: number;
  active: boolean;
}

/** Zero-PII aggregate usage event emitted when a user creates a subscription. */
export interface SubscriptionEvent {
  id: string;
  brandKey: string; // normalized slug (1..40, a-z0-9-)
  brandName: string; // 1..60
  domain: string; // 0..120
  category: SubscriptionCategory;
  billingCycle: BillingCycle;
  currency: CurrencyCode;
  priceMonthly: number; // normalized monthly equivalent (0..100000)
  isUnknownBrand: boolean;
  createdAt?: unknown;
}

export type LegalTab = 'disclosure' | 'privacy' | 'terms';


import { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart3,
  CalendarDays,
  Coins,
  Gift,
  Globe,
  List,
  Plus,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { CustomSelect } from './components/CustomSelect';
import { InsightsView } from './components/InsightsView';
import { LegalDisclosureModal } from './components/LegalDisclosureModal';
import { NotificationsPanel } from './components/NotificationsPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PartnerBenefitsModal } from './components/PartnerBenefitsModal';
import { PaymentMethodsModal } from './components/PaymentMethodsModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsSheet } from './components/SettingsSheet';
import { ShareSubscriptionModal } from './components/ShareSubscriptionModal';
import { SharedCalendarsModal } from './components/SharedCalendarsModal';
import { SubscriptionCalendar } from './components/SubscriptionCalendar';
import { SubscriptionDetailDrawer } from './components/SubscriptionDetailDrawer';
import { SubscriptionModal } from './components/SubscriptionModal';
import { SubscriptionsListView } from './components/SubscriptionsListView';
import { TopBar } from './components/TopBar';
import { UpcomingPanel, type SortMode } from './components/UpcomingPanel';
import { CONCEPT_STARTER_SUBSCRIPTIONS } from './data/brandCatalog';
import { APP_ADMIN_EMAIL, DEFAULT_PARTNER_OFFERS } from './data/partnerCatalog';
import {
  BrandRegistryProvider,
  normalizeBrandSlug,
  sanitizeCustomBrandInput,
} from './lib/brandRegistry';
import {
  CURRENCY_OPTIONS,
  getMonthlyChargeForCalendar,
  getMonthlyEquivalent,
  monthKey,
} from './lib/billing';
import {
  detectBrowserCurrency,
  LANGUAGE_OPTIONS,
  useI18n,
  type LanguagePreference,
} from './lib/i18n';
import {
  auth,
  clearCachedGmailToken,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogleForGmail,
  signOutGoogle,
  testConnection,
} from './lib/firebase';
import { mergePartnerCatalog, sanitizePartnerOfferInput } from './lib/partners';
import {
  displayNameFromEmail,
  emailToMapKey,
  formatPaymentMethodLabel,
  memberPaidEntryKey,
  sanitizeCalendarInput,
  sanitizePaymentMethodInput,
  sanitizeSubscriptionInput,
} from './lib/validation';
import type {
  ActiveView,
  AppNotification,
  BrandCatalogItem,
  CurrencyCode,
  CustomBrand,
  CustomBrandInput,
  LegalTab,
  PartnerClickEvent,
  PartnerOffer,
  PartnerOfferInput,
  PartnerPlacement,
  PaymentMethod,
  PaymentMethodInput,
  SharedCalendar,
  SharedCalendarInput,
  Subscription,
  SubscriptionEvent,
  SubscriptionInput,
  ThemeMode,
} from './types';

const GUEST_STORAGE_KEY = 'cuota_guest_subscriptions_v1';
const GUEST_WALLET_STORAGE_KEY = 'cuota_payment_methods_v1';
const THEME_STORAGE_KEY = 'cuota_theme_v1';
const CURRENCY_STORAGE_KEY = 'cuota_currency_v1';
const BUDGET_STORAGE_KEY = 'cuota_budget_v1';

function buildInitialGuestSubs(): Subscription[] {
  return CONCEPT_STARTER_SUBSCRIPTIONS.map((item, idx) => ({
    ...item,
    id: `guest-${item.serviceKey || idx}`,
    ownerId: 'guest',
  }));
}

function loadGuestSubs(): Subscription[] {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return buildInitialGuestSubs();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return buildInitialGuestSubs();
  } catch {
    return buildInitialGuestSubs();
  }
}

function loadGuestWallet(): PaymentMethod[] {
  try {
    const raw = localStorage.getItem(GUEST_WALLET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage failures
  }
  return 'light';
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  }
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  const { lang, langPreference, setLangPreference, t, months, fmtMoney } = useI18n();
  // Theme state synced cleanly to <html class="dark">
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);

  // Auth & loading state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  // Data state (guest localStorage or live Firestore)
  const [guestSubs, setGuestSubs] = useState<Subscription[]>(loadGuestSubs);
  const [cloudSubs, setCloudSubs] = useState<Subscription[]>([]);
  const [guestWallet, setGuestWallet] = useState<PaymentMethod[]>(loadGuestWallet);
  const [cloudWallet, setCloudWallet] = useState<PaymentMethod[]>([]);
  const [ownedSharedSubs, setOwnedSharedSubs] = useState<Subscription[]>([]);
  const [incomingSharedSubs, setIncomingSharedSubs] = useState<Subscription[]>([]);
  const [ownedCalendars, setOwnedCalendars] = useState<SharedCalendar[]>([]);
  const [incomingCalendars, setIncomingCalendars] = useState<SharedCalendar[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [cloudPartnerOverrides, setCloudPartnerOverrides] = useState<PartnerOffer[]>([]);
  const [partnerClicks, setPartnerClicks] = useState<PartnerClickEvent[]>([]);
  const [customBrands, setCustomBrands] = useState<CustomBrand[]>([]);
  const [subscriptionEvents, setSubscriptionEvents] = useState<SubscriptionEvent[]>([]);

  // Calendar scope filter ('all' | 'personal' | 'shared' | `cal:${id}`)
  const [calendarScope, setCalendarScope] = useState<string>('all');

  // Preferences state
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(() => {
    try {
      const c = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (CURRENCY_OPTIONS.some((opt) => opt.code === c)) return c as CurrencyCode;
    } catch {
      // ignore
    }
    return detectBrowserCurrency();
  });
  const [monthlyBudget, setMonthlyBudget] = useState<number>(() => {
    try {
      const b = Number(localStorage.getItem(BUDGET_STORAGE_KEY));
      return Number.isFinite(b) && b >= 0 ? b : 0;
    } catch {
      return 0;
    }
  });

  // Navigation & UI state (default January 2027 to mirror concept calendar weekdays)
  const [activeView, setActiveView] = useState<ActiveView>('calendar');
  const [year, setYear] = useState(2027);
  const [monthIndex0, setMonthIndex0] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('date');

  // Modals & Drawers
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [presetDay, setPresetDay] = useState<number | undefined>(undefined);
  const [presetBrand, setPresetBrand] = useState<BrandCatalogItem | null>(null);
  const [detailSubId, setDetailSubId] = useState<string | null>(null);
  const [shareSubId, setShareSubId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sharedCalendarsOpen, setSharedCalendarsOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const budgetDebounceRef = useRef<number | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }

  // Sync Tailwind .dark class on <html> and mobile browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0A0C10' : '#F5F6F8');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist guest subscriptions & wallet locally
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestSubs));
    } catch {
      // ignore
    }
  }, [guestSubs, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_WALLET_STORAGE_KEY, JSON.stringify(guestWallet));
    } catch {
      // ignore
    }
  }, [guestWallet, user]);

  // Startup Firestore connectivity check + Auth subscription
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      if (!nextUser) {
        clearCachedGmailToken();
      }
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load Firestore subscriptions (live sync) & preferences (one-time getDoc) when signed in
  const uid = user?.uid;
  const userEmailLower = user?.email ? user.email.trim().toLowerCase() : '';
  const userEmailVerified = Boolean(user?.emailVerified && userEmailLower);
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudSubs([]);
      setCloudWallet([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const subsPath = `users/${uid}/subscriptions`;
    const q = query(
      collection(db, subsPath),
      where('ownerId', '==', uid),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: Subscription[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId || uid),
            name: String(d.name || ''),
            serviceKey: String(d.serviceKey || ''),
            domain: String(d.domain || ''),
            category: d.category || 'other',
            price: Number(d.price) || 0,
            currency: d.currency || 'USD',
            billingCycle: d.billingCycle || 'monthly',
            billingDay: Number(d.billingDay) || 1,
            billingMonth: Number(d.billingMonth) || 1,
            paymentMethod: String(d.paymentMethod || ''),
            notes: String(d.notes || ''),
            color: String(d.color || '#2563EB'),
            status: d.status === 'paused' ? 'paused' : 'active',
            paidMonths: Array.isArray(d.paidMonths) ? d.paidMonths : [],
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        setCloudSubs(rows);
        setDataLoading(false);
      },
      (error) => {
        setDataLoading(false);
        handleFirestoreError(error, OperationType.LIST, subsPath);
      }
    );

    // Load preferences once
    const prefRef = doc(db, 'users', uid, 'preferences', 'general');
    getDoc(prefRef)
      .then((snap) => {
        if (!snap.exists()) return;
        const p = snap.data();
        if (CURRENCY_OPTIONS.some((o) => o.code === p.defaultCurrency)) {
          setDefaultCurrency(p.defaultCurrency as CurrencyCode);
        }
        if (typeof p.monthlyBudget === 'number' && Number.isFinite(p.monthlyBudget)) {
          setMonthlyBudget(p.monthlyBudget);
        }
        if (p.theme === 'light' || p.theme === 'dark') {
          setTheme(p.theme);
        }
      })
      .catch((error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}/preferences/general`);
      });

    // Live sync owner-only payment methods (strictly non-sensitive aliases)
    const pmPath = `users/${uid}/paymentMethods`;
    const pmQuery = query(
      collection(db, pmPath),
      where('ownerId', '==', uid),
      limit(30)
    );
    const unsubPm = onSnapshot(
      pmQuery,
      (snapshot) => {
        const list: PaymentMethod[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId || uid),
            alias: String(d.alias || ''),
            institution: String(d.institution || ''),
            type: d.type || 'other',
            network: d.network || 'other',
            last4: String(d.last4 || ''),
            color: String(d.color || '#0F172A'),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        setCloudWallet(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, pmPath)
    );

    return () => {
      unsubscribe();
      unsubPm();
    };
  }, [authReady, uid]);

  // Load collaborative shared subscriptions, shared calendars, and notifications
  useEffect(() => {
    if (!authReady || !uid || !userEmailVerified) {
      setOwnedSharedSubs([]);
      setIncomingSharedSubs([]);
      setOwnedCalendars([]);
      setIncomingCalendars([]);
      setNotifications([]);
      return;
    }

    const mapSharedSub = (id: string, d: Record<string, unknown>, incoming: boolean): Subscription => ({
      id,
      ownerId: String(d.ownerId || ''),
      ownerEmail: String(d.ownerEmail || ''),
      ownerName: String(d.ownerName || ''),
      sharedWithEmails: Array.isArray(d.sharedWithEmails) ? (d.sharedWithEmails as string[]) : [],
      acceptedEmails: Array.isArray(d.acceptedEmails) ? (d.acceptedEmails as string[]) : [],
      declinedEmails: Array.isArray(d.declinedEmails) ? (d.declinedEmails as string[]) : [],
      memberNames: d.memberNames && typeof d.memberNames === 'object' ? (d.memberNames as Record<string, string>) : {},
      memberPaidEntries: Array.isArray(d.memberPaidEntries) ? (d.memberPaidEntries as string[]) : [],
      splitCost: Boolean(d.splitCost),
      calendarId: String(d.calendarId || ''),
      isShared: true,
      isIncomingShared: incoming,
      name: String(d.name || ''),
      serviceKey: String(d.serviceKey || ''),
      domain: String(d.domain || ''),
      category: (d.category as Subscription['category']) || 'other',
      price: Number(d.price) || 0,
      currency: (d.currency as CurrencyCode) || 'USD',
      billingCycle: (d.billingCycle as Subscription['billingCycle']) || 'monthly',
      billingDay: Number(d.billingDay) || 1,
      billingMonth: Number(d.billingMonth) || 1,
      paymentMethod: String(d.paymentMethod || ''),
      notes: String(d.notes || ''),
      color: String(d.color || '#2563EB'),
      status: d.status === 'paused' ? 'paused' : 'active',
      paidMonths: Array.isArray(d.paidMonths) ? (d.paidMonths as string[]) : [],
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    });

    const mapCal = (id: string, d: Record<string, unknown>): SharedCalendar => ({
      id,
      ownerId: String(d.ownerId || ''),
      ownerEmail: String(d.ownerEmail || ''),
      ownerName: String(d.ownerName || ''),
      name: String(d.name || ''),
      description: String(d.description || ''),
      memberEmails: Array.isArray(d.memberEmails) ? (d.memberEmails as string[]) : [],
      color: String(d.color || '#2563EB'),
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    });

    const unsubOwnedShared = onSnapshot(
      query(collection(db, 'sharedSubscriptions'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setOwnedSharedSubs(snap.docs.map((ds) => mapSharedSub(ds.id, ds.data(), false)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sharedSubscriptions (owned)')
    );

    const unsubIncomingShared = onSnapshot(
      query(
        collection(db, 'sharedSubscriptions'),
        where('sharedWithEmails', 'array-contains', userEmailLower),
        limit(100)
      ),
      (snap) => {
        setIncomingSharedSubs(snap.docs.map((ds) => mapSharedSub(ds.id, ds.data(), true)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sharedSubscriptions (incoming)')
    );

    const unsubOwnedCals = onSnapshot(
      query(collection(db, 'sharedCalendars'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setOwnedCalendars(snap.docs.map((ds) => mapCal(ds.id, ds.data())));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sharedCalendars (owned)')
    );

    const unsubIncomingCals = onSnapshot(
      query(
        collection(db, 'sharedCalendars'),
        where('memberEmails', 'array-contains', userEmailLower),
        limit(50)
      ),
      (snap) => {
        setIncomingCalendars(snap.docs.map((ds) => mapCal(ds.id, ds.data())));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'sharedCalendars (incoming)')
    );

    const unsubNotifications = onSnapshot(
      query(
        collection(db, 'notifications'),
        where('recipientEmail', '==', userEmailLower),
        limit(60)
      ),
      (snap) => {
        const list: AppNotification[] = snap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: ds.id,
            recipientEmail: String(d.recipientEmail || ''),
            recipientUid: String(d.recipientUid || ''),
            senderId: String(d.senderId || ''),
            senderEmail: String(d.senderEmail || ''),
            senderName: String(d.senderName || ''),
            type: d.type || 'subscription_invite',
            targetId: String(d.targetId || ''),
            targetName: String(d.targetName || ''),
            serviceKey: String(d.serviceKey || ''),
            domain: String(d.domain || ''),
            color: String(d.color || '#2563EB'),
            price: Number(d.price) || 0,
            currency: d.currency || 'USD',
            billingDay: Number(d.billingDay) || 1,
            splitCost: Boolean(d.splitCost),
            memberCount: Number(d.memberCount) || 1,
            message: String(d.message || ''),
            status: d.status === 'accepted' || d.status === 'declined' ? d.status : 'pending',
            read: Boolean(d.read),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        // Sort newest first in JS (avoids composite index requirements)
        list.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setNotifications(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubOwnedShared();
      unsubIncomingShared();
      unsubOwnedCals();
      unsubIncomingCals();
      unsubNotifications();
    };
  }, [authReady, uid, userEmailVerified, userEmailLower]);

  // Load live partner/ecosystem catalog overrides (public active offers; full catalog + click stats for app admin)
  const isAppAdmin = Boolean(userEmailVerified && userEmailLower === APP_ADMIN_EMAIL);
  useEffect(() => {
    const offersQuery = isAppAdmin
      ? query(collection(db, 'partnerOffers'), limit(60))
      : query(collection(db, 'partnerOffers'), where('active', '==', true), limit(60));

    const unsubOffers = onSnapshot(
      offersQuery,
      (snap) => {
        const list: PartnerOffer[] = snap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: ds.id,
            slug: String(d.slug || ds.id),
            kind: d.kind === 'ecosystem' ? 'ecosystem' : 'affiliate',
            area: d.area || 'ai_productivity',
            name: String(d.name || ''),
            serviceKey: String(d.serviceKey || ''),
            domain: String(d.domain || ''),
            color: String(d.color || '#2563EB'),
            tagline: String(d.tagline || ''),
            benefit: String(d.benefit || ''),
            promoCode: String(d.promoCode || ''),
            ctaLabel: String(d.ctaLabel || 'Ver oferta'),
            destinationUrl: String(d.destinationUrl || ''),
            categories: Array.isArray(d.categories) ? d.categories : ['other'],
            matchServiceKeys: Array.isArray(d.matchServiceKeys) ? d.matchServiceKeys : [],
            priority: Number(d.priority) || 50,
            active: Boolean(d.active),
            updatedAt: d.updatedAt,
          };
        });
        setCloudPartnerOverrides(list);
      },
      () => {
        // Non-blocking: static defaults remain available even if offline
      }
    );

    const brandsQuery = isAppAdmin
      ? query(collection(db, 'customBrands'), limit(150))
      : query(collection(db, 'customBrands'), where('active', '==', true), limit(150));

    const unsubBrands = onSnapshot(
      brandsQuery,
      (snap) => {
        const list: CustomBrand[] = snap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: ds.id,
            key: String(d.key || ds.id),
            name: String(d.name || ''),
            domain: String(d.domain || ''),
            logoUrl: String(d.logoUrl || ''),
            category: d.category || 'other',
            color: String(d.color || '#2563EB'),
            defaultPrice: Number(d.defaultPrice) || 0,
            active: Boolean(d.active),
            updatedAt: d.updatedAt,
          };
        });
        setCustomBrands(list);
      },
      () => {
        // Non-blocking: built-in Simple Icons and domain favicons remain available
      }
    );

    if (!isAppAdmin) {
      setPartnerClicks([]);
      setSubscriptionEvents([]);
      return () => {
        unsubOffers();
        unsubBrands();
      };
    }

    const unsubClicks = onSnapshot(
      query(collection(db, 'partnerClicks'), limit(300)),
      (snap) => {
        const list: PartnerClickEvent[] = snap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: ds.id,
            offerId: String(d.offerId || ''),
            kind: d.kind === 'ecosystem' ? 'ecosystem' : 'affiliate',
            placement: d.placement || 'benefits_hub',
            createdAt: d.createdAt,
          };
        });
        setPartnerClicks(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'partnerClicks')
    );

    const unsubSubEvents = onSnapshot(
      query(collection(db, 'subscriptionEvents'), limit(500)),
      (snap) => {
        const list: SubscriptionEvent[] = snap.docs.map((ds) => {
          const d = ds.data();
          return {
            id: ds.id,
            brandKey: String(d.brandKey || ''),
            brandName: String(d.brandName || ''),
            domain: String(d.domain || ''),
            category: d.category || 'other',
            billingCycle: d.billingCycle || 'monthly',
            currency: d.currency || 'USD',
            priceMonthly: Number(d.priceMonthly) || 0,
            isUnknownBrand: Boolean(d.isUnknownBrand),
            createdAt: d.createdAt,
          };
        });
        setSubscriptionEvents(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'subscriptionEvents')
    );

    return () => {
      unsubOffers();
      unsubBrands();
      unsubClicks();
      unsubSubEvents();
    };
  }, [isAppAdmin]);

  const pendingUnknownCount = useMemo(() => {
    if (!isAppAdmin) return 0;
    const resolvedKeys = new Set(customBrands.map((b) => b.key.toLowerCase()));
    const unknownKeys = new Set<string>();
    for (const ev of subscriptionEvents) {
      if (!ev.isUnknownBrand) continue;
      const key = normalizeBrandSlug(ev.brandKey || ev.brandName);
      if (!resolvedKeys.has(key)) unknownKeys.add(key);
    }
    return unknownKeys.size;
  }, [isAppAdmin, customBrands, subscriptionEvents]);

  // Save user preferences helper (creates or updates cleanly)
  async function persistPreferences(partial: {
    defaultCurrency?: CurrencyCode;
    monthlyBudget?: number;
    theme?: ThemeMode;
  }) {
    const nextCurrency = partial.defaultCurrency ?? defaultCurrency;
    const nextBudget = partial.monthlyBudget ?? monthlyBudget;
    const nextTheme = partial.theme ?? theme;

    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, nextCurrency);
      localStorage.setItem(BUDGET_STORAGE_KEY, String(nextBudget));
    } catch {
      // ignore
    }

    if (!uid) return;
    const path = `users/${uid}/preferences/general`;
    try {
      const ref = doc(db, 'users', uid, 'preferences', 'general');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          defaultCurrency: nextCurrency,
          monthlyBudget: Math.max(0, Math.min(1000000, Number(nextBudget) || 0)),
          theme: nextTheme,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: uid,
          defaultCurrency: nextCurrency,
          monthlyBudget: Math.max(0, Math.min(1000000, Number(nextBudget) || 0)),
          theme: nextTheme,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  function handleToggleTheme(next: ThemeMode) {
    setTheme(next);
    if (uid) {
      void persistPreferences({ theme: next });
    }
  }

  function handleChangeCurrency(next: CurrencyCode) {
    setDefaultCurrency(next);
    void persistPreferences({ defaultCurrency: next });
  }

  function handleUpdateBudget(value: number) {
    setMonthlyBudget(value);
    if (budgetDebounceRef.current) window.clearTimeout(budgetDebounceRef.current);
    budgetDebounceRef.current = window.setTimeout(() => {
      void persistPreferences({ monthlyBudget: value });
    }, 800);
  }

  // Auth actions
  async function handleSignIn() {
    setAuthBusy(true);
    try {
      await signInWithGoogleForGmail();
      showToast(t.toastSignedIn);
    } catch {
      showToast(t.toastSignInFailed);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    try {
      await signOutGoogle();
      setDetailSubId(null);
      setShareSubId(null);
      setNotificationsOpen(false);
      setSharedCalendarsOpen(false);
      setWalletOpen(false);
      setCalendarScope('all');
      showToast(t.toastSignedOut);
    } finally {
      setAuthBusy(false);
    }
  }

  const sharedCalendars = useMemo(() => {
    const map = new Map<string, SharedCalendar>();
    for (const c of ownedCalendars) map.set(c.id, c);
    for (const c of incomingCalendars) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
    return Array.from(map.values());
  }, [ownedCalendars, incomingCalendars]);

  const sharedSubscriptionsAll = useMemo(() => {
    const map = new Map<string, Subscription>();
    for (const s of ownedSharedSubs) map.set(s.id, s);
    for (const s of incomingSharedSubs) {
      if (!map.has(s.id)) map.set(s.id, s);
    }
    return Array.from(map.values());
  }, [ownedSharedSubs, incomingSharedSubs]);

  // Combined subscriptions (personal + outgoing sharing overlays + accepted incoming shared)
  const allSubscriptions = useMemo(() => {
    if (!uid) return guestSubs;
    const sharedById = new Map(ownedSharedSubs.map((s) => [s.id, s]));
    const personal = cloudSubs.map((sub) => {
      const overlay = sharedById.get(sub.id);
      if (!overlay) return sub;
      return {
        ...sub,
        isShared: true,
        isIncomingShared: false,
        ownerEmail: overlay.ownerEmail,
        ownerName: overlay.ownerName,
        sharedWithEmails: overlay.sharedWithEmails,
        acceptedEmails: overlay.acceptedEmails,
        declinedEmails: overlay.declinedEmails,
        memberNames: overlay.memberNames,
        memberPaidEntries: overlay.memberPaidEntries,
        splitCost: overlay.splitCost,
        calendarId: overlay.calendarId,
        paidMonths: overlay.paidMonths,
      };
    });
    const acceptedIncoming = incomingSharedSubs.filter((s) => {
      const declined = (s.declinedEmails || []).map((e) => e.toLowerCase());
      return !declined.includes(userEmailLower);
    });
    return [...personal, ...acceptedIncoming];
  }, [uid, guestSubs, cloudSubs, ownedSharedSubs, incomingSharedSubs, userEmailLower]);

  // Filtered view based on calendar scope selector
  const subscriptions = useMemo(() => {
    if (calendarScope === 'all') return allSubscriptions;
    if (calendarScope === 'personal') return allSubscriptions.filter((s) => !s.isShared);
    if (calendarScope === 'shared') return allSubscriptions.filter((s) => s.isShared);
    if (calendarScope.startsWith('cal:')) {
      const targetCalId = calendarScope.slice(4);
      return allSubscriptions.filter((s) => s.calendarId === targetCalId);
    }
    return allSubscriptions;
  }, [allSubscriptions, calendarScope]);

  const hasSharedContent =
    Boolean(uid) && (sharedCalendars.length > 0 || ownedSharedSubs.length > 0 || incomingSharedSubs.length > 0);
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const detailSub = useMemo(
    () => allSubscriptions.find((s) => s.id === detailSubId) ?? null,
    [allSubscriptions, detailSubId]
  );
  const shareSub = useMemo(
    () => allSubscriptions.find((s) => s.id === shareSubId) ?? null,
    [allSubscriptions, shareSubId]
  );

  const paymentMethods = uid ? cloudWallet : guestWallet;
  const walletTotalsByLabel = useMemo(() => {
    const pmByKey = new Map<string, PaymentMethod>();
    for (const pm of paymentMethods) {
      pmByKey.set(formatPaymentMethodLabel(pm).toLowerCase(), pm);
      pmByKey.set(pm.alias.toLowerCase(), pm);
    }
    const map = new Map<string, { total: number; count: number }>();
    for (const sub of allSubscriptions) {
      if (sub.status !== 'active' || sub.isIncomingShared) continue;
      const raw = (sub.paymentMethod || '').trim().toLowerCase();
      if (!raw) continue;
      const matched = pmByKey.get(raw);
      const key = matched ? formatPaymentMethodLabel(matched).toLowerCase() : raw;
      const prev = map.get(key) || { total: 0, count: 0 };
      map.set(key, {
        total: prev.total + getMonthlyEquivalent(sub),
        count: prev.count + 1,
      });
    }
    return map;
  }, [allSubscriptions, paymentMethods]);

  // Month navigation
  function handlePrevMonth() {
    setSelectedDay(null);
    if (monthIndex0 === 0) {
      setMonthIndex0(11);
      setYear((y) => y - 1);
    } else {
      setMonthIndex0((m) => m - 1);
    }
  }

  function handleNextMonth() {
    setSelectedDay(null);
    if (monthIndex0 === 11) {
      setMonthIndex0(0);
      setYear((y) => y + 1);
    } else {
      setMonthIndex0((m) => m + 1);
    }
  }

  function handleJumpToday() {
    const now = new Date();
    setYear(now.getFullYear());
    setMonthIndex0(now.getMonth());
    setSelectedDay(null);
  }

  // CRUD handlers
  async function handleSaveSubscription(input: SubscriptionInput, editingId?: string) {
    const clean = sanitizeSubscriptionInput(input);

    if (!uid) {
      if (editingId) {
        setGuestSubs((prev) =>
          prev.map((s) => (s.id === editingId ? { ...s, ...clean } : s))
        );
        showToast(t.toastSubUpdated);
      } else {
        const newSub: Subscription = {
          ...clean,
          id: generateId(),
          ownerId: 'guest',
        };
        setGuestSubs((prev) => [...prev, newSub]);
        showToast(t.toastSubAddedLocal);
      }
      return;
    }

    if (editingId) {
      const path = `users/${uid}/subscriptions/${editingId}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'subscriptions', editingId), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
        // Keep shared mirror in sync if this subscription is shared (never expose bank/card alias)
        if (ownedSharedSubs.some((s) => s.id === editingId)) {
          await updateDoc(doc(db, 'sharedSubscriptions', editingId), {
            ...clean,
            paymentMethod: '',
            updatedAt: serverTimestamp(),
          });
        }
        showToast(t.toastSubUpdated);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      const newId = generateId();
      const path = `users/${uid}/subscriptions/${newId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'subscriptions', newId), {
          ownerId: uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Non-blocking zero-PII event for admin commercial analytics & unknown-app logo alerts
        if (userEmailVerified) {
          const brandSlug = normalizeBrandSlug(clean.serviceKey || clean.name);
          const isUnknownBrand =
            !clean.serviceKey && !customBrands.some((cb) => cb.key.toLowerCase() === brandSlug);
          const monthlyEq = getMonthlyEquivalent({
            ...clean,
            id: newId,
            ownerId: uid,
          });
          setDoc(doc(db, 'subscriptionEvents', generateId()), {
            brandKey: brandSlug,
            brandName: clean.name.slice(0, 60),
            domain: clean.domain.slice(0, 120),
            category: clean.category,
            billingCycle: clean.billingCycle,
            currency: clean.currency,
            priceMonthly: Math.max(0, Math.min(100000, Math.round(monthlyEq * 100) / 100)),
            isUnknownBrand,
            createdAt: serverTimestamp(),
          }).catch(() => {
            // Non-blocking: never interrupt user save flow
          });
        }

        showToast(t.toastSubSavedCloud);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }

  async function handleTogglePaid(sub: Subscription, targetMonthKey: string) {
    const alreadyPaid = sub.paidMonths.includes(targetMonthKey);
    const nextPaidMonths = alreadyPaid
      ? sub.paidMonths.filter((m) => m !== targetMonthKey)
      : [...sub.paidMonths, targetMonthKey].sort().slice(-60);

    if (!uid) {
      setGuestSubs((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, paidMonths: nextPaidMonths } : s))
      );
      showToast(alreadyPaid ? t.toastPaymentPending : t.toastPaymentPaid);
      return;
    }

    try {
      if (sub.isIncomingShared) {
        const entry = memberPaidEntryKey(targetMonthKey, userEmailLower);
        const existingEntries = sub.memberPaidEntries || [];
        const nextEntries = alreadyPaid
          ? existingEntries.filter((e) => e !== entry)
          : Array.from(new Set([...existingEntries, entry])).slice(-400);
        await updateDoc(doc(db, 'sharedSubscriptions', sub.id), {
          paidMonths: nextPaidMonths,
          memberPaidEntries: nextEntries,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'users', uid, 'subscriptions', sub.id), {
          paidMonths: nextPaidMonths,
          updatedAt: serverTimestamp(),
        });
        if (sub.isShared) {
          await updateDoc(doc(db, 'sharedSubscriptions', sub.id), {
            paidMonths: nextPaidMonths,
            updatedAt: serverTimestamp(),
          });
        }
      }
      showToast(alreadyPaid ? t.toastPaymentPending : t.toastPaymentPaid);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `subscriptions/${sub.id}`);
    }
  }

  async function handleToggleMemberPaid(
    sub: Subscription,
    memberEmail: string,
    targetMonthKey: string
  ) {
    if (!uid || !sub.isShared) return;
    const entry = memberPaidEntryKey(targetMonthKey, memberEmail);
    const currentEntries = sub.memberPaidEntries || [];
    const alreadyPaid = currentEntries.includes(entry);
    const nextEntries = alreadyPaid
      ? currentEntries.filter((e) => e !== entry)
      : Array.from(new Set([...currentEntries, entry])).slice(-400);

    const path = `sharedSubscriptions/${sub.id}`;
    try {
      await updateDoc(doc(db, 'sharedSubscriptions', sub.id), {
        memberPaidEntries: nextEntries,
        updatedAt: serverTimestamp(),
      });
      showToast(alreadyPaid ? t.toastQuotaPending : t.toastQuotaPaid);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function handleSaveSharing(
    sub: Subscription,
    payload: {
      sharedWithEmails: string[];
      splitCost: boolean;
      calendarId: string;
    }
  ) {
    if (!uid || !userEmailVerified) return;
    const ownerName = (user?.displayName || displayNameFromEmail(userEmailLower)).slice(0, 60);
    const existingShared = ownedSharedSubs.find((s) => s.id === sub.id);
    const prevEmails = new Set((existingShared?.sharedWithEmails || []).map((e) => e.toLowerCase()));

    if (payload.sharedWithEmails.length === 0) {
      if (existingShared) {
        await deleteDoc(doc(db, 'sharedSubscriptions', sub.id));
        showToast(t.toastUnshared);
      }
      return;
    }

    const nextNames: Record<string, string> = { ...(existingShared?.memberNames || {}) };
    nextNames[emailToMapKey(userEmailLower)] = ownerName;
    for (const email of payload.sharedWithEmails) {
      const k = emailToMapKey(email);
      if (!nextNames[k]) {
        nextNames[k] = displayNameFromEmail(email);
      }
    }

    const clean = sanitizeSubscriptionInput(sub);
    const sharedPath = `sharedSubscriptions/${sub.id}`;
    try {
      if (existingShared) {
        const nextAccepted = (existingShared.acceptedEmails || []).filter((e) =>
          payload.sharedWithEmails.includes(e)
        );
        const nextDeclined = (existingShared.declinedEmails || []).filter((e) =>
          payload.sharedWithEmails.includes(e)
        );
        await updateDoc(doc(db, 'sharedSubscriptions', sub.id), {
          ...clean,
          paymentMethod: '',
          ownerName,
          sharedWithEmails: payload.sharedWithEmails,
          acceptedEmails: nextAccepted,
          declinedEmails: nextDeclined,
          memberNames: nextNames,
          memberPaidEntries: existingShared.memberPaidEntries || [],
          splitCost: payload.splitCost,
          calendarId: payload.calendarId,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'sharedSubscriptions', sub.id), {
          ownerId: uid,
          ownerEmail: userEmailLower,
          ownerName,
          sharedWithEmails: payload.sharedWithEmails,
          acceptedEmails: [],
          declinedEmails: [],
          memberNames: nextNames,
          memberPaidEntries: [],
          splitCost: payload.splitCost,
          calendarId: payload.calendarId,
          ...clean,
          paymentMethod: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Send in-app invite notification to newly added collaborators
      const newlyAdded = payload.sharedWithEmails.filter((e) => !prevEmails.has(e));
      if (newlyAdded.length > 0) {
        const batch = writeBatch(db);
        const memberCount = Math.min(25, 1 + payload.sharedWithEmails.length);
        const perPerson = payload.splitCost ? clean.price / memberCount : clean.price;
        for (const recipientEmail of newlyAdded) {
          const notifId = generateId();
          batch.set(doc(db, 'notifications', notifId), {
            recipientEmail,
            recipientUid: '',
            senderId: uid,
            senderEmail: userEmailLower,
            senderName: ownerName,
            type: 'subscription_invite',
            targetId: sub.id,
            targetName: clean.name,
            serviceKey: clean.serviceKey,
            domain: clean.domain,
            color: clean.color,
            price: clean.price,
            currency: clean.currency,
            billingDay: clean.billingDay,
            splitCost: payload.splitCost,
            memberCount,
            message: `${ownerName} → ${clean.name} (${fmtMoney(perPerson, clean.currency)}${payload.splitCost ? ` ${t.eachShort}` : ''})`.slice(0, 240),
            status: 'pending',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
      showToast(
        newlyAdded.length > 0
          ? `${t.sharedLabel} · ${newlyAdded.length}`
          : t.toastSharingUpdated
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, sharedPath);
    }
  }

  async function handleSendInAppReminder(
    sub: Subscription,
    recipients: string[],
    customNote: string
  ) {
    if (!uid || !userEmailVerified || recipients.length === 0) return;
    const ownerName = (user?.displayName || displayNameFromEmail(userEmailLower)).slice(0, 60);
    const memberCount = Math.min(25, 1 + (sub.sharedWithEmails?.length || recipients.length));
    const perPerson = sub.splitCost ? sub.price / memberCount : sub.price;
    const baseMsg = `${ownerName} · ${sub.name} (${fmtMoney(perPerson, sub.currency)})`;
    const message = (customNote.trim() ? `${baseMsg}: ${customNote.trim()}` : baseMsg).slice(0, 240);

    try {
      const batch = writeBatch(db);
      for (const recipientEmail of recipients) {
        const notifId = generateId();
        batch.set(doc(db, 'notifications', notifId), {
          recipientEmail: recipientEmail.toLowerCase(),
          recipientUid: '',
          senderId: uid,
          senderEmail: userEmailLower,
          senderName: ownerName,
          type: 'payment_reminder',
          targetId: sub.id,
          targetName: sub.name.slice(0, 60),
          serviceKey: sub.serviceKey,
          domain: sub.domain,
          color: sub.color,
          price: sub.price,
          currency: sub.currency,
          billingDay: sub.billingDay,
          splitCost: Boolean(sub.splitCost),
          memberCount,
          message,
          status: 'accepted',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'notifications (reminder)');
    }
  }

  async function handleRespondInvite(
    notif: AppNotification,
    decision: 'accepted' | 'declined'
  ) {
    if (!uid || !userEmailVerified) return;
    const myName = (user?.displayName || displayNameFromEmail(userEmailLower)).slice(0, 60);
    try {
      await updateDoc(doc(db, 'notifications', notif.id), {
        status: decision,
        read: true,
        recipientUid: uid,
        updatedAt: serverTimestamp(),
      });

      if (notif.type === 'subscription_invite') {
        const subRef = doc(db, 'sharedSubscriptions', notif.targetId);
        const snap = await getDoc(subRef);
        if (snap.exists()) {
          const data = snap.data();
          const accepted = new Set<string>(Array.isArray(data.acceptedEmails) ? data.acceptedEmails : []);
          const declined = new Set<string>(Array.isArray(data.declinedEmails) ? data.declinedEmails : []);
          const names: Record<string, string> =
            data.memberNames && typeof data.memberNames === 'object' ? { ...data.memberNames } : {};
          names[emailToMapKey(userEmailLower)] = myName;

          if (decision === 'accepted') {
            accepted.add(userEmailLower);
            declined.delete(userEmailLower);
          } else {
            declined.add(userEmailLower);
            accepted.delete(userEmailLower);
          }

          await updateDoc(subRef, {
            acceptedEmails: Array.from(accepted).slice(0, 15),
            declinedEmails: Array.from(declined).slice(0, 15),
            memberNames: names,
            updatedAt: serverTimestamp(),
          });
        }
      }
      showToast(
        decision === 'accepted'
          ? `${t.sharedLabel}: ${notif.targetName}`
          : t.toastInviteDeclined
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notif.id}`);
    }
  }

  async function handleMarkNotificationRead(notif: AppNotification) {
    if (!uid || notif.read) return;
    try {
      await updateDoc(doc(db, 'notifications', notif.id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notif.id}`);
    }
  }

  async function handleMarkAllNotificationsRead() {
    if (!uid) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'notifications', n.id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications (markAll)');
    }
  }

  async function handleSaveCalendar(input: SharedCalendarInput, editingId?: string) {
    if (!uid || !userEmailVerified) return;
    const clean = sanitizeCalendarInput(input, userEmailLower);
    const ownerName = (user?.displayName || displayNameFromEmail(userEmailLower)).slice(0, 60);
    const prevMembers = new Set(
      editingId
        ? (ownedCalendars.find((c) => c.id === editingId)?.memberEmails || []).map((e) => e.toLowerCase())
        : []
    );

    const calId = editingId || generateId();
    try {
      if (editingId) {
        await updateDoc(doc(db, 'sharedCalendars', calId), {
          ownerName,
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'sharedCalendars', calId), {
          ownerId: uid,
          ownerEmail: userEmailLower,
          ownerName,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const newlyAdded = clean.memberEmails.filter((e) => !prevMembers.has(e));
      if (newlyAdded.length > 0) {
        const batch = writeBatch(db);
        for (const recipientEmail of newlyAdded) {
          const notifId = generateId();
          batch.set(doc(db, 'notifications', notifId), {
            recipientEmail,
            recipientUid: '',
            senderId: uid,
            senderEmail: userEmailLower,
            senderName: ownerName,
            type: 'calendar_invite',
            targetId: calId,
            targetName: clean.name.slice(0, 60),
            serviceKey: '',
            domain: '',
            color: clean.color,
            price: 0,
            currency: defaultCurrency,
            billingDay: 1,
            splitCost: false,
            memberCount: Math.min(25, 1 + clean.memberEmails.length),
            message: `${ownerName} compartió el calendario "${clean.name}" contigo`.slice(0, 240),
            status: 'accepted',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
      showToast(editingId ? t.toastCalendarUpdated : t.toastCalendarCreated);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `sharedCalendars/${calId}`);
    }
  }

  async function handleDeleteCalendar(cal: SharedCalendar) {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'sharedCalendars', cal.id));
      if (calendarScope === `cal:${cal.id}`) setCalendarScope('all');
      showToast(t.toastCalendarDeleted);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `sharedCalendars/${cal.id}`);
    }
  }

  async function handleSavePaymentMethod(input: PaymentMethodInput, editingId?: string) {
    const clean = sanitizePaymentMethodInput(input);
    if (!uid) {
      if (editingId) {
        setGuestWallet((prev) => prev.map((pm) => (pm.id === editingId ? { ...pm, ...clean } : pm)));
        showToast(t.toastMethodUpdated);
      } else {
        setGuestWallet((prev) => [...prev, { id: generateId(), ownerId: 'guest', ...clean }]);
        showToast(t.toastRefSavedLocal);
      }
      return;
    }

    const pmId = editingId || generateId();
    const path = `users/${uid}/paymentMethods/${pmId}`;
    try {
      if (editingId) {
        await updateDoc(doc(db, 'users', uid, 'paymentMethods', pmId), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
        showToast(t.toastMethodUpdated);
      } else {
        await setDoc(doc(db, 'users', uid, 'paymentMethods', pmId), {
          ownerId: uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(t.toastRefSavedCloud);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  async function handleDeletePaymentMethod(pm: PaymentMethod) {
    if (!uid) {
      setGuestWallet((prev) => prev.filter((item) => item.id !== pm.id));
      showToast(t.toastRefDeleted);
      return;
    }
    const path = `users/${uid}/paymentMethods/${pm.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'paymentMethods', pm.id));
      showToast(t.toastRefDeleted);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const partnerOffers = useMemo(
    () => mergePartnerCatalog(DEFAULT_PARTNER_OFFERS, cloudPartnerOverrides),
    [cloudPartnerOverrides]
  );

  const fintechWalletOffer = useMemo(
    () => partnerOffers.find((o) => o.active && o.area === 'fintech') ?? null,
    [partnerOffers]
  );

  function handleTrackPartnerClick(offer: PartnerOffer, placement: PartnerPlacement) {
    if (!uid || !userEmailVerified) return;
    const clickId = generateId();
    // Fire-and-forget zero-PII aggregate click event
    void setDoc(doc(db, 'partnerClicks', clickId), {
      offerId: offer.id,
      kind: offer.kind,
      placement,
      createdAt: serverTimestamp(),
    }).catch(() => {
      // Never disrupt user navigation on telemetry failure
    });
  }

  async function handleSavePartnerOffer(input: PartnerOfferInput, editingId?: string) {
    if (!isAppAdmin) return;
    const clean = sanitizePartnerOfferInput(input);
    const offerId = editingId || `${clean.kind === 'ecosystem' ? 'eco' : 'aff'}-${clean.slug}`.slice(0, 60);
    const path = `partnerOffers/${offerId}`;
    try {
      await setDoc(doc(db, 'partnerOffers', offerId), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
      showToast('Enlace de partner guardado');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  async function handleDeletePartnerOffer(offer: PartnerOffer) {
    if (!isAppAdmin) return;
    const path = `partnerOffers/${offer.id}`;
    try {
      await deleteDoc(doc(db, 'partnerOffers', offer.id));
      showToast('Override eliminado');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function handleSaveCustomBrand(input: CustomBrandInput) {
    if (!isAppAdmin) return;
    const clean = sanitizeCustomBrandInput(input);
    const path = `customBrands/${clean.key}`;
    try {
      await setDoc(doc(db, 'customBrands', clean.key), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
      showToast(clean.active ? 'Logo oficial publicado para todos' : 'Alerta ocultada');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  async function handleDeleteCustomBrand(brandKey: string) {
    if (!isAppAdmin) return;
    const path = `customBrands/${brandKey}`;
    try {
      await deleteDoc(doc(db, 'customBrands', brandKey));
      showToast('Marca verificada eliminada');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function handleToggleStatus(sub: Subscription) {
    if (sub.isIncomingShared) return;
    const nextStatus = sub.status === 'active' ? 'paused' : 'active';
    if (!uid) {
      setGuestSubs((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, status: nextStatus } : s))
      );
      showToast(nextStatus === 'paused' ? t.toastSubPaused : t.toastSubReactivated);
      return;
    }

    const path = `users/${uid}/subscriptions/${sub.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'subscriptions', sub.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      if (sub.isShared) {
        await updateDoc(doc(db, 'sharedSubscriptions', sub.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }
      showToast(nextStatus === 'paused' ? t.toastSubPaused : t.toastSubReactivated);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteSubscription(sub: Subscription) {
    if (sub.isIncomingShared) return;
    if (!uid) {
      setGuestSubs((prev) => prev.filter((s) => s.id !== sub.id));
      if (detailSubId === sub.id) setDetailSubId(null);
      showToast(t.toastSubDeleted);
      return;
    }

    const path = `users/${uid}/subscriptions/${sub.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'subscriptions', sub.id));
      if (sub.isShared) {
        await deleteDoc(doc(db, 'sharedSubscriptions', sub.id));
      }
      if (detailSubId === sub.id) setDetailSubId(null);
      showToast(t.toastSubDeleted);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function handleLoadSampleData() {
    if (!uid) {
      setGuestSubs(buildInitialGuestSubs());
      showToast(t.toastExamplesLoaded);
      return;
    }

    const path = `users/${uid}/subscriptions`;
    try {
      const batch = writeBatch(db);
      for (const sample of CONCEPT_STARTER_SUBSCRIPTIONS) {
        const clean = sanitizeSubscriptionInput(sample);
        const id = generateId();
        const ref = doc(db, 'users', uid, 'subscriptions', id);
        batch.set(ref, {
          ownerId: uid,
          ...clean,
          currency: defaultCurrency,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(t.toastExamplesSaved);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  // Monthly totals for current viewed month
  const currentMonthKey = monthKey(year, monthIndex0);
  const { monthlyTotal, paidTotal, dueTotal, dueCount } = useMemo(() => {
    let total = 0;
    let paid = 0;
    let count = 0;
    for (const sub of subscriptions) {
      const amt = getMonthlyChargeForCalendar(sub, year, monthIndex0);
      if (amt > 0) {
        total += amt;
        count += 1;
        if (sub.paidMonths.includes(currentMonthKey)) {
          paid += amt;
        }
      }
    }
    return {
      monthlyTotal: total,
      paidTotal: paid,
      dueTotal: Math.max(0, total - paid),
      dueCount: count,
    };
  }, [subscriptions, year, monthIndex0, currentMonthKey]);

  function openNewModal(day?: number, brand?: BrandCatalogItem) {
    setEditingSub(null);
    setPresetDay(day);
    setPresetBrand(brand ?? null);
    setModalOpen(true);
  }

  function openEditModal(sub: Subscription) {
    setDetailSubId(null);
    setEditingSub(sub);
    setPresetDay(undefined);
    setPresetBrand(null);
    setModalOpen(true);
  }

  return (
    <BrandRegistryProvider customBrands={customBrands}>
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] dark:bg-[#0A0C10] text-slate-900 dark:text-slate-100 transition-colors duration-200 pb-20 md:pb-12">
      <TopBar
        activeView={activeView}
        theme={theme}
        unreadNotifications={unreadNotifications}
        user={user}
        authReady={authReady}
        authBusy={authBusy}
        onChangeView={setActiveView}
        onToggleTheme={() => handleToggleTheme(theme === 'dark' ? 'light' : 'dark')}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-6 md:pt-8 space-y-4 sm:space-y-6 md:space-y-7">
        {/* Hero amount: serene centered concept layout on smartphone, workspace utility bar on desktop */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-5 pb-2 md:pb-6 md:border-b md:border-slate-200/80 md:dark:border-slate-800/80">
          <div className="min-w-0 flex flex-col-reverse md:flex-col items-center md:items-start text-center md:text-start">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-2 md:mt-0 md:text-xs">
              {dueTotal > 0 && paidTotal > 0
                ? `${t.pendingInMonth} ${months[monthIndex0].toLowerCase()}`
                : `${t.totalInMonth} ${months[monthIndex0].toLowerCase()}${activeView === 'insights' ? ` ${year}` : ''}`}
            </p>
            <h1 className="text-[46px] sm:text-5xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white md:mt-1.5 leading-none">
              {fmtMoney(dueTotal > 0 && paidTotal > 0 ? dueTotal : monthlyTotal, defaultCurrency)}
            </h1>
            <p className="hidden md:flex md:order-last text-sm text-slate-500 dark:text-slate-400 mt-2.5 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="tabular-nums">
                {dueCount} {dueCount === 1 ? t.subSingular : t.subPlural}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {fmtMoney(paidTotal, defaultCurrency)} {t.paidLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {fmtMoney(monthlyTotal, defaultCurrency)} {t.monthTotalLabel}
              </span>
            </p>
          </div>

          {/* Right workspace controls: desktop only (mobile accesses these via compact SettingsSheet) */}
          <div className="hidden md:flex flex-wrap items-center gap-2 shrink-0">
            {/* Private Wallet / payment methods manager (desktop) */}
            <button
              type="button"
              onClick={() => setWalletOpen(true)}
              className="h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{t.wallet}</span>
            </button>

            {/* Own Ecosystem & Useful Affiliates Hub (desktop) */}
            <button
              type="button"
              onClick={() => setBenefitsOpen(true)}
              className="relative h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>{t.benefits}</span>
              {pendingUnknownCount > 0 && (
                <span
                  aria-label={`${pendingUnknownCount}`}
                  className="ms-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-amber-500 text-white leading-none"
                >
                  {pendingUnknownCount}
                </span>
              )}
            </button>

            {/* Shared Calendars manager (desktop) */}
            <button
              type="button"
              onClick={() => setSharedCalendarsOpen(true)}
              className="h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t.share}</span>
            </button>

            {/* Primary New Subscription action (swapped with Cloud/Profile in TopBar) */}
            <button
              type="button"
              onClick={() => openNewModal()}
              className="h-[38px] inline-flex items-center gap-1.5 px-4 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0264FE] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0A0C10]"
            >
              <Plus className="w-4 h-4 stroke-[2.4]" />
              <span>{t.navNew}</span>
            </button>
          </div>
        </div>

        {/* Loading skeleton when fetching signed-in user's Firestore docs */}
        {dataLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
            <div className="lg:col-span-7 xl:col-span-8 h-[460px] rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
            <div className="lg:col-span-5 xl:col-span-4 h-[460px] rounded-3xl bg-slate-200/70 dark:bg-slate-800/50" />
          </div>
        ) : uid && subscriptions.length === 0 && activeView === 'calendar' ? (
          /* Signed-in empty state with explicit one-click starter loader */
          <div className="py-16 px-6 rounded-3xl bg-white dark:bg-[#13161E] border border-slate-200/90 dark:border-slate-800/90 text-center max-w-xl mx-auto my-4">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {t.calendarReadyTitle}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-7 leading-relaxed">
              {t.calendarReadyDesc}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openNewModal()}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {t.addFirstSub}
              </button>
              <button
                type="button"
                onClick={handleLoadSampleData}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {t.loadExamples}
              </button>
            </div>
          </div>
        ) : (
          <>
            {activeView === 'calendar' && (
              <div className="space-y-4">
                {hasSharedContent && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {[
                      { id: 'all', label: t.scopeAll },
                      { id: 'personal', label: t.scopePersonal },
                      { id: 'shared', label: t.scopeShared },
                      ...sharedCalendars.map((c) => ({ id: `cal:${c.id}`, label: c.name })),
                    ].map((opt) => {
                      const active = calendarScope === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedDay(null);
                            setCalendarScope(opt.id);
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                              : 'bg-white/80 text-slate-600 hover:bg-white dark:bg-[#13161E] dark:text-slate-300 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
                <div className="lg:col-span-7 xl:col-span-8">
                  <SubscriptionCalendar
                    year={year}
                    monthIndex0={monthIndex0}
                    subscriptions={subscriptions}
                    selectedDay={selectedDay}
                    onSelectDay={setSelectedDay}
                    onPrevMonth={handlePrevMonth}
                    onNextMonth={handleNextMonth}
                    onJumpToday={handleJumpToday}
                    onQuickAddDay={(d) => openNewModal(d)}
                  />
                </div>
                <div className="lg:col-span-5 xl:col-span-4">
                  <UpcomingPanel
                    year={year}
                    monthIndex0={monthIndex0}
                    subscriptions={subscriptions}
                    selectedDay={selectedDay}
                    sortMode={sortMode}
                    defaultCurrency={defaultCurrency}
                    monthlyBudget={monthlyBudget}
                    monthlyTotal={monthlyTotal}
                    onChangeSort={setSortMode}
                    onClearSelectedDay={() => setSelectedDay(null)}
                    onSelectSubscription={(sub) => setDetailSubId(sub.id)}
                    onTogglePaid={handleTogglePaid}
                    onNewSubscription={(d) => openNewModal(d)}
                  />
                </div>
              </div>
              </div>
            )}

            {activeView === 'list' && (
              <SubscriptionsListView
                subscriptions={subscriptions}
                partnerOffers={partnerOffers}
                defaultCurrency={defaultCurrency}
                onSelectSubscription={(sub) => setDetailSubId(sub.id)}
                onToggleStatus={handleToggleStatus}
                onDeleteSubscription={handleDeleteSubscription}
                onNewSubscription={(brand) => openNewModal(undefined, brand)}
                onOpenBenefits={() => setBenefitsOpen(true)}
                onTrackPartnerClick={handleTrackPartnerClick}
              />
            )}

            {activeView === 'insights' && (
              <InsightsView
                year={year}
                subscriptions={subscriptions}
                paymentMethods={paymentMethods}
                partnerOffers={partnerOffers}
                defaultCurrency={defaultCurrency}
                monthlyBudget={monthlyBudget}
                onUpdateBudget={handleUpdateBudget}
                onOpenWallet={() => setWalletOpen(true)}
                onOpenBenefits={() => setBenefitsOpen(true)}
                onTrackPartnerClick={handleTrackPartnerClick}
                onOpenLegal={(tab) => setLegalTab(tab)}
                onSelectSubscription={(sub) => setDetailSubId(sub.id)}
              />
            )}
          </>
        )}
      </main>

      {/* Subtle footer with Language, Currency & Install utilities on tablet/desktop */}
      <footer className="hidden md:flex max-w-6xl mx-auto w-full px-6 lg:px-8 pt-10 text-xs text-slate-400 dark:text-slate-500 flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span>{t.footerFree}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setLegalTab('disclosure')}
            className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
          >
            {t.footerAffiliateDisclosure}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setLegalTab('privacy')}
            className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
          >
            {t.privacy}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setLegalTab('terms')}
            className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
          >
            {t.terms}
          </button>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">v{__APP_VERSION__}</span>
          <span aria-hidden="true">·</span>
          <span>{uid ? t.footerSynced : t.footerLocal}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Language selector with globe icon */}
          <CustomSelect<LanguagePreference>
            ariaLabel={t.language}
            variant="footer"
            align="right"
            value={langPreference}
            onChange={(val) => setLangPreference(val)}
            leadingIcon={<Globe className="w-3.5 h-3.5" />}
            options={[
              {
                value: 'auto',
                label: 'AUTO',
                hint: `${t.autoLanguage} (${lang.toUpperCase()})`,
              },
              ...LANGUAGE_OPTIONS.map((opt) => ({
                value: opt.code as LanguagePreference,
                label: opt.short,
                hint: opt.label,
              })),
            ]}
            className="w-[96px]"
            menuMinWidth={188}
          />

          {/* Currency selector with coins icon */}
          <CustomSelect<CurrencyCode>
            ariaLabel={t.mainCurrency}
            variant="footer"
            align="right"
            value={defaultCurrency}
            onChange={(val) => handleChangeCurrency(val)}
            leadingIcon={<Coins className="w-3.5 h-3.5" />}
            options={CURRENCY_OPTIONS.map((opt) => ({
              value: opt.code,
              label: opt.code,
              badge: opt.symbol,
            }))}
            className="w-[96px]"
            menuMinWidth={160}
          />

          {/* PWA Install Button */}
          <PWAInstallButton variant="footer" />
        </div>
      </footer>

      {/* Mobile bottom tab navigation (<= 10% viewport height) */}
      <nav
        aria-label={t.mobileNavAria}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-[#13161E]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-4"
      >
        {(
          [
            { id: 'calendar', label: t.navCalendar, Icon: CalendarDays },
            { id: 'list', label: t.navList, Icon: List },
            { id: 'insights', label: t.navInsights, Icon: BarChart3 },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => openNewModal()}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-slate-900 dark:text-white transition-colors cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 inline-flex items-center justify-center">
            <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
          </span>
          <span className="truncate max-w-full px-1">{t.navNew}</span>
        </button>
      </nav>

      {/* Modals & Drawers */}
      <SettingsSheet
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        defaultCurrency={defaultCurrency}
        onChangeCurrency={handleChangeCurrency}
        monthlyBudget={monthlyBudget}
        onUpdateBudget={handleUpdateBudget}
        onOpenWallet={() => setWalletOpen(true)}
        onOpenSharedCalendars={() => setSharedCalendarsOpen(true)}
        onOpenBenefits={() => setBenefitsOpen(true)}
        onOpenLegal={(tab) => setLegalTab(tab)}
        user={user}
        authReady={authReady}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <NotificationsPanel
        isOpen={notificationsOpen}
        user={user}
        notifications={notifications}
        sharedSubscriptions={sharedSubscriptionsAll}
        currentMonthKey={currentMonthKey}
        monthIndex0={monthIndex0}
        year={year}
        onClose={() => setNotificationsOpen(false)}
        onSignIn={handleSignIn}
        onRespondInvite={handleRespondInvite}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onToggleMemberPaid={handleToggleMemberPaid}
        onOpenSubscription={(sub) => setDetailSubId(sub.id)}
      />

      <ShareSubscriptionModal
        subscription={shareSub}
        sharedCalendars={sharedCalendars}
        user={user}
        year={year}
        monthIndex0={monthIndex0}
        onClose={() => setShareSubId(null)}
        onSignIn={handleSignIn}
        onSaveSharing={handleSaveSharing}
        onSendInAppReminder={handleSendInAppReminder}
      />

      <SharedCalendarsModal
        isOpen={sharedCalendarsOpen}
        user={user}
        sharedCalendars={sharedCalendars}
        onClose={() => setSharedCalendarsOpen(false)}
        onSignIn={handleSignIn}
        onSaveCalendar={handleSaveCalendar}
        onDeleteCalendar={handleDeleteCalendar}
      />

      <SubscriptionModal
        isOpen={modalOpen}
        editing={editingSub}
        presetDay={presetDay}
        presetBrand={presetBrand}
        paymentMethods={paymentMethods}
        defaultCurrency={defaultCurrency}
        currentMonthIndex0={monthIndex0}
        onOpenWallet={() => setWalletOpen(true)}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveSubscription}
      />

      {/* Mounted after SubscriptionModal so it stacks cleanly when opened from the form */}
      <PaymentMethodsModal
        isOpen={walletOpen}
        paymentMethods={paymentMethods}
        totalsByLabel={walletTotalsByLabel}
        defaultCurrency={defaultCurrency}
        fintechOffer={fintechWalletOffer}
        onClose={() => setWalletOpen(false)}
        onSaveMethod={handleSavePaymentMethod}
        onDeleteMethod={handleDeletePaymentMethod}
        onTrackPartnerClick={handleTrackPartnerClick}
      />

      <SubscriptionDetailDrawer
        subscription={detailSub}
        partnerOffers={partnerOffers}
        year={year}
        monthIndex0={monthIndex0}
        currentUserEmail={user?.email}
        currentUserUid={uid}
        onClose={() => setDetailSubId(null)}
        onEdit={openEditModal}
        onShare={(sub) => setShareSubId(sub.id)}
        onTogglePaid={handleTogglePaid}
        onToggleMemberPaid={handleToggleMemberPaid}
        onToggleStatus={handleToggleStatus}
        onDelete={handleDeleteSubscription}
        onTrackPartnerClick={handleTrackPartnerClick}
      />

      <PartnerBenefitsModal
        isOpen={benefitsOpen}
        offers={partnerOffers}
        subscriptions={allSubscriptions}
        isAdmin={isAppAdmin}
        clickEvents={partnerClicks}
        customBrands={customBrands}
        subscriptionEvents={subscriptionEvents}
        pendingUnknownCount={pendingUnknownCount}
        onClose={() => setBenefitsOpen(false)}
        onTrackClick={handleTrackPartnerClick}
        onAddBrandToCalendar={(brand) => openNewModal(undefined, brand)}
        onSaveOffer={handleSavePartnerOffer}
        onDeleteOffer={handleDeletePartnerOffer}
        onSaveCustomBrand={handleSaveCustomBrand}
        onDeleteCustomBrand={handleDeleteCustomBrand}
        onOpenLegal={(tab) => setLegalTab(tab)}
      />

      {/* Mounted last so legal disclosure always stacks above Benefits or Settings */}
      <LegalDisclosureModal
        activeTab={legalTab}
        onChangeTab={(tab) => setLegalTab(tab)}
        onClose={() => setLegalTab(null)}
      />

      <OfflineIndicator />

      {/* Quiet toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold shadow-xl pointer-events-none whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
    </BrandRegistryProvider>
  );
}

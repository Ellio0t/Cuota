import { ALLOWED_CATEGORIES } from './validation';
import type {
  PartnerArea,
  PartnerKind,
  PartnerOffer,
  PartnerOfferInput,
  PartnerPlacement,
  Subscription,
  SubscriptionCategory,
} from '../types';

export const ALLOWED_PARTNER_KINDS: PartnerKind[] = ['ecosystem', 'affiliate'];

export const ALLOWED_PARTNER_AREAS: PartnerArea[] = [
  'ecosystem',
  'automation',
  'ai_productivity',
  'fintech',
  'crm_design',
];

export const ALLOWED_PARTNER_PLACEMENTS: PartnerPlacement[] = [
  'insights',
  'benefits_hub',
  'drawer',
  'wallet',
  'list',
];

export const PLACEMENT_LABELS: Record<PartnerPlacement, string> = {
  insights: 'Resumen',
  benefits_hub: 'Hub de beneficios',
  drawer: 'Detalle de app',
  wallet: 'Billetera',
  list: 'Lista',
};

/**
 * Strictly validates that a destination URL uses HTTPS to prevent open-redirect
 * or javascript:/data: injection.
 */
export function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && raw.trim().length <= 300;
  } catch {
    return false;
  }
}

/**
 * Builds a clean, UTM-attributed outbound URL without overwriting existing affiliate
 * referral parameters (e.g., ?ref=..., ?via=..., ?fpr=...).
 */
export function buildPartnerOutboundUrl(
  offer: PartnerOffer,
  placement: PartnerPlacement
): string {
  const base = offer.destinationUrl.trim();
  if (!isSafeHttpsUrl(base)) return 'https://example.com';

  try {
    const url = new URL(base);
    if (!url.searchParams.has('utm_source')) {
      url.searchParams.set('utm_source', 'cuota');
    }
    if (!url.searchParams.has('utm_medium')) {
      url.searchParams.set('utm_medium', offer.kind === 'ecosystem' ? 'ecosystem' : 'affiliate');
    }
    if (!url.searchParams.has('utm_campaign')) {
      url.searchParams.set('utm_campaign', offer.slug || offer.id);
    }
    url.searchParams.set('utm_content', placement);
    return url.toString();
  } catch {
    return base;
  }
}

/**
 * Merges static default partner offers with live Firestore overrides managed by the app owner.
 */
export function mergePartnerCatalog(
  defaults: PartnerOffer[],
  overrides: PartnerOffer[]
): PartnerOffer[] {
  const map = new Map<string, PartnerOffer>();
  for (const item of defaults) {
    map.set(item.id, item);
  }
  for (const ov of overrides) {
    map.set(ov.id, ov);
  }
  return Array.from(map.values()).sort((a, b) => b.priority - a.priority);
}

/**
 * Selects up to `maxCount` genuinely relevant offers based on the user's active subscriptions:
 * always surfaces at least 1 own-ecosystem benefit + contextual savings/fintech affiliates.
 */
export function getContextualPartnerOffers(
  subscriptions: Subscription[],
  allOffers: PartnerOffer[],
  maxCount = 3
): { offer: PartnerOffer; reason: string }[] {
  const activeOffers = allOffers.filter((o) => o.active && isSafeHttpsUrl(o.destinationUrl));
  if (activeOffers.length === 0) return [];

  const activeSubs = subscriptions.filter((s) => s.status === 'active');
  const userServiceKeys = new Set(activeSubs.map((s) => s.serviceKey.toLowerCase()).filter(Boolean));
  const userCategories = new Set<SubscriptionCategory>(activeSubs.map((s) => s.category));
  const hasMultipleSubs = activeSubs.length >= 3;
  const hasUnassignedPayment = activeSubs.some((s) => !s.isIncomingShared && !s.paymentMethod);

  const scored = activeOffers.map((offer) => {
    let score = offer.priority * 0.25;
    let reason =
      offer.kind === 'ecosystem'
        ? 'Beneficio exclusivo por usar Cuota'
        : 'Recomendación útil para ahorrar';

    const matchedKey = offer.matchServiceKeys.find((k) => userServiceKeys.has(k.toLowerCase()));
    if (matchedKey) {
      const subName =
        activeSubs.find((s) => s.serviceKey.toLowerCase() === matchedKey.toLowerCase())?.name ||
        matchedKey;
      score += 45;
      if (offer.kind === 'ecosystem') {
        reason = `Complementa tu flujo con ${subName}`;
      } else if (offer.serviceKey && offer.serviceKey.toLowerCase() === matchedKey.toLowerCase()) {
        reason = `Ahorra en tu suscripción de ${subName}`;
      } else {
        reason = `Alternativa o complemento para ${subName}`;
      }
    } else if (offer.categories.some((c) => userCategories.has(c))) {
      score += 22;
      reason =
        offer.kind === 'ecosystem'
          ? 'Del ecosistema de Cuota para tus herramientas'
          : 'Alineado con tus categorías activas';
    }

    if (offer.area === 'fintech' && (hasMultipleSubs || hasUnassignedPayment)) {
      score += 28;
      reason = 'Controla tus cobros mensuales con tarjeta virtual';
    }

    // Slight boost for own ecosystem apps not yet tracked by the user
    if (offer.kind === 'ecosystem' && offer.serviceKey && !userServiceKeys.has(offer.serviceKey)) {
      score += 12;
    }

    return { offer, reason, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const picked: { offer: PartnerOffer; reason: string }[] = [];
  const usedIds = new Set<string>();

  // Guarantee at least one own-ecosystem offer and one affiliate offer when available
  const topEco = scored.find((item) => item.offer.kind === 'ecosystem');
  if (topEco && picked.length < maxCount) {
    picked.push({ offer: topEco.offer, reason: topEco.reason });
    usedIds.add(topEco.offer.id);
  }

  const topAff = scored.find((item) => item.offer.kind === 'affiliate' && !usedIds.has(item.offer.id));
  if (topAff && picked.length < maxCount) {
    picked.push({ offer: topAff.offer, reason: topAff.reason });
    usedIds.add(topAff.offer.id);
  }

  for (const item of scored) {
    if (picked.length >= maxCount) break;
    if (usedIds.has(item.offer.id)) continue;
    picked.push({ offer: item.offer, reason: item.reason });
    usedIds.add(item.offer.id);
  }

  return picked;
}

/**
 * Finds a single strong contextual offer for a specific subscription inside its detail drawer.
 * Returns null when there is no genuine match (keeps the drawer uncluttered).
 */
export function getOfferForSubscription(
  sub: Subscription,
  allOffers: PartnerOffer[]
): { offer: PartnerOffer; reason: string } | null {
  const key = (sub.serviceKey || '').toLowerCase();
  const activeOffers = allOffers.filter((o) => o.active && isSafeHttpsUrl(o.destinationUrl));

  // 1. Direct match by serviceKey (own ecosystem code or exact affiliate offer)
  if (key) {
    const exactOwn = activeOffers.find(
      (o) => o.kind === 'ecosystem' && o.serviceKey.toLowerCase() === key
    );
    if (exactOwn) {
      return { offer: exactOwn, reason: 'Beneficio exclusivo por ser parte del ecosistema' };
    }

    const exactAff = activeOffers.find(
      (o) => o.kind === 'affiliate' && o.serviceKey.toLowerCase() === key
    );
    if (exactAff) {
      return { offer: exactAff, reason: `Posible ahorro en ${sub.name}` };
    }

    // 2. Complement / alternative match
    const related = activeOffers.find((o) =>
      o.matchServiceKeys.some((mk) => mk.toLowerCase() === key)
    );
    if (related) {
      return {
        offer: related,
        reason:
          related.kind === 'ecosystem'
            ? `Complemento recomendado para ${sub.name}`
            : `Alternativa para optimizar tu gasto en ${sub.name}`,
      };
    }
  }

  return null;
}

export function sanitizePartnerOfferInput(raw: PartnerOfferInput): PartnerOfferInput {
  const name = raw.name.trim().slice(0, 50) || 'Partner';
  const slug = (raw.slug || name)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'partner';

  const serviceKey = raw.serviceKey
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 40);

  const domain = raw.domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .slice(0, 120);

  const color = /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#2563EB';
  const kind: PartnerKind = ALLOWED_PARTNER_KINDS.includes(raw.kind) ? raw.kind : 'affiliate';
  const area: PartnerArea = ALLOWED_PARTNER_AREAS.includes(raw.area)
    ? raw.area
    : kind === 'ecosystem'
      ? 'ecosystem'
      : 'ai_productivity';

  const destinationUrl = raw.destinationUrl.trim().slice(0, 300);
  if (!isSafeHttpsUrl(destinationUrl)) {
    throw new Error('La URL de destino debe comenzar con https:// y ser válida.');
  }

  const categories = Array.from(
    new Set((raw.categories || []).filter((c) => ALLOWED_CATEGORIES.includes(c)))
  ).slice(0, 6);

  const matchServiceKeys = Array.from(
    new Set(
      (raw.matchServiceKeys || [])
        .map((k) => k.trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32))
        .filter(Boolean)
    )
  ).slice(0, 12);

  const priority = Math.max(0, Math.min(100, Math.round(Number(raw.priority) || 50)));

  return {
    slug,
    kind,
    area,
    name,
    serviceKey,
    domain,
    color,
    tagline: raw.tagline.trim().slice(0, 140) || name,
    benefit: raw.benefit.trim().slice(0, 70) || 'Beneficio disponible',
    promoCode: raw.promoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32),
    ctaLabel: raw.ctaLabel.trim().slice(0, 36) || 'Ver oferta',
    destinationUrl,
    categories: categories.length > 0 ? categories : ['other'],
    matchServiceKeys,
    priority,
    active: Boolean(raw.active),
  };
}

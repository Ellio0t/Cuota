import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { BRAND_CATALOG } from '../data/brandCatalog';
import { normalizeDomain } from './billing';
import { ALLOWED_CATEGORIES } from './validation';
import type { BrandCatalogItem, CustomBrand, CustomBrandInput, SubscriptionCategory } from '../types';

export function normalizeBrandSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned || 'app';
}

export function isSafeLogoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && !/[\s<>"]/.test(trimmed);
  } catch {
    return false;
  }
}

export function sanitizeCustomBrandInput(raw: CustomBrandInput): CustomBrandInput {
  const name = raw.name.trim().slice(0, 50) || 'App';
  const key = normalizeBrandSlug(raw.key || name);
  const domain = normalizeDomain(raw.domain).slice(0, 120);
  const logoUrl = raw.logoUrl.trim().slice(0, 300);

  if (logoUrl && !isSafeLogoUrl(logoUrl)) {
    throw new Error('La URL del logo debe comenzar con https:// y ser válida.');
  }

  const category: SubscriptionCategory = ALLOWED_CATEGORIES.includes(raw.category)
    ? raw.category
    : 'other';
  const color = /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#2563EB';
  const defaultPrice = Math.max(0, Math.min(100000, Math.round((Number(raw.defaultPrice) || 0) * 100) / 100));

  return {
    key,
    name,
    domain,
    logoUrl,
    category,
    color,
    defaultPrice,
    active: Boolean(raw.active),
  };
}

interface BrandRegistryValue {
  customBrands: CustomBrand[];
  byKey: Map<string, CustomBrand>;
  byDomain: Map<string, CustomBrand>;
  mergedCatalog: BrandCatalogItem[];
}

const DEFAULT_VALUE: BrandRegistryValue = {
  customBrands: [],
  byKey: new Map(),
  byDomain: new Map(),
  mergedCatalog: BRAND_CATALOG,
};

const BrandRegistryContext = createContext<BrandRegistryValue>(DEFAULT_VALUE);

export function BrandRegistryProvider({
  customBrands,
  children,
}: {
  customBrands: CustomBrand[];
  children: ReactNode;
}) {
  const value = useMemo<BrandRegistryValue>(() => {
    const byKey = new Map<string, CustomBrand>();
    const byDomain = new Map<string, CustomBrand>();
    const catalogMap = new Map<string, BrandCatalogItem>();

    for (const item of BRAND_CATALOG) {
      catalogMap.set(item.key, item);
    }

    for (const cb of customBrands) {
      if (!cb.active) continue;
      byKey.set(cb.key.toLowerCase(), cb);
      const cleanDomain = normalizeDomain(cb.domain);
      if (cleanDomain) byDomain.set(cleanDomain, cb);

      const existing = catalogMap.get(cb.key);
      catalogMap.set(cb.key, {
        key: cb.key,
        name: cb.name,
        domain: cb.domain || existing?.domain || '',
        category: cb.category || existing?.category || 'other',
        defaultPrice: cb.defaultPrice > 0 ? cb.defaultPrice : existing?.defaultPrice ?? 9.99,
        color: cb.color || existing?.color || '#2563EB',
        aliases: existing?.aliases,
        featured: existing?.featured,
        tagline: existing?.tagline,
      });
    }

    return {
      customBrands,
      byKey,
      byDomain,
      mergedCatalog: Array.from(catalogMap.values()),
    };
  }, [customBrands]);

  return (
    <BrandRegistryContext.Provider value={value}>
      {children}
    </BrandRegistryContext.Provider>
  );
}

export function useBrandRegistry(): BrandRegistryValue {
  return useContext(BrandRegistryContext);
}

export function lookupCustomBrand(
  registry: BrandRegistryValue,
  serviceKey: string,
  name: string,
  domain: string
): CustomBrand | undefined {
  const k = serviceKey.trim().toLowerCase();
  if (k && registry.byKey.has(k)) return registry.byKey.get(k);

  const nameSlug = normalizeBrandSlug(name);
  if (nameSlug && registry.byKey.has(nameSlug)) return registry.byKey.get(nameSlug);

  const d = normalizeDomain(domain);
  if (d && registry.byDomain.has(d)) return registry.byDomain.get(d);

  return undefined;
}

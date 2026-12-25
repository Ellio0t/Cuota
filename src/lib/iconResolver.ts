import { normalizeDomain } from './billing';

export type IconSource =
  | 'google_play'
  | 'app_store'
  | 'pwa_manifest'
  | 'apple_touch'
  | 'html_icon'
  | 'og_image'
  | 'google_s2';

export type IconFit = 'cover' | 'contain';

export interface IconCandidate {
  url: string;
  source: IconSource;
  label: string;
  size: number;
  fit: IconFit;
}

export interface ResolveIconResponse {
  ok: boolean;
  sourceKind: 'google_play' | 'app_store' | 'website';
  title: string;
  domain: string;
  themeColor: string;
  iconUrl: string;
  iconFit: IconFit;
  candidates: IconCandidate[];
  error?: string;
}

export interface CachedResolvedIcon {
  url: string;
  fit: IconFit;
  updatedAt: number;
}

const STORAGE_KEY = 'cuota_resolved_icons_v1';
const MAX_ENTRIES = 120;
const listeners = new Set<() => void>();

function readCache(): Record<string, CachedResolvedIcon> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, CachedResolvedIcon>;
  } catch {
    return {};
  }
}

function writeCache(map: Record<string, CachedResolvedIcon>): void {
  try {
    const entries = Object.entries(map)
      .sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0))
      .slice(0, MAX_ENTRIES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota errors
  }
  for (const fn of listeners) fn();
}

export function subscribeResolvedIcons(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function saveResolvedIconCache(
  keys: { serviceKey?: string; domain?: string },
  url: string,
  fit: IconFit
): void {
  const trimmed = url.trim();
  if (!trimmed || !trimmed.startsWith('https://') || trimmed.length > 300) return;
  const map = readCache();
  const entry: CachedResolvedIcon = { url: trimmed, fit, updatedAt: Date.now() };
  const sKey = (keys.serviceKey || '').trim().toLowerCase();
  const dom = normalizeDomain(keys.domain || '');
  if (sKey) map[`k:${sKey}`] = entry;
  if (dom) map[`d:${dom}`] = entry;
  if (sKey || dom) writeCache(map);
}

export function getResolvedIconFromCache(
  serviceKey?: string,
  domain?: string
): CachedResolvedIcon | null {
  const map = readCache();
  const sKey = (serviceKey || '').trim().toLowerCase();
  if (sKey && map[`k:${sKey}`]) return map[`k:${sKey}`];
  const dom = normalizeDomain(domain || '');
  if (dom && map[`d:${dom}`]) return map[`d:${dom}`];
  return null;
}

export function inferIconFit(url: string, explicitFit?: IconFit): IconFit {
  if (explicitFit === 'cover' || explicitFit === 'contain') return explicitFit;
  const lower = url.toLowerCase();
  if (
    lower.includes('play-lh.googleusercontent.com') ||
    lower.includes('mzstatic.com') ||
    lower.includes('apple-touch-icon')
  ) {
    return 'cover';
  }
  if (
    lower.includes('google.com/s2/favicons') ||
    lower.includes('icon.horse') ||
    /\.svg(\?|$)/i.test(lower)
  ) {
    return 'contain';
  }
  // High-res PNG/WebP app icons generally fill square tiles nicely when cropped as cover
  if (/icon[-_]?(180|192|256|512)/i.test(lower)) return 'cover';
  return 'contain';
}

export function detectLinkKind(raw: string): 'google_play' | 'app_store' | 'website' | null {
  const t = raw.trim();
  if (!t) return null;
  if (/play\.google\.com\/store\/apps\/details/i.test(t)) return 'google_play';
  if (/(apps|itunes)\.apple\.com\/.*\/id\d{6,}/i.test(t)) return 'app_store';
  if (/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(t)) return 'website';
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(t)) return 'website';
  return null;
}

export async function resolveIconFromUrl(rawUrl: string): Promise<ResolveIconResponse> {
  const trimmed = rawUrl.trim();
  const res = await fetch('/api/resolve-icon', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: trimmed }),
  });

  let data: ResolveIconResponse | null = null;
  try {
    data = (await res.json()) as ResolveIconResponse;
  } catch {
    data = null;
  }

  if (!res.ok || !data || !data.ok) {
    return {
      ok: false,
      sourceKind: data?.sourceKind || detectLinkKind(trimmed) || 'website',
      title: data?.title || '',
      domain: data?.domain || '',
      themeColor: data?.themeColor || '',
      iconUrl: '',
      iconFit: 'contain',
      candidates: [],
      error: data?.error || 'No se pudo obtener el icono de ese enlace.',
    };
  }

  return data;
}

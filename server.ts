import express, { type Request, type Response } from 'express';
import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type IconSource = 'google_play' | 'app_store' | 'pwa_manifest' | 'apple_touch' | 'html_icon' | 'og_image' | 'google_s2';
type IconFit = 'cover' | 'contain';

interface IconCandidate {
  url: string;
  source: IconSource;
  label: string;
  size: number;
  fit: IconFit;
}

interface ResolveIconResponse {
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

// ---------------------------------------------------------------------------
// Security: SSRF protection (strict public-IP DNS + redirect hop validation)
// ---------------------------------------------------------------------------
function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 127) return true; // Loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local / Cloud metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918 172.16.0.0/12
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET-1
  if (a === 192 && b === 168) return true; // RFC1918 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isBlockedIP(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  const ver = net.isIP(ip);
  if (ver === 4) return isBlockedIPv4(ip);
  if (ver === 6) {
    if (ip === '::' || ip === '::1') return true;
    // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
    if (ip.startsWith('::ffff:')) {
      const rest = ip.slice(7);
      if (net.isIP(rest) === 4) return isBlockedIPv4(rest);
      const hexParts = rest.split(':');
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16);
        const lo = parseInt(hexParts[1], 16);
        if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
          const mapped = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
          return isBlockedIPv4(mapped);
        }
      }
      return true;
    }
    // Unique local fc00::/7, link-local fe80::/10, multicast ff00::/8
    if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb') || ip.startsWith('ff')) {
      return true;
    }
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) {
    return true;
  }
  if (net.isIP(h) !== 0 && isBlockedIP(h)) return true;
  return false;
}

function parseSafeHttpUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    // Allow bare domains like "linear.app" or "play.google.com/store/..."
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$|\?)/i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return null;
    }
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') return null;
    if (isBlockedHostname(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isSafeHttpsIconUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return false;
  if (/[\s<>"]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (!parsed.hostname || isBlockedHostname(parsed.hostname)) return false;
    if (parsed.username || parsed.password) return false;
    return true;
  } catch {
    return false;
  }
}

const safeLookup: typeof dns.lookup = ((
  hostname: string,
  options: unknown,
  callback: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void
) => {
  const opts = typeof options === 'object' && options !== null ? (options as dns.LookupOptions) : {};
  dns.lookup(hostname, { ...opts, all: true, verbatim: true }, (err, addresses) => {
    if (err) {
      callback(err, '');
      return;
    }
    const list = Array.isArray(addresses) ? addresses : [];
    if (list.length === 0) {
      callback(new Error('No DNS records found'), '');
      return;
    }
    for (const addr of list) {
      if (isBlockedIP(addr.address)) {
        callback(new Error('Blocked private or reserved IP address'), '');
        return;
      }
    }
    if (opts.all) {
      callback(null, list);
    } else {
      callback(null, list[0].address, list[0].family);
    }
  });
}) as typeof dns.lookup;

interface FetchTextResult {
  finalUrl: string;
  contentType: string;
  body: string;
}

function fetchSafeText(
  initialUrl: string,
  opts: { maxBytes: number; timeoutMs: number; accept: string; maxRedirects?: number }
): Promise<FetchTextResult> {
  const maxRedirects = opts.maxRedirects ?? 4;

  const attempt = (targetStr: string, redirectsLeft: number): Promise<FetchTextResult> => {
    return new Promise((resolve, reject) => {
      const parsed = parseSafeHttpUrl(targetStr);
      if (!parsed) {
        reject(new Error('URL no válida o no permitida.'));
        return;
      }
      const client = parsed.protocol === 'https:' ? https : http;
      const req = client.request(
        parsed,
        {
          method: 'GET',
          lookup: safeLookup,
          timeout: opts.timeoutMs,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
            Accept: opts.accept,
            'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
          },
        },
        (res) => {
          const status = res.statusCode ?? 0;
          const location = res.headers.location;
          if (status >= 300 && status < 400 && location && redirectsLeft > 0) {
            res.resume();
            try {
              const nextUrl = new URL(location, parsed).toString();
              resolve(attempt(nextUrl, redirectsLeft - 1));
            } catch {
              reject(new Error('Redirección inválida.'));
            }
            return;
          }
          if (status < 200 || status >= 300) {
            res.resume();
            reject(new Error(`Respuesta HTTP ${status}`));
            return;
          }

          const contentType = String(res.headers['content-type'] || '').toLowerCase();
          const allowedTypes = [
            'text/html',
            'application/xhtml+xml',
            'application/json',
            'application/manifest+json',
            'text/javascript',
            'text/plain',
          ];
          if (contentType && !allowedTypes.some((t) => contentType.includes(t))) {
            res.resume();
            reject(new Error('Tipo de contenido no soportado.'));
            return;
          }

          const chunks: Buffer[] = [];
          let total = 0;
          res.on('data', (chunk: Buffer) => {
            total += chunk.length;
            if (total > opts.maxBytes) {
              req.destroy(new Error('Respuesta demasiado grande.'));
              return;
            }
            chunks.push(chunk);
          });
          res.on('end', () => {
            resolve({
              finalUrl: parsed.toString(),
              contentType,
              body: Buffer.concat(chunks).toString('utf-8'),
            });
          });
          res.on('error', reject);
        }
      );

      req.on('timeout', () => {
        req.destroy(new Error('Tiempo de espera agotado.'));
      });
      req.on('error', reject);
      req.end();
    });
  };

  return attempt(initialUrl, maxRedirects);
}

// ---------------------------------------------------------------------------
// Simple in-memory rate limiter (25 req / minute per IP)
// ---------------------------------------------------------------------------
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxReqs = 25;
  const prev = rateBuckets.get(ip) || [];
  const recent = prev.filter((t) => now - t < windowMs);
  if (recent.length >= maxReqs) {
    rateBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.every((t) => now - t >= windowMs)) rateBuckets.delete(k);
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// HTML / Manifest attribute helpers (bounded & safe, no ReDoS)
// ---------------------------------------------------------------------------
function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);/g, (_, num) => {
      const code = parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function parseTagAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag)) !== null) {
    const k = m[1].toLowerCase();
    const v = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[k] = decodeHtmlEntities(v.trim());
  }
  return attrs;
}

function parseIconSize(sizesAttr: string): number {
  if (!sizesAttr) return 0;
  const lower = sizesAttr.toLowerCase();
  if (lower.includes('any')) return 512;
  let best = 0;
  const matches = lower.match(/\d{2,4}x\d{2,4}/g);
  if (matches) {
    for (const pair of matches) {
      const [wStr, hStr] = pair.split('x');
      const w = Number(wStr);
      const h = Number(hStr);
      if (Number.isFinite(w) && Number.isFinite(h)) {
        const minSide = Math.min(w, h);
        if (minSide > best) best = minSide;
      }
    }
  }
  return best;
}

function normalizeDomainHost(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '').slice(0, 120);
}

function upgradeGooglePlayIconUrl(rawUrl: string): string {
  const clean = decodeHtmlEntities(rawUrl.trim());
  if (!clean.startsWith('https://')) return clean;
  if (clean.includes('play-lh.googleusercontent.com') || clean.includes('lh3.googleusercontent.com')) {
    const firstEq = clean.indexOf('=', 28);
    const base = firstEq > 28 ? clean.slice(0, firstEq) : clean;
    const upgraded = `${base}=s512`;
    if (upgraded.length <= 300) return upgraded;
  }
  return clean;
}

function sanitizeHexColor(raw: string): string {
  const t = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(t)) return t.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(t)) {
    const [, r, g, b] = t;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return '';
}

function cleanAppTitle(raw: string): string {
  return raw
    .replace(/\s*[-–|·]\s*(Apps on Google Play|Aplicaciones en Google Play|App\s*Store|on the App Store).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
}

function dedupeCandidates(candidates: IconCandidate[]): IconCandidate[] {
  const seen = new Set<string>();
  const out: IconCandidate[] = [];
  for (const c of candidates) {
    if (!isSafeHttpsIconUrl(c.url)) continue;
    if (seen.has(c.url)) continue;
    seen.add(c.url);
    out.push(c);
  }
  return out;
}

function resolveHttpsAsset(baseUrl: string, assetHref: string): string {
  const t = assetHref.trim();
  if (!t || t.startsWith('data:') || t.startsWith('javascript:')) return '';
  try {
    const resolved = new URL(t, baseUrl);
    if (resolved.protocol === 'http:') resolved.protocol = 'https:';
    const str = resolved.toString();
    return isSafeHttpsIconUrl(str) ? str : '';
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// Store / SaaS Resolvers
// ---------------------------------------------------------------------------
function extractGooglePlayPackage(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase();
  if (host !== 'play.google.com') return null;
  if (!parsed.pathname.includes('/store/apps/details')) return null;
  const id = parsed.searchParams.get('id')?.trim() || '';
  if (/^[a-zA-Z0-9._-]{3,150}$/.test(id)) return id;
  return null;
}

function extractAppStoreId(parsed: URL): { id: string; country: string } | null {
  const host = parsed.hostname.toLowerCase();
  if (host !== 'apps.apple.com' && host !== 'itunes.apple.com') return null;
  const idMatch = parsed.pathname.match(/\/id(\d{6,14})/);
  if (!idMatch) return null;
  const countryMatch = parsed.pathname.match(/^\/([a-z]{2})\//i);
  return {
    id: idMatch[1],
    country: countryMatch ? countryMatch[1].toLowerCase() : 'us',
  };
}

async function resolveGooglePlay(pkg: string): Promise<ResolveIconResponse> {
  const playUrl = `https://play.google.com/store/apps/details?id=${encodeURIComponent(pkg)}&hl=es&gl=US`;
  const result = await fetchSafeText(playUrl, {
    maxBytes: 1_500_000,
    timeoutMs: 7000,
    accept: 'text/html,application/xhtml+xml',
  });

  const html = result.body;
  let title = '';
  const candidates: IconCandidate[] = [];

  const metaTags = html.match(/<meta\b[^>]{1,600}>/gi) || [];
  for (const tag of metaTags) {
    const attrs = parseTagAttrs(tag);
    const prop = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase();
    const content = attrs.content || '';
    if (!content) continue;
    if (prop === 'og:title' && !title) {
      title = cleanAppTitle(content);
    }
    if ((prop === 'og:image' || prop === 'twitter:image' || prop === 'image') && content.includes('googleusercontent.com')) {
      const hd = upgradeGooglePlayIconUrl(content);
      if (isSafeHttpsIconUrl(hd)) {
        candidates.push({
          url: hd,
          source: 'google_play',
          label: 'Google Play HD (512px)',
          size: 512,
          fit: 'cover',
        });
      }
    }
  }

  // Fallback scan for itemprop="image" img tags if og:image wasn't matched
  if (candidates.length === 0) {
    const imgTags = html.match(/<img\b[^>]{1,800}>/gi) || [];
    for (const tag of imgTags) {
      const attrs = parseTagAttrs(tag);
      const src = attrs.src || '';
      if (attrs.itemprop === 'image' && src.includes('googleusercontent.com')) {
        const hd = upgradeGooglePlayIconUrl(src);
        if (isSafeHttpsIconUrl(hd)) {
          candidates.push({
            url: hd,
            source: 'google_play',
            label: 'Google Play HD (512px)',
            size: 512,
            fit: 'cover',
          });
        }
      }
    }
  }

  // Try to detect developer website domain from Play Store HTML if present
  let domain = '';
  const websiteMatch = html.match(/href="(https:\/\/[^"]{6,120})"[^>]*>[\s\S]{0,80}(?:Sitio web|Website)/i);
  if (websiteMatch) {
    const siteUrl = parseSafeHttpUrl(decodeHtmlEntities(websiteMatch[1]));
    if (siteUrl && !siteUrl.hostname.includes('google.com')) {
      domain = normalizeDomainHost(siteUrl.hostname);
    }
  }

  const unique = dedupeCandidates(candidates);
  if (unique.length === 0) {
    return {
      ok: false,
      sourceKind: 'google_play',
      title,
      domain,
      themeColor: '',
      iconUrl: '',
      iconFit: 'cover',
      candidates: [],
      error: 'No se pudo extraer el icono de esa ficha de Google Play.',
    };
  }

  return {
    ok: true,
    sourceKind: 'google_play',
    title: title || pkg.split('.').pop() || 'App',
    domain,
    themeColor: '',
    iconUrl: unique[0].url,
    iconFit: 'cover',
    candidates: unique,
  };
}

async function resolveAppStore(appId: string, country: string): Promise<ResolveIconResponse> {
  const lookupUrl = `https://itunes.apple.com/lookup?id=${encodeURIComponent(appId)}&country=${encodeURIComponent(country)}`;
  let data: {
    results?: {
      trackName?: string;
      sellerUrl?: string;
      artworkUrl512?: string;
      artworkUrl100?: string;
    }[];
  } = {};

  const primary = await fetchSafeText(lookupUrl, {
    maxBytes: 512_000,
    timeoutMs: 6500,
    accept: 'application/json',
  });
  data = JSON.parse(primary.body);

  // Fallback to US store if regional lookup returned empty
  if ((!data.results || data.results.length === 0) && country !== 'us') {
    const usRes = await fetchSafeText(
      `https://itunes.apple.com/lookup?id=${encodeURIComponent(appId)}&country=us`,
      {
        maxBytes: 512_000,
        timeoutMs: 6500,
        accept: 'application/json',
      }
    );
    data = JSON.parse(usRes.body);
  }

  const item = data.results?.[0];
  if (!item) {
    return {
      ok: false,
      sourceKind: 'app_store',
      title: '',
      domain: '',
      themeColor: '',
      iconUrl: '',
      iconFit: 'cover',
      candidates: [],
      error: 'No se encontró la app en el App Store.',
    };
  }

  let domain = '';
  if (item.sellerUrl) {
    const parsedSeller = parseSafeHttpUrl(item.sellerUrl);
    if (parsedSeller) domain = normalizeDomainHost(parsedSeller.hostname);
  }

  const raw512 = item.artworkUrl512 || (item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb', '512x512bb') : '');
  const candidates: IconCandidate[] = [];
  if (raw512 && isSafeHttpsIconUrl(raw512)) {
    candidates.push({
      url: raw512,
      source: 'app_store',
      label: 'App Store HD (512px)',
      size: 512,
      fit: 'cover',
    });
  }
  if (domain) {
    const s2 = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=256`;
    if (isSafeHttpsIconUrl(s2)) {
      candidates.push({
        url: s2,
        source: 'google_s2',
        label: 'Google HD (256px)',
        size: 256,
        fit: 'contain',
      });
    }
  }

  const unique = dedupeCandidates(candidates);
  return {
    ok: unique.length > 0,
    sourceKind: 'app_store',
    title: cleanAppTitle(item.trackName || ''),
    domain,
    themeColor: '',
    iconUrl: unique[0]?.url || '',
    iconFit: 'cover',
    candidates: unique,
    error: unique.length === 0 ? 'No se encontró una imagen válida en el App Store.' : undefined,
  };
}

async function resolveWebsite(targetUrl: string): Promise<ResolveIconResponse> {
  const initialParsed = parseSafeHttpUrl(targetUrl);
  if (!initialParsed) {
    return {
      ok: false,
      sourceKind: 'website',
      title: '',
      domain: '',
      themeColor: '',
      iconUrl: '',
      iconFit: 'contain',
      candidates: [],
      error: 'URL no válida.',
    };
  }

  const fallbackDomain = normalizeDomainHost(initialParsed.hostname);
  const googleS2Url = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(fallbackDomain)}&sz=256`;

  let title = '';
  let themeColor = '';
  let finalDomain = fallbackDomain;
  const candidates: IconCandidate[] = [];
  let manifestHref = '';

  try {
    const page = await fetchSafeText(initialParsed.toString(), {
      maxBytes: 1_200_000,
      timeoutMs: 6500,
      accept: 'text/html,application/xhtml+xml',
    });

    const finalParsed = parseSafeHttpUrl(page.finalUrl);
    if (finalParsed) finalDomain = normalizeDomainHost(finalParsed.hostname);

    const html = page.body;

    // Extract title
    const titleMatch = html.match(/<title\b[^>]*>([\s\S]{1,200}?)<\/title>/i);
    if (titleMatch) {
      title = cleanAppTitle(decodeHtmlEntities(titleMatch[1]).split(/[\s]*[|—–·]\s*/)[0] || '');
    }

    // Parse <meta> tags
    const metaTags = html.match(/<meta\b[^>]{1,600}>/gi) || [];
    for (const tag of metaTags) {
      const attrs = parseTagAttrs(tag);
      const nameOrProp = (attrs.name || attrs.property || '').toLowerCase();
      const content = attrs.content || '';
      if (!content) continue;
      if (nameOrProp === 'og:site_name' || nameOrProp === 'application-name') {
        const cleaned = cleanAppTitle(content);
        if (cleaned) title = cleaned;
      } else if (nameOrProp === 'theme-color' && !themeColor) {
        themeColor = sanitizeHexColor(content);
      } else if ((nameOrProp === 'og:image' || nameOrProp === 'twitter:image') && content.length <= 300) {
        const resolved = resolveHttpsAsset(page.finalUrl, content);
        if (resolved && /icon|logo|favicon|apple-touch|avatar/i.test(resolved)) {
          candidates.push({
            url: resolved,
            source: 'og_image',
            label: 'Imagen del sitio',
            size: 200,
            fit: 'contain',
          });
        }
      }
    }

    // Parse <link> tags (manifest, apple-touch-icon, icon, shortcut icon)
    const linkTags = html.match(/<link\b[^>]{1,600}>/gi) || [];
    for (const tag of linkTags) {
      const attrs = parseTagAttrs(tag);
      const rel = (attrs.rel || '').toLowerCase();
      const href = attrs.href || '';
      if (!href || !rel) continue;

      if (rel.includes('manifest') && !manifestHref) {
        manifestHref = resolveHttpsAsset(page.finalUrl, href);
        continue;
      }

      if (rel.includes('apple-touch-icon')) {
        const resolved = resolveHttpsAsset(page.finalUrl, href);
        if (resolved) {
          const sz = parseIconSize(attrs.sizes || '') || 180;
          candidates.push({
            url: resolved,
            source: 'apple_touch',
            label: `Apple Touch (${sz}px)`,
            size: sz,
            fit: 'cover',
          });
        }
        continue;
      }

      if (rel.includes('icon')) {
        const resolved = resolveHttpsAsset(page.finalUrl, href);
        if (!resolved) continue;
        const type = (attrs.type || '').toLowerCase();
        const isSvg = type.includes('svg') || /\.svg(\?|$)/i.test(resolved);
        const isIco = type.includes('x-icon') || /\.ico(\?|$)/i.test(resolved);
        const sz = isSvg ? 512 : isIco ? 48 : parseIconSize(attrs.sizes || '');
        if (sz >= 64 || isSvg) {
          candidates.push({
            url: resolved,
            source: 'html_icon',
            label: isSvg ? 'Vector SVG HD' : `Favicon HD (${sz}px)`,
            size: isSvg ? 480 : sz,
            fit: 'contain',
          });
        } else if (sz === 0 || isIco) {
          candidates.push({
            url: resolved,
            source: 'html_icon',
            label: isIco ? 'Favicon (.ico)' : 'Favicon del sitio',
            size: isIco ? 32 : 48,
            fit: 'contain',
          });
        }
      }
    }

    // Parse Web App Manifest (PWA icons) if present
    if (manifestHref) {
      try {
        const manifestRes = await fetchSafeText(manifestHref, {
          maxBytes: 256_000,
          timeoutMs: 4500,
          accept: 'application/manifest+json,application/json,text/plain',
        });
        const manifest = JSON.parse(manifestRes.body) as {
          short_name?: string;
          name?: string;
          theme_color?: string;
          icons?: { src?: string; sizes?: string; type?: string; purpose?: string }[];
        };
        if (manifest.short_name && !title) title = cleanAppTitle(manifest.short_name);
        else if (manifest.name && !title) title = cleanAppTitle(manifest.name);
        if (manifest.theme_color && !themeColor) themeColor = sanitizeHexColor(manifest.theme_color);

        if (Array.isArray(manifest.icons)) {
          const rankedIcons = manifest.icons
            .filter((ic) => typeof ic.src === 'string' && ic.src.length > 0)
            .map((ic) => {
              const purpose = String(ic.purpose || 'any').toLowerCase();
              const isMonochrome = purpose.includes('monochrome') && !purpose.includes('any');
              const isMaskable = purpose.includes('maskable') && !purpose.includes('any');
              const sz = parseIconSize(String(ic.sizes || ''));
              const resolved = resolveHttpsAsset(manifestRes.finalUrl, ic.src!);
              const isSvg = String(ic.type || '').includes('svg') || /\.svg(\?|$)/i.test(resolved);
              return {
                resolved,
                sz: isSvg ? 512 : sz,
                isMonochrome,
                isMaskable,
                isSvg,
              };
            })
            .filter((ic) => ic.resolved && !ic.isMonochrome)
            .sort((a, b) => {
              // Prefer non-maskable high-res icons (512 > 192 > smaller)
              const aScore = a.sz + (a.isMaskable ? -40 : 20);
              const bScore = b.sz + (b.isMaskable ? -40 : 20);
              return bScore - aScore;
            });

          for (const ic of rankedIcons.slice(0, 3)) {
            candidates.push({
              url: ic.resolved,
              source: 'pwa_manifest',
              label: ic.isSvg ? 'PWA Vector SVG' : `PWA HD (${ic.sz || 'HQ'}px)`,
              size: ic.sz || 192,
              fit: ic.isSvg ? 'contain' : 'cover',
            });
          }
        }
      } catch {
        // Manifest optional — continue with HTML & Google S2 candidates
      }
    }
  } catch {
    // Some SaaS sites block scraping (e.g. Cloudflare) — gracefully fall back to Google S2 HD
  }

  // Always include Google S2 256px as a guaranteed crisp fallback
  const finalS2 = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(finalDomain)}&sz=256`;
  candidates.push({
    url: isSafeHttpsIconUrl(finalS2) ? finalS2 : googleS2Url,
    source: 'google_s2',
    label: 'Google HD (256px)',
    size: 160,
    fit: 'contain',
  });

  // Sort best icons first: PWA >=192 > Apple Touch >=120 > SVG > HTML Icon >=64 > Google S2
  const sourcePriority: Record<IconSource, number> = {
    google_play: 100,
    app_store: 100,
    pwa_manifest: 90,
    apple_touch: 85,
    html_icon: 70,
    og_image: 55,
    google_s2: 40,
  };

  const unique = dedupeCandidates(candidates).sort((a, b) => {
    const aScore = sourcePriority[a.source] + Math.min(a.size, 512) / 20;
    const bScore = sourcePriority[b.source] + Math.min(b.size, 512) / 20;
    return bScore - aScore;
  });

  const best = unique[0];
  return {
    ok: Boolean(best),
    sourceKind: 'website',
    title: title || finalDomain.split('.')[0] || 'App',
    domain: finalDomain,
    themeColor,
    iconUrl: best?.url || '',
    iconFit: best?.fit || 'contain',
    candidates: unique.slice(0, 6),
  };
}

// ---------------------------------------------------------------------------
// Express App
// ---------------------------------------------------------------------------
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));

app.post('/api/resolve-icon', async (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ ok: false, error: 'Demasiadas consultas seguidas. Espera unos segundos.' });
    return;
  }

  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  const parsed = parseSafeHttpUrl(rawUrl);
  if (!parsed) {
    res.status(400).json({
      ok: false,
      error: 'Pega un enlace válido de Google Play, App Store o un sitio web (https://...).',
    });
    return;
  }

  try {
    const playPkg = extractGooglePlayPackage(parsed);
    if (playPkg) {
      const result = await resolveGooglePlay(playPkg);
      res.status(result.ok ? 200 : 404).json(result);
      return;
    }

    const appStoreInfo = extractAppStoreId(parsed);
    if (appStoreInfo) {
      const result = await resolveAppStore(appStoreInfo.id, appStoreInfo.country);
      res.status(result.ok ? 200 : 404).json(result);
      return;
    }

    const result = await resolveWebsite(parsed.toString());
    res.status(result.ok ? 200 : 404).json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'No se pudo extraer el icono.';
    res.status(502).json({
      ok: false,
      error: msg.includes('Blocked') || msg.includes('no permitida')
        ? 'La URL no es accesible públicamente.'
        : 'No pudimos obtener el icono desde ese enlace en este momento.',
    });
  }
});

// Mount Vite in dev, static dist/ in production
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cuota server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

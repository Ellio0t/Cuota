import { useEffect, useState } from 'react';
import {
  si1password,
  siAirtable,
  siApplemusic,
  siAppletv,
  siAudible,
  siBrevo,
  siBytedance,
  siClaude,
  siCrunchyroll,
  siCursor,
  siDeepseek,
  siDeezer,
  siDropbox,
  siDuolingo,
  siElevenlabs,
  siFigma,
  siFishaudio,
  siFlux,
  siFramer,
  siGithub,
  siGooglegemini,
  siGrammarly,
  siHeadspace,
  siHubspot,
  siHuggingface,
  siIcloud,
  siIfttt,
  siKimi,
  siLinear,
  siMailchimp,
  siMake,
  siMax,
  siMinimax,
  siMistralai,
  siN8n,
  siNetflix,
  siNordvpn,
  siNotion,
  siObsidian,
  siOpenrouter,
  siParamountplus,
  siPerplexity,
  siPlaystation,
  siPoe,
  siProtonvpn,
  siQwen,
  siRailway,
  siReplit,
  siRevolut,
  siSpotify,
  siStrava,
  siSuno,
  siSupabase,
  siTidal,
  siTodoist,
  siTwitch,
  siV0,
  siVercel,
  siWebflow,
  siWindsurf,
  siWise,
  siX,
  siYoutube,
  siZapier,
  siZoho,
  siZoom,
  type SimpleIcon,
} from 'simple-icons';
import { normalizeDomain } from '../lib/billing';
import { isSafeLogoUrl, lookupCustomBrand, useBrandRegistry } from '../lib/brandRegistry';
import {
  getResolvedIconFromCache,
  inferIconFit,
  subscribeResolvedIcons,
} from '../lib/iconResolver';

interface BrandLogoProps {
  serviceKey?: string;
  name: string;
  domain?: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'w-6 h-6 rounded-[7px] text-[10px]',
  sm: 'w-8 h-8 rounded-[9px] text-xs',
  md: 'w-10 h-10 rounded-[11px] text-sm',
  lg: 'w-11 h-11 rounded-[12px] text-base',
  xl: 'w-14 h-14 rounded-[16px] text-xl',
};

/**
 * Verified official Google Play / App Store icons saved locally under
 * `/public/brand-icons/<key>.png` (128x128 full-bleed artwork).
 */
const STORE_ICON_KEYS = new Set<string>([
  '1password',
  'airtable',
  'apple-music',
  'apple-tv',
  'audible',
  'canva',
  'chatgpt',
  'claude',
  'crunchyroll',
  'deezer',
  'disney',
  'dropbox',
  'elevenlabs',
  'figma',
  'gemini',
  'github',
  'gohighlevel',
  'google-one',
  'grammarly',
  'headspace',
  'hubspot',
  'ifttt',
  'kommo',
  'linkedin',
  'mailchimp',
  'make',
  'max',
  'microsoft',
  'monday',
  'netflix',
  'nintendo',
  'nodyflow',
  'nordvpn',
  'notion',
  'obsidian',
  'paramount',
  'perplexity',
  'pipedrive',
  'playstation',
  'prime',
  'proton-vpn',
  'revolut',
  'runway',
  'salesforce',
  'slack',
  'spotify',
  'strava',
  'suno',
  'tidal',
  'todoist',
  'twitch',
  'vix',
  'winit',
  'wise',
  'xbox',
  'x-premium',
  'youtube',
  'zoho',
  'zoom',
]);

interface OfficialIconSpec {
  icon: SimpleIcon;
  bg: string;
  fg: string;
  border?: boolean;
  scale?: number;
  /** True when the simple-icon path itself is a full-bleed rounded square with cut-out artwork (e.g. Zapier, Max). */
  fullBleed?: boolean;
  /** Optional override path (used when stripping an outer circular/square frame like Brevo's circle). */
  pathOverride?: string;
}

const BREVO_INNER_PATH = siBrevo.path.replace(/^M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0z/, '');

/**
 * Exact background + fit styles for catalog brands fetched from Google S2
 * so opaque square icons fill edge-to-edge with zero mismatched frame.
 */
const DOMAIN_ICON_STYLES: Record<string, { fit: 'cover' | 'contain'; bg: string; border?: boolean }> = {
  pabbly: { fit: 'cover', bg: '#FFFFFF', border: true },
  pipedream: { fit: 'cover', bg: '#34D28B' },
  activepieces: { fit: 'cover', bg: '#FFFFFF', border: true },
  kling: { fit: 'cover', bg: '#000000', border: true },
  glm: { fit: 'cover', bg: '#FFFFFF', border: true },
  manus: { fit: 'cover', bg: '#FFFFFF', border: true },
  grok: { fit: 'contain', bg: '#FFFFFF', border: true },
  lovable: { fit: 'cover', bg: '#FFFFFF' },
  bolt: { fit: 'cover', bg: '#000000', border: true },
  midjourney: { fit: 'cover', bg: '#FFFFFF', border: true },
  ideogram: { fit: 'cover', bg: '#232425', border: true },
  leonardo: { fit: 'cover', bg: '#000000', border: true },
  luma: { fit: 'contain', bg: '#FFFFFF', border: true },
  pika: { fit: 'cover', bg: '#FFFFFF', border: true },
  heygen: { fit: 'contain', bg: '#FFFFFF', border: true },
  synthesia: { fit: 'cover', bg: '#3E57DA' },
  udio: { fit: 'cover', bg: '#E20B5D' },
  gamma: { fit: 'cover', bg: '#FFFFFF' },
  'character-ai': { fit: 'cover', bg: '#000000', border: true },
  adobe: { fit: 'cover', bg: '#EB1000' },
};

/**
 * Exact official vector paths sourced directly from `simple-icons`.
 * Brands absent from simple-icons automatically resolve their real official
 * icon directly from their website domain (Google S2 -> Icon Horse),
 * or use an admin-verified logo uploaded via `/customBrands`.
 */
const OFFICIAL_ICONS: Record<string, OfficialIconSpec> = {
  // Automation
  n8n: { icon: siN8n, bg: '#EA4B71', fg: '#FFFFFF', scale: 0.72 },
  make: { icon: siMake, bg: '#6D00CC', fg: '#FFFFFF', scale: 0.64 },
  zapier: { icon: siZapier, bg: '#FFFFFF', fg: '#FF4F00', fullBleed: true },
  ifttt: { icon: siIfttt, bg: '#0B0D12', fg: '#FFFFFF', border: true, scale: 0.72 },
  airtable: { icon: siAirtable, bg: '#FFFFFF', fg: '#18BFFF', border: true, scale: 0.64 },

  // CRM
  hubspot: { icon: siHubspot, bg: '#FF7A59', fg: '#FFFFFF', scale: 0.62 },
  zoho: { icon: siZoho, bg: '#FFFFFF', fg: '#E42527', border: true, scale: 0.76 },
  brevo: { icon: siBrevo, bg: '#0B996E', fg: '#FFFFFF', scale: 0.68, pathOverride: BREVO_INNER_PATH },
  mailchimp: { icon: siMailchimp, bg: '#FFE01B', fg: '#241C15', scale: 0.68 },

  // AI & Dev
  claude: { icon: siClaude, bg: '#D97757', fg: '#FFFFFF', scale: 0.62 },
  gemini: { icon: siGooglegemini, bg: '#FFFFFF', fg: '#4285F4', border: true, scale: 0.62 },
  deepseek: { icon: siDeepseek, bg: '#4D6BFE', fg: '#FFFFFF', scale: 0.68 },
  qwen: { icon: siQwen, bg: '#6950EF', fg: '#FFFFFF', scale: 0.64 },
  kimi: { icon: siKimi, bg: '#0B100F', fg: '#FFFFFF', border: true, scale: 0.62 },
  minimax: { icon: siMinimax, bg: '#E73562', fg: '#FFFFFF', scale: 0.64 },
  doubao: { icon: siBytedance, bg: '#3C8CFF', fg: '#FFFFFF', scale: 0.64 },
  mistral: { icon: siMistralai, bg: '#FA520F', fg: '#FFFFFF', scale: 0.64 },
  perplexity: { icon: siPerplexity, bg: '#132127', fg: '#22B8CF', scale: 0.62 },
  cursor: { icon: siCursor, bg: '#111318', fg: '#FFFFFF', border: true, scale: 0.62 },
  windsurf: { icon: siWindsurf, bg: '#0B100F', fg: '#FFFFFF', border: true, scale: 0.64 },
  github: { icon: siGithub, bg: '#181717', fg: '#FFFFFF', border: true, scale: 0.66 },
  replit: { icon: siReplit, bg: '#F26207', fg: '#FFFFFF', scale: 0.62 },
  poe: { icon: siPoe, bg: '#5D5CDE', fg: '#FFFFFF', scale: 0.64 },
  openrouter: { icon: siOpenrouter, bg: '#0F172A', fg: '#FFFFFF', border: true, scale: 0.62 },
  huggingface: { icon: siHuggingface, bg: '#FFD21E', fg: '#1E1B18', scale: 0.7 },
  flux: { icon: siFlux, bg: '#5468FF', fg: '#FFFFFF', scale: 0.62 },
  'fish-audio': { icon: siFishaudio, bg: '#9B90E8', fg: '#FFFFFF', scale: 0.64 },
  elevenlabs: { icon: siElevenlabs, bg: '#FFFFFF', fg: '#000000', border: true, scale: 0.56 },
  suno: { icon: siSuno, bg: '#0F1115', fg: '#FFFFFF', border: true, scale: 0.64 },
  v0: { icon: siV0, bg: '#0A0A0A', fg: '#FFFFFF', border: true, scale: 0.68 },
  vercel: { icon: siVercel, bg: '#0A0A0A', fg: '#FFFFFF', border: true, scale: 0.56 },
  supabase: { icon: siSupabase, bg: '#1C1C1C', fg: '#3FCF8E', border: true, scale: 0.6 },
  railway: { icon: siRailway, bg: '#0B0D0E', fg: '#FFFFFF', border: true, scale: 0.64 },

  // Streaming & Gaming
  netflix: { icon: siNetflix, bg: '#0F0F11', fg: '#E50914', border: true, scale: 0.64 },
  max: { icon: siMax, bg: '#FFFFFF', fg: '#002BE7', fullBleed: true },
  youtube: { icon: siYoutube, bg: '#FF0000', fg: '#FFFFFF', scale: 0.66 },
  'apple-tv': { icon: siAppletv, bg: '#141416', fg: '#FFFFFF', border: true, scale: 0.7 },
  paramount: { icon: siParamountplus, bg: '#0064FF', fg: '#FFFFFF', scale: 0.68 },
  crunchyroll: { icon: siCrunchyroll, bg: '#F47521', fg: '#FFFFFF', scale: 0.64 },
  twitch: { icon: siTwitch, bg: '#9146FF', fg: '#FFFFFF', scale: 0.6 },
  playstation: { icon: siPlaystation, bg: '#003791', fg: '#FFFFFF', scale: 0.68 },

  // Music & Audio
  spotify: { icon: siSpotify, bg: '#191414', fg: '#1ED760', scale: 0.72 },
  'apple-music': { icon: siApplemusic, bg: '#FA243C', fg: '#FFFFFF', scale: 0.6 },
  tidal: { icon: siTidal, bg: '#0F172A', fg: '#FFFFFF', border: true, scale: 0.66 },
  deezer: { icon: siDeezer, bg: '#A238FF', fg: '#FFFFFF', scale: 0.62 },
  audible: { icon: siAudible, bg: '#F7991C', fg: '#FFFFFF', scale: 0.7 },

  // Productivity, Design & Cloud
  notion: { icon: siNotion, bg: '#FFFFFF', fg: '#000000', border: true, scale: 0.68 },
  linear: { icon: siLinear, bg: '#5E6AD2', fg: '#FFFFFF', scale: 0.62 },
  zoom: { icon: siZoom, bg: '#2D8CFF', fg: '#FFFFFF', scale: 0.72 },
  todoist: { icon: siTodoist, bg: '#E44332', fg: '#FFFFFF', scale: 0.64 },
  obsidian: { icon: siObsidian, bg: '#261D3B', fg: '#A855F7', scale: 0.64 },
  grammarly: { icon: siGrammarly, bg: '#027E6F', fg: '#FFFFFF', scale: 0.64 },
  figma: { icon: siFigma, bg: '#1E1E24', fg: '#F24E1E', border: true, scale: 0.6 },
  framer: { icon: siFramer, bg: '#0055FF', fg: '#FFFFFF', scale: 0.58 },
  webflow: { icon: siWebflow, bg: '#146EF5', fg: '#FFFFFF', scale: 0.66 },
  dropbox: { icon: siDropbox, bg: '#0061FF', fg: '#FFFFFF', scale: 0.66 },
  icloud: { icon: siIcloud, bg: '#3693F3', fg: '#FFFFFF', scale: 0.68 },

  // Utilities, Social, Health & Fintech Partners
  '1password': { icon: si1password, bg: '#145FE4', fg: '#FFFFFF', scale: 0.66 },
  nordvpn: { icon: siNordvpn, bg: '#4687FF', fg: '#FFFFFF', scale: 0.68 },
  'proton-vpn': { icon: siProtonvpn, bg: '#6D4AFF', fg: '#FFFFFF', scale: 0.62 },
  'x-premium': { icon: siX, bg: '#0F1419', fg: '#FFFFFF', border: true, scale: 0.56 },
  duolingo: { icon: siDuolingo, bg: '#58CC02', fg: '#FFFFFF', scale: 0.68 },
  strava: { icon: siStrava, bg: '#FC4C02', fg: '#FFFFFF', scale: 0.6 },
  headspace: { icon: siHeadspace, bg: '#FFFFFF', fg: '#F47D31', border: true, scale: 0.66 },
  revolut: { icon: siRevolut, bg: '#191C1F', fg: '#FFFFFF', border: true, scale: 0.58 },
  wise: { icon: siWise, bg: '#9FE870', fg: '#163300', scale: 0.62 },
};

/**
 * Only used for the owner's 2 private ecosystem apps until custom official
 * logo URLs are set via the Admin Catalog portal.
 */
function renderOwnEcosystemMark(serviceKey: string): React.ReactNode | null {
  switch (serviceKey) {
    case 'nodyflow':
      return (
        <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#4F46E5] to-[#7C3AED]">
          <svg viewBox="0 0 36 36" className="w-[70%] h-[70%]" aria-hidden="true">
            <path d="M10.5 18h5l3-6 4.5 12 2.5-6h3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="9.5" cy="18" r="2.7" fill="#fff" />
            <circle cx="26.5" cy="18" r="2.7" fill="#34D399" />
          </svg>
        </span>
      );

    case 'winit':
      return (
        <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#10B981] to-[#059669]">
          <svg viewBox="0 0 36 36" className="w-[68%] h-[68%]" aria-hidden="true">
            <path d="M7.5 11.5l4.2 13 6.3-9.5 6.3 9.5 4.2-13" fill="none" stroke="#fff" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18" cy="8.5" r="2.2" fill="#FDE047" />
          </svg>
        </span>
      );

    default:
      return null;
  }
}

export function BrandLogo({
  serviceKey = '',
  name,
  domain = '',
  color = '#2563EB',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const registry = useBrandRegistry();
  const [customFailed, setCustomFailed] = useState(false);
  const [cachedFailed, setCachedFailed] = useState(false);
  const [storeFailed, setStoreFailed] = useState(false);
  const [domainStep, setDomainStep] = useState<0 | 1 | 2>(0);
  const [cacheVersion, setCacheVersion] = useState(0);

  useEffect(() => {
    return subscribeResolvedIcons(() => setCacheVersion((v) => v + 1));
  }, []);

  const key = serviceKey.trim().toLowerCase();
  const customBrand = lookupCustomBrand(registry, key, name, domain);
  const cleanDomain = normalizeDomain(domain || customBrand?.domain || '');
  const customLogoUrl =
    customBrand?.logoUrl && isSafeLogoUrl(customBrand.logoUrl) ? customBrand.logoUrl : '';
  const cachedIcon =
    !customLogoUrl && cacheVersion >= 0
      ? getResolvedIconFromCache(key, cleanDomain)
      : null;
  const cachedLogoUrl =
    cachedIcon?.url && isSafeLogoUrl(cachedIcon.url) ? cachedIcon.url : '';
  const hasStoreIcon = Boolean(key && STORE_ICON_KEYS.has(key));

  useEffect(() => {
    setCustomFailed(false);
  }, [customLogoUrl]);

  useEffect(() => {
    setCachedFailed(false);
  }, [cachedLogoUrl]);

  useEffect(() => {
    setStoreFailed(false);
  }, [key]);

  useEffect(() => {
    setDomainStep(0);
  }, [cleanDomain]);

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'S';

  const baseClasses = `relative inline-flex items-center justify-center overflow-hidden shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`;

  // 1. Admin-verified custom logo URL from Firestore (/customBrands)
  if (customLogoUrl && !customFailed) {
    const fit = inferIconFit(customLogoUrl);
    return (
      <span
        className={`${baseClasses} ${
          fit === 'cover'
            ? 'border border-black/5 dark:border-white/15'
            : 'bg-white dark:bg-[#F8FAFC] border border-slate-200/80 dark:border-white/15'
        }`}
        title={name}
      >
        <img
          src={customLogoUrl}
          alt={`Logo de ${name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setCustomFailed(true)}
          className={
            fit === 'cover'
              ? 'w-full h-full object-cover'
              : 'w-[78%] h-[78%] object-contain'
          }
        />
      </span>
    );
  }

  // 2. Official full-bleed Google Play / App Store icon bundled locally
  if (hasStoreIcon && !storeFailed) {
    return (
      <span
        className={`${baseClasses} border border-black/5 dark:border-white/15`}
        title={name}
      >
        <img
          src={`/brand-icons/${key}.png`}
          alt={`Logo de ${name}`}
          loading="lazy"
          decoding="async"
          onError={() => setStoreFailed(true)}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  // 3. Exact official vector SVG from `simple-icons` (for web/dev tools without a Play Store app)
  const official = key ? OFFICIAL_ICONS[key] : undefined;
  if (official) {
    if (official.fullBleed) {
      return (
        <span
          className={baseClasses}
          style={{ backgroundColor: official.bg }}
          title={name}
          aria-label={name}
        >
          <svg
            viewBox="0 0 24 24"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full block"
            style={{ fill: official.fg }}
            aria-hidden="true"
          >
            <path d={official.pathOverride ?? official.icon.path} />
          </svg>
        </span>
      );
    }
    const pct = `${Math.round((official.scale ?? 0.64) * 100)}%`;
    return (
      <span
        className={`${baseClasses} ${official.border ? 'border border-slate-200/90 dark:border-white/15' : ''}`}
        style={{ backgroundColor: official.bg }}
        title={name}
        aria-label={name}
      >
        <svg
          viewBox="0 0 24 24"
          style={{ width: pct, height: pct, fill: official.fg }}
          aria-hidden="true"
        >
          <path
            d={official.pathOverride ?? official.icon.path}
            fillRule={official.pathOverride ? 'evenodd' : undefined}
            clipRule={official.pathOverride ? 'evenodd' : undefined}
          />
        </svg>
      </span>
    );
  }

  // 4. Owner's 3 private ecosystem apps (until custom URL is uploaded in Admin Portal)
  const ownMark = key ? renderOwnEcosystemMark(key) : null;
  if (ownMark) {
    return (
      <span className={baseClasses} title={name} aria-label={name}>
        {ownMark}
      </span>
    );
  }

  // 5. High-res icon extracted via /api/resolve-icon (Play Store, App Store, PWA manifest, or Apple Touch)
  if (cachedLogoUrl && !cachedFailed) {
    const fit = inferIconFit(cachedLogoUrl, cachedIcon?.fit);
    return (
      <span
        className={`${baseClasses} ${
          fit === 'cover'
            ? 'border border-black/5 dark:border-white/15'
            : 'bg-white dark:bg-[#F8FAFC] border border-slate-200/85 dark:border-white/15'
        }`}
        title={name}
      >
        <img
          src={cachedLogoUrl}
          alt={`Logo de ${name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setCachedFailed(true)}
          className={
            fit === 'cover'
              ? 'w-full h-full object-cover'
              : 'w-[78%] h-[78%] object-contain'
          }
        />
      </span>
    );
  }

  // 6. Real official icon fetched from the brand's actual website domain (256px Retina HD)
  if (cleanDomain && cleanDomain.includes('.') && domainStep < 2) {
    const domainStyle = key ? DOMAIN_ICON_STYLES[key] : undefined;
    const fit = domainStyle?.fit ?? 'cover';
    const bg = domainStyle?.bg ?? '#FFFFFF';
    const showBorder = domainStyle ? Boolean(domainStyle.border) : true;
    const src =
      domainStep === 0
        ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=256`
        : `https://icon.horse/icon/${encodeURIComponent(cleanDomain)}`;
    return (
      <span
        className={`${baseClasses} ${showBorder ? 'border border-slate-200/90 dark:border-white/15' : ''}`}
        style={{ backgroundColor: bg }}
        title={name}
      >
        <img
          src={src}
          alt={`Logo de ${name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setDomainStep((prev) => (prev === 0 ? 1 : 2))}
          className={
            fit === 'cover'
              ? 'w-full h-full object-cover'
              : 'w-[76%] h-[76%] object-contain'
          }
        />
      </span>
    );
  }

  // 7. Fallback monogram only when no logo/domain resolves
  const fallbackColor = customBrand?.color || color;
  return (
    <span
      className={`${baseClasses} text-white font-semibold tracking-tight`}
      style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(fallbackColor) ? fallbackColor : '#2563EB' }}
      title={name}
      aria-label={name}
    >
      {initials}
    </span>
  );
}

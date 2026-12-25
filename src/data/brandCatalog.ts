import type { BrandCatalogItem, SubscriptionInput } from '../types';

export const BRAND_CATALOG: BrandCatalogItem[] = [
  // === Apps destacadas del ecosistema (vía de descubrimiento) ===
  {
    key: 'nodyflow',
    name: 'NodyFlow',
    domain: 'nodyflow.com',
    category: 'automation',
    defaultPrice: 9.99,
    color: '#F97316',
    aliases: ['n8n', 'make', 'flujos', 'monitoreo', 'automation', 'flowdash'],
    featured: true,
    tagline: 'Control y alertas para flujos n8n y Make',
  },
  {
    key: 'winit',
    name: 'Winit',
    domain: 'winit.app',
    category: 'productivity',
    defaultPrice: 0.99,
    color: '#22C55E',
    aliases: ['metas', 'progreso', 'productividad', 'app', 'code center'],
    featured: true,
    tagline: 'WinIt - Code Center en Google Play',
  },

  // === Automatización (IFTTT, n8n, Make, Zapier...) ===
  { key: 'n8n', name: 'n8n Cloud', domain: 'n8n.io', category: 'automation', defaultPrice: 22.0, color: '#EA4B71', aliases: ['n8n', 'workflows', 'flujos', 'automatizacion'] },
  { key: 'make', name: 'Make', domain: 'make.com', category: 'automation', defaultPrice: 9.0, color: '#6D00CC', aliases: ['integromat', 'escenarios', 'automatizacion'] },
  { key: 'zapier', name: 'Zapier', domain: 'zapier.com', category: 'automation', defaultPrice: 19.99, color: '#FF4F00', aliases: ['zaps', 'integraciones', 'automatizacion'] },
  { key: 'ifttt', name: 'IFTTT Pro', domain: 'ifttt.com', category: 'automation', defaultPrice: 3.49, color: '#000000', aliases: ['applets', 'hogar', 'automatizacion'] },
  { key: 'airtable', name: 'Airtable', domain: 'airtable.com', category: 'automation', defaultPrice: 20.0, color: '#18BFFF', aliases: ['bases de datos', 'tablas', 'no-code'] },
  { key: 'pabbly', name: 'Pabbly Connect', domain: 'pabbly.com', category: 'automation', defaultPrice: 16.0, color: '#007BFF', aliases: ['pabbly', 'webhooks', 'automatizacion'] },
  { key: 'pipedream', name: 'Pipedream', domain: 'pipedream.com', category: 'automation', defaultPrice: 29.0, color: '#13A86E', aliases: ['api', 'webhooks', 'workflows'] },
  { key: 'activepieces', name: 'Activepieces', domain: 'activepieces.com', category: 'automation', defaultPrice: 10.0, color: '#6E41E2', aliases: ['open source', 'flujos'] },

  // === CRM y Ventas ===
  { key: 'hubspot', name: 'HubSpot', domain: 'hubspot.com', category: 'crm', defaultPrice: 20.0, color: '#FF7A59', aliases: ['crm', 'marketing', 'ventas'] },
  { key: 'salesforce', name: 'Salesforce', domain: 'salesforce.com', category: 'crm', defaultPrice: 25.0, color: '#00A1E0', aliases: ['crm', 'enterprise', 'ventas'] },
  { key: 'pipedrive', name: 'Pipedrive', domain: 'pipedrive.com', category: 'crm', defaultPrice: 14.0, color: '#1F2937', aliases: ['crm', 'pipeline', 'ventas'] },
  { key: 'zoho', name: 'Zoho CRM', domain: 'zoho.com', category: 'crm', defaultPrice: 14.0, color: '#E42527', aliases: ['crm', 'zoho', 'ventas'] },
  { key: 'monday', name: 'Monday CRM', domain: 'monday.com', category: 'crm', defaultPrice: 12.0, color: '#FF3D57', aliases: ['crm', 'tableros', 'equipos'] },
  { key: 'kommo', name: 'Kommo', domain: 'kommo.com', category: 'crm', defaultPrice: 15.0, color: '#3B82F6', aliases: ['amocrm', 'whatsapp', 'crm'] },
  { key: 'gohighlevel', name: 'GoHighLevel', domain: 'gohighlevel.com', category: 'crm', defaultPrice: 97.0, color: '#1D4ED8', aliases: ['highlevel', 'agencias', 'crm', 'funnels'] },
  { key: 'brevo', name: 'Brevo', domain: 'brevo.com', category: 'crm', defaultPrice: 9.0, color: '#0B996E', aliases: ['sendinblue', 'email', 'crm'] },
  { key: 'mailchimp', name: 'Mailchimp', domain: 'mailchimp.com', category: 'crm', defaultPrice: 13.0, color: '#FFE01B', aliases: ['email', 'newsletter', 'marketing'] },

  // === Inteligencia Artificial (Top globales y chinas) ===
  { key: 'chatgpt', name: 'ChatGPT Plus', domain: 'chatgpt.com', category: 'ai', defaultPrice: 20.0, color: '#10A37F', aliases: ['openai', 'gpt', 'o3', 'sora', 'ia', 'ai'] },
  { key: 'claude', name: 'Claude Pro', domain: 'claude.ai', category: 'ai', defaultPrice: 20.0, color: '#D97757', aliases: ['anthropic', 'sonnet', 'opus', 'claude code', 'ia', 'ai'] },
  { key: 'gemini', name: 'Google AI Pro', domain: 'one.google.com', category: 'ai', defaultPrice: 19.99, color: '#4285F4', aliases: ['gemini', 'google', 'veo', 'notebooklm', 'ia', 'ai'] },
  { key: 'deepseek', name: 'DeepSeek', domain: 'deepseek.com', category: 'ai', defaultPrice: 5.0, color: '#5786FE', aliases: ['ia china', 'r1', 'v3', 'llm', 'api', 'ai'] },
  { key: 'qwen', name: 'Qwen', domain: 'chat.qwen.ai', category: 'ai', defaultPrice: 10.0, color: '#6950EF', aliases: ['alibaba', 'tongyi', 'ia china', 'llm', 'ai'] },
  { key: 'kimi', name: 'Kimi AI', domain: 'kimi.ai', category: 'ai', defaultPrice: 12.0, color: '#0B100F', aliases: ['moonshot', 'ia china', 'chat', 'ai'] },
  { key: 'minimax', name: 'MiniMax / Hailuo', domain: 'hailuoai.video', category: 'ai', defaultPrice: 14.99, color: '#E73562', aliases: ['hailuo', 'video', 'ia china', 'minimax', 'ai'] },
  { key: 'kling', name: 'Kling AI', domain: 'klingai.com', category: 'ai', defaultPrice: 10.0, color: '#0EA5E9', aliases: ['kuaishou', 'video', 'ia china', 'ai'] },
  { key: 'doubao', name: 'Doubao', domain: 'doubao.com', category: 'ai', defaultPrice: 8.0, color: '#3C8CFF', aliases: ['bytedance', 'cici', 'ia china', 'ai'] },
  { key: 'glm', name: 'Z.ai (GLM)', domain: 'chat.z.ai', category: 'ai', defaultPrice: 10.0, color: '#2563EB', aliases: ['zhipu', 'chatglm', 'ia china', 'ai'] },
  { key: 'manus', name: 'Manus AI', domain: 'manus.im', category: 'ai', defaultPrice: 19.0, color: '#111827', aliases: ['agente', 'agent', 'ia china', 'ai'] },
  { key: 'grok', name: 'Grok (SuperGrok)', domain: 'grok.com', category: 'ai', defaultPrice: 30.0, color: '#0F172A', aliases: ['xai', 'twitter', 'x', 'ia', 'ai'] },
  { key: 'perplexity', name: 'Perplexity Pro', domain: 'perplexity.ai', category: 'ai', defaultPrice: 20.0, color: '#1FB8CD', aliases: ['ia', 'busqueda', 'search', 'ai'] },
  { key: 'mistral', name: 'Mistral Le Chat', domain: 'chat.mistral.ai', category: 'ai', defaultPrice: 14.99, color: '#FA520F', aliases: ['francia', 'europa', 'codestral', 'ia', 'ai'] },
  { key: 'cursor', name: 'Cursor Pro', domain: 'cursor.com', category: 'ai', defaultPrice: 20.0, color: '#0F172A', aliases: ['editor', 'codigo', 'ide', 'ia', 'ai'] },
  { key: 'windsurf', name: 'Windsurf Pro', domain: 'windsurf.com', category: 'ai', defaultPrice: 15.0, color: '#0B100F', aliases: ['codeium', 'codigo', 'ide', 'ia', 'ai'] },
  { key: 'github', name: 'GitHub Copilot', domain: 'github.com', category: 'ai', defaultPrice: 10.0, color: '#181717', aliases: ['codigo', 'dev', 'copilot', 'ia', 'ai'] },
  { key: 'lovable', name: 'Lovable', domain: 'lovable.dev', category: 'ai', defaultPrice: 20.0, color: '#EC4899', aliases: ['web', 'no-code', 'app', 'vibe coding', 'ai'] },
  { key: 'bolt', name: 'Bolt.new', domain: 'bolt.new', category: 'ai', defaultPrice: 20.0, color: '#1389FD', aliases: ['stackblitz', 'codigo', 'web', 'ai'] },
  { key: 'replit', name: 'Replit Core', domain: 'replit.com', category: 'ai', defaultPrice: 20.0, color: '#F26207', aliases: ['codigo', 'agent', 'hosting', 'ai'] },
  { key: 'v0', name: 'v0 by Vercel', domain: 'v0.dev', category: 'ai', defaultPrice: 20.0, color: '#000000', aliases: ['vercel', 'ui', 'react', 'ia', 'ai'] },
  { key: 'poe', name: 'Poe', domain: 'poe.com', category: 'ai', defaultPrice: 19.99, color: '#5D5CDE', aliases: ['quora', 'chat', 'multi-modelo', 'ai'] },
  { key: 'openrouter', name: 'OpenRouter', domain: 'openrouter.ai', category: 'ai', defaultPrice: 10.0, color: '#0F172A', aliases: ['api', 'llm', 'modelos', 'ai'] },
  { key: 'huggingface', name: 'Hugging Face Pro', domain: 'huggingface.co', category: 'ai', defaultPrice: 9.0, color: '#FFD21E', aliases: ['modelos', 'open source', 'hf', 'ai'] },
  { key: 'midjourney', name: 'Midjourney', domain: 'midjourney.com', category: 'ai', defaultPrice: 10.0, color: '#1E293B', aliases: ['imagenes', 'arte', 'ia', 'ai'] },
  { key: 'flux', name: 'FLUX (BFL)', domain: 'bfl.ai', category: 'ai', defaultPrice: 10.0, color: '#5468FF', aliases: ['black forest', 'imagen', 'arte', 'ai'] },
  { key: 'ideogram', name: 'Ideogram', domain: 'ideogram.ai', category: 'ai', defaultPrice: 8.0, color: '#111827', aliases: ['imagen', 'diseno', 'tipografia', 'ai'] },
  { key: 'leonardo', name: 'Leonardo AI', domain: 'leonardo.ai', category: 'ai', defaultPrice: 12.0, color: '#7C3AED', aliases: ['imagen', 'arte', 'canva', 'ai'] },
  { key: 'runway', name: 'Runway', domain: 'runwayml.com', category: 'ai', defaultPrice: 12.0, color: '#0F172A', aliases: ['video', 'gen-3', 'ia', 'ai'] },
  { key: 'luma', name: 'Luma Dream Machine', domain: 'lumalabs.ai', category: 'ai', defaultPrice: 9.99, color: '#111827', aliases: ['video', '3d', 'ray', 'ai'] },
  { key: 'pika', name: 'Pika Art', domain: 'pika.art', category: 'ai', defaultPrice: 8.0, color: '#0F172A', aliases: ['video', 'animacion', 'ai'] },
  { key: 'heygen', name: 'HeyGen', domain: 'heygen.com', category: 'ai', defaultPrice: 29.0, color: '#6366F1', aliases: ['avatar', 'video', 'traduccion', 'ai'] },
  { key: 'synthesia', name: 'Synthesia', domain: 'synthesia.io', category: 'ai', defaultPrice: 29.0, color: '#3B5BDB', aliases: ['avatar', 'video', 'empresa', 'ai'] },
  { key: 'elevenlabs', name: 'ElevenLabs', domain: 'elevenlabs.io', category: 'ai', defaultPrice: 5.0, color: '#111111', aliases: ['voz', 'audio', 'tts', 'ia', 'ai'] },
  { key: 'fish-audio', name: 'Fish Audio', domain: 'fish.audio', category: 'ai', defaultPrice: 9.99, color: '#9B90E8', aliases: ['voz', 'tts', 'audio', 'ia china', 'ai'] },
  { key: 'suno', name: 'Suno', domain: 'suno.com', category: 'ai', defaultPrice: 10.0, color: '#0F172A', aliases: ['musica', 'canciones', 'ia', 'ai'] },
  { key: 'udio', name: 'Udio', domain: 'udio.com', category: 'ai', defaultPrice: 10.0, color: '#0F172A', aliases: ['musica', 'audio', 'ia', 'ai'] },
  { key: 'gamma', name: 'Gamma', domain: 'gamma.app', category: 'ai', defaultPrice: 10.0, color: '#6D28D9', aliases: ['presentaciones', 'slides', 'pitch', 'ai'] },
  { key: 'character-ai', name: 'Character.AI', domain: 'character.ai', category: 'ai', defaultPrice: 9.99, color: '#18181B', aliases: ['chat', 'personajes', 'roleplay', 'ai'] },

  // === Streaming y Entretenimiento ===
  { key: 'netflix', name: 'Netflix', domain: 'netflix.com', category: 'entertainment', defaultPrice: 17.99, color: '#E50914', aliases: ['streaming', 'peliculas', 'series'] },
  { key: 'disney', name: 'Disney+', domain: 'disneyplus.com', category: 'entertainment', defaultPrice: 13.99, color: '#113CCF', aliases: ['disney', 'streaming'] },
  { key: 'max', name: 'Max', domain: 'max.com', category: 'entertainment', defaultPrice: 16.99, color: '#002BE7', aliases: ['hbo', 'hbo max', 'streaming'] },
  { key: 'prime', name: 'Amazon Prime', domain: 'amazon.com', category: 'entertainment', defaultPrice: 14.99, color: '#00A8E1', aliases: ['amazon', 'prime video'] },
  { key: 'youtube', name: 'YouTube Premium', domain: 'youtube.com', category: 'entertainment', defaultPrice: 13.99, color: '#FF0000', aliases: ['yt', 'video', 'google'] },
  { key: 'apple-tv', name: 'Apple TV+', domain: 'tv.apple.com', category: 'entertainment', defaultPrice: 9.99, color: '#111111', aliases: ['apple', 'tv'] },
  { key: 'paramount', name: 'Paramount+', domain: 'paramountplus.com', category: 'entertainment', defaultPrice: 7.99, color: '#0064FF', aliases: ['streaming', 'series'] },
  { key: 'crunchyroll', name: 'Crunchyroll', domain: 'crunchyroll.com', category: 'entertainment', defaultPrice: 7.99, color: '#F47521', aliases: ['anime', 'streaming'] },
  { key: 'vix', name: 'ViX Premium', domain: 'vix.com', category: 'entertainment', defaultPrice: 6.99, color: '#FF5A00', aliases: ['latam', 'futbol', 'streaming'] },
  { key: 'twitch', name: 'Twitch Turbo', domain: 'twitch.tv', category: 'entertainment', defaultPrice: 11.99, color: '#9146FF', aliases: ['stream', 'gaming'] },
  { key: 'playstation', name: 'PlayStation Plus', domain: 'playstation.com', category: 'entertainment', defaultPrice: 9.99, color: '#003791', aliases: ['psn', 'juegos', 'sony'] },
  { key: 'xbox', name: 'Xbox Game Pass', domain: 'xbox.com', category: 'entertainment', defaultPrice: 14.99, color: '#107C10', aliases: ['juegos', 'microsoft'] },
  { key: 'nintendo', name: 'Nintendo Online', domain: 'nintendo.com', category: 'entertainment', defaultPrice: 3.99, color: '#E60012', aliases: ['switch', 'juegos'] },

  // === Música y Audio ===
  { key: 'spotify', name: 'Spotify', domain: 'spotify.com', category: 'music', defaultPrice: 12.99, color: '#1ED760', aliases: ['musica', 'music', 'audio'] },
  { key: 'apple-music', name: 'Apple Music', domain: 'music.apple.com', category: 'music', defaultPrice: 10.99, color: '#FA243C', aliases: ['apple', 'musica'] },
  { key: 'tidal', name: 'Tidal', domain: 'tidal.com', category: 'music', defaultPrice: 10.99, color: '#0F172A', aliases: ['hifi', 'musica'] },
  { key: 'deezer', name: 'Deezer', domain: 'deezer.com', category: 'music', defaultPrice: 11.99, color: '#A238FF', aliases: ['musica', 'audio'] },
  { key: 'audible', name: 'Audible', domain: 'audible.com', category: 'music', defaultPrice: 14.95, color: '#F7991C', aliases: ['audiolibros', 'amazon'] },

  // === Productividad ===
  { key: 'notion', name: 'Notion', domain: 'notion.so', category: 'productivity', defaultPrice: 12.0, color: '#111827', aliases: ['notas', 'docs', 'workspace'] },
  { key: 'slack', name: 'Slack', domain: 'slack.com', category: 'productivity', defaultPrice: 8.75, color: '#4A154B', aliases: ['chat', 'equipo'] },
  { key: 'linear', name: 'Linear', domain: 'linear.app', category: 'productivity', defaultPrice: 8.0, color: '#5E6AD2', aliases: ['tareas', 'proyectos'] },
  { key: 'zoom', name: 'Zoom', domain: 'zoom.us', category: 'productivity', defaultPrice: 15.99, color: '#2D8CFF', aliases: ['video', 'reuniones'] },
  { key: 'microsoft', name: 'Microsoft 365', domain: 'microsoft.com', category: 'productivity', defaultPrice: 9.99, color: '#0078D4', aliases: ['office', 'word', 'excel', 'onedrive'] },
  { key: 'linkedin', name: 'LinkedIn Premium', domain: 'linkedin.com', category: 'productivity', defaultPrice: 29.99, color: '#0A66C2', aliases: ['trabajo', 'networking'] },
  { key: 'todoist', name: 'Todoist Pro', domain: 'todoist.com', category: 'productivity', defaultPrice: 4.0, color: '#E44332', aliases: ['tareas', 'listas'] },
  { key: 'obsidian', name: 'Obsidian Sync', domain: 'obsidian.md', category: 'productivity', defaultPrice: 4.0, color: '#7C3AED', aliases: ['notas', 'markdown'] },
  { key: 'grammarly', name: 'Grammarly Pro', domain: 'grammarly.com', category: 'productivity', defaultPrice: 12.0, color: '#15C39A', aliases: ['escritura', 'ingles'] },

  // === Diseño ===
  { key: 'figma', name: 'Figma', domain: 'figma.com', category: 'design', defaultPrice: 16.0, color: '#0F172A', aliases: ['ui', 'diseno', 'design'] },
  { key: 'adobe', name: 'Adobe CC', domain: 'adobe.com', category: 'design', defaultPrice: 59.99, color: '#FF0000', aliases: ['photoshop', 'illustrator', 'premiere'] },
  { key: 'canva', name: 'Canva Pro', domain: 'canva.com', category: 'design', defaultPrice: 14.99, color: '#00C4CC', aliases: ['diseno', 'plantillas'] },
  { key: 'framer', name: 'Framer', domain: 'framer.com', category: 'design', defaultPrice: 10.0, color: '#0055FF', aliases: ['web', 'sitios', 'diseno'] },
  { key: 'webflow', name: 'Webflow', domain: 'webflow.com', category: 'design', defaultPrice: 14.0, color: '#146EF5', aliases: ['web', 'cms', 'no-code'] },

  // === Nube y Dev ===
  { key: 'google-one', name: 'Google One', domain: 'one.google.com', category: 'cloud', defaultPrice: 2.99, color: '#4285F4', aliases: ['drive', 'google', 'almacenamiento'] },
  { key: 'dropbox', name: 'Dropbox', domain: 'dropbox.com', category: 'cloud', defaultPrice: 11.99, color: '#0061FF', aliases: ['nube', 'storage'] },
  { key: 'icloud', name: 'iCloud+', domain: 'icloud.com', category: 'cloud', defaultPrice: 2.99, color: '#3693F3', aliases: ['apple', 'almacenamiento'] },
  { key: 'supabase', name: 'Supabase Pro', domain: 'supabase.com', category: 'cloud', defaultPrice: 25.0, color: '#3ECF8E', aliases: ['postgres', 'backend', 'base de datos'] },
  { key: 'vercel', name: 'Vercel Pro', domain: 'vercel.com', category: 'utilities', defaultPrice: 20.0, color: '#000000', aliases: ['hosting', 'deploy'] },
  { key: 'railway', name: 'Railway', domain: 'railway.app', category: 'cloud', defaultPrice: 5.0, color: '#0B0D0E', aliases: ['hosting', 'docker', 'deploy'] },

  // === Utilidades, Salud y Otros ===
  { key: '1password', name: '1Password', domain: '1password.com', category: 'utilities', defaultPrice: 2.99, color: '#0572EC', aliases: ['claves', 'seguridad', 'password'] },
  { key: 'nordvpn', name: 'NordVPN', domain: 'nordvpn.com', category: 'utilities', defaultPrice: 4.99, color: '#4687FF', aliases: ['vpn', 'privacidad'] },
  { key: 'proton-vpn', name: 'Proton VPN', domain: 'protonvpn.com', category: 'utilities', defaultPrice: 9.99, color: '#6D4AFF', aliases: ['vpn', 'suiza', 'privacidad'] },
  { key: 'x-premium', name: 'X Premium', domain: 'x.com', category: 'other', defaultPrice: 8.0, color: '#0F1419', aliases: ['twitter', 'social'] },
  { key: 'duolingo', name: 'Duolingo Super', domain: 'duolingo.com', category: 'other', defaultPrice: 6.99, color: '#58CC02', aliases: ['idiomas', 'ingles'] },
  { key: 'strava', name: 'Strava', domain: 'strava.com', category: 'health', defaultPrice: 11.99, color: '#FC4C02', aliases: ['deporte', 'running', 'ciclismo'] },
  { key: 'headspace', name: 'Headspace', domain: 'headspace.com', category: 'health', defaultPrice: 12.99, color: '#F47D31', aliases: ['meditacion', 'bienestar'] },
];

export const FEATURED_BRANDS: BrandCatalogItem[] = BRAND_CATALOG.filter((b) => b.featured);

export const BRAND_BY_KEY: Record<string, BrandCatalogItem> = Object.fromEntries(
  BRAND_CATALOG.map((item) => [item.key, item])
);

export function findBrandMatch(nameOrDomain: string): BrandCatalogItem | undefined {
  const q = nameOrDomain.trim().toLowerCase();
  if (!q) return undefined;
  return BRAND_CATALOG.find(
    (b) =>
      b.key === q ||
      b.name.toLowerCase() === q ||
      b.domain.toLowerCase() === q ||
      (b.aliases?.some((a) => a === q) ?? false)
  );
}

/**
 * Exact 6 starter subscriptions reflecting the attached visual concept:
 * Notion $12.00 + Google One $2.99 + Spotify $12.99 + Figma $16.00 + Dropbox $11.99 + Netflix $17.99 = $73.96
 */
export const CONCEPT_STARTER_SUBSCRIPTIONS: SubscriptionInput[] = [
  {
    name: 'Notion',
    serviceKey: 'notion',
    domain: 'notion.so',
    category: 'productivity',
    price: 12.0,
    currency: 'USD',
    billingCycle: 'monthly',
    billingDay: 2,
    billingMonth: 1,
    paymentMethod: 'Visa ••4242',
    notes: 'Plan Plus para espacio personal y proyectos',
    color: '#111827',
    status: 'active',
    paidMonths: [],
  },
  {
    name: 'Google One',
    serviceKey: 'google-one',
    domain: 'one.google.com',
    category: 'cloud',
    price: 2.99,
    currency: 'USD',
    billingCycle: 'monthly',
    billingDay: 6,
    billingMonth: 1,
    paymentMethod: 'Mastercard ••8810',
    notes: '200 GB en Google Drive y Fotos',
    color: '#4285F4',
    status: 'active',
    paidMonths: [],
  },
  {
    name: 'Spotify',
    serviceKey: 'spotify',
    domain: 'spotify.com',
    category: 'music',
    price: 12.99,
    currency: 'USD',
    billingCycle: 'monthly',
    billingDay: 18,
    billingMonth: 1,
    paymentMethod: 'Visa ••4242',
    notes: 'Plan Premium Individual',
    color: '#1ED760',
    status: 'active',
    paidMonths: [],
  },
  {
    name: 'Figma',
    serviceKey: 'figma',
    domain: 'figma.com',
    category: 'design',
    price: 16.0,
    currency: 'USD',
    billingCycle: 'monthly',
    billingDay: 21,
    billingMonth: 1,
    paymentMethod: 'Visa ••4242',
    notes: 'Asiento Professional Editor',
    color: '#0F172A',
    status: 'active',
    paidMonths: [],
  },
  {
    name: 'Dropbox',
    serviceKey: 'dropbox',
    domain: 'dropbox.com',
    category: 'cloud',
    price: 11.99,
    currency: 'USD',
    billingCycle: 'monthly',
    billingDay: 24,
    billingMonth: 1,
    paymentMethod: 'Mastercard ••8810',
    notes: 'Plan Plus 2 TB',
    color: '#0061FF',
    status: 'active',
    paidMonths: [],
  },
  {
    name: 'Netflix',
    serviceKey: 'netflix',
    domain: 'netflix.com',
    category: 'entertainment',
    price: 17.99,
    currency: 'USD',
    billingCycle: 'monthly',
    billingDay: 28,
    billingMonth: 1,
    paymentMethod: 'Visa ••4242',
    notes: 'Plan Estándar sin anuncios',
    color: '#E50914',
    status: 'active',
    paidMonths: [],
  },
];

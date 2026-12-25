import type { BillingCycle } from '../types';

export interface BrandPlanOption {
  id: string;
  label: string;
  price: number;
  cycle: BillingCycle;
  popular?: boolean;
}

export interface BrandMeta {
  descEs: string;
  descEn: string;
  plans?: BrandPlanOption[];
}

/**
 * Curated service descriptions & reference plans (USD) for zero-friction,
 * kiosk-style subscription selection. Update periodically from verified sources.
 */
export const BRAND_PLANS_META: Record<string, BrandMeta> = {
  // === Ecosistema destacado ===
  nodyflow: {
    descEs: 'Control, monitoreo y alertas para tus flujos de n8n y Make.',
    descEn: 'Monitoring and smart alerts for your n8n and Make workflows.',
    plans: [
      { id: 'starter', label: 'Starter', price: 9.99, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 19.99, cycle: 'monthly' },
    ],
  },
  winit: {
    descEs: 'App de productividad, metas y progreso diario en Google Play.',
    descEn: 'Productivity, goals, and daily progress tracker on Google Play.',
    plans: [
      { id: 'plus', label: 'Plus', price: 0.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 9.99, cycle: 'yearly' },
    ],
  },

  // === Inteligencia Artificial (globales y chinas) ===
  chatgpt: {
    descEs: 'Asistente de IA generativa para chat, voz, imágenes y código.',
    descEn: 'Generative AI assistant for chat, voice, images, and coding.',
    plans: [
      { id: 'go', label: 'Go', price: 8.0, cycle: 'monthly' },
      { id: 'plus', label: 'Plus', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 25.0, cycle: 'monthly' },
      { id: 'pro', label: 'Pro', price: 200.0, cycle: 'monthly' },
    ],
  },
  claude: {
    descEs: 'IA de Anthropic para redacción avanzada, análisis y programación.',
    descEn: 'Anthropic AI built for deep writing, reasoning, and coding.',
    plans: [
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'pro-yr', label: 'Pro Anual', price: 204.0, cycle: 'yearly' },
      { id: 'max5', label: 'Max 5x', price: 100.0, cycle: 'monthly' },
      { id: 'max20', label: 'Max 20x', price: 200.0, cycle: 'monthly' },
    ],
  },
  gemini: {
    descEs: 'IA de Google con Gemini, NotebookLM, Veo y 2 TB en la nube.',
    descEn: 'Google AI plan with Gemini, NotebookLM, Veo, and cloud storage.',
    plans: [
      { id: 'plus', label: 'AI Plus', price: 9.99, cycle: 'monthly' },
      { id: 'pro', label: 'AI Pro', price: 19.99, cycle: 'monthly', popular: true },
      { id: 'ultra', label: 'AI Ultra', price: 249.99, cycle: 'monthly' },
    ],
  },
  deepseek: {
    descEs: 'Modelos chinos de razonamiento rápido y API de bajo costo.',
    descEn: 'Fast reasoning AI models and cost-effective developer API.',
    plans: [
      { id: 'starter', label: 'API $5', price: 5.0, cycle: 'monthly', popular: true },
      { id: 'dev', label: 'API $15', price: 15.0, cycle: 'monthly' },
      { id: 'scale', label: 'API $50', price: 50.0, cycle: 'monthly' },
    ],
  },
  qwen: {
    descEs: 'Asistente de IA y modelos abiertos creados por Alibaba Cloud.',
    descEn: 'AI assistant and open models built by Alibaba Cloud.',
    plans: [
      { id: 'plus', label: 'Plus', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro / API', price: 25.0, cycle: 'monthly' },
    ],
  },
  kimi: {
    descEs: 'Asistente de IA de Moonshot ideal para documentos muy largos.',
    descEn: 'Moonshot AI assistant built for very long-context reading.',
    plans: [
      { id: 'plus', label: 'Plus', price: 12.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 24.0, cycle: 'monthly' },
    ],
  },
  minimax: {
    descEs: 'Plataforma china de generación de video y audio con IA (Hailuo).',
    descEn: 'AI video and audio generation suite powered by MiniMax Hailuo.',
    plans: [
      { id: 'standard', label: 'Standard', price: 14.99, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 34.99, cycle: 'monthly' },
      { id: 'unlimited', label: 'Unlimited', price: 94.99, cycle: 'monthly' },
    ],
  },
  kling: {
    descEs: 'Generador de video realista con IA desarrollado por Kuaishou.',
    descEn: 'Realistic AI video generator developed by Kuaishou.',
    plans: [
      { id: 'standard', label: 'Standard', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 37.0, cycle: 'monthly' },
      { id: 'premier', label: 'Premier', price: 92.0, cycle: 'monthly' },
    ],
  },
  doubao: {
    descEs: 'Asistente conversacional y multimodal de IA creado por ByteDance.',
    descEn: 'Multimodal conversational AI assistant created by ByteDance.',
    plans: [
      { id: 'plus', label: 'Plus', price: 8.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 16.0, cycle: 'monthly' },
    ],
  },
  glm: {
    descEs: 'Asistente y modelos de razonamiento ChatGLM / Z.ai (Zhipu).',
    descEn: 'ChatGLM and reasoning AI models from Z.ai (Zhipu).',
    plans: [
      { id: 'lite', label: 'Lite', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly' },
    ],
  },
  manus: {
    descEs: 'Agente autónomo de IA que ejecuta tareas complejas paso a paso.',
    descEn: 'Autonomous AI agent that executes multi-step tasks end to end.',
    plans: [
      { id: 'basic', label: 'Basic', price: 19.0, cycle: 'monthly', popular: true },
      { id: 'plus', label: 'Plus', price: 39.0, cycle: 'monthly' },
      { id: 'pro', label: 'Pro', price: 199.0, cycle: 'monthly' },
    ],
  },
  grok: {
    descEs: 'IA de xAI con búsqueda en tiempo real conectada a X.',
    descEn: 'xAI assistant with real-time knowledge connected to X.',
    plans: [
      { id: 'supergrok', label: 'SuperGrok', price: 30.0, cycle: 'monthly', popular: true },
      { id: 'heavy', label: 'Heavy', price: 300.0, cycle: 'monthly' },
    ],
  },
  perplexity: {
    descEs: 'Buscador conversacional con IA y fuentes verificadas al instante.',
    descEn: 'AI answer engine with live cited sources and deep research.',
    plans: [
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'pro-yr', label: 'Pro Anual', price: 200.0, cycle: 'yearly' },
      { id: 'max', label: 'Max', price: 200.0, cycle: 'monthly' },
    ],
  },
  mistral: {
    descEs: 'Asistente europeo de IA rápido y modelos Codestral para dev.',
    descEn: 'Fast European AI assistant with Codestral for developers.',
    plans: [
      { id: 'pro', label: 'Pro', price: 14.99, cycle: 'monthly', popular: true },
      { id: 'team', label: 'Team', price: 24.99, cycle: 'monthly' },
    ],
  },
  cursor: {
    descEs: 'Editor de código con IA para crear y refactorizar apps más rápido.',
    descEn: 'AI-native code editor for building and refactoring faster.',
    plans: [
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'pro-plus', label: 'Pro+', price: 60.0, cycle: 'monthly' },
      { id: 'ultra', label: 'Ultra', price: 200.0, cycle: 'monthly' },
    ],
  },
  windsurf: {
    descEs: 'IDE con agente de programación en contexto creado por Codeium.',
    descEn: 'Agentic code editor built for flow-state software development.',
    plans: [
      { id: 'pro', label: 'Pro', price: 15.0, cycle: 'monthly', popular: true },
      { id: 'teams', label: 'Teams', price: 30.0, cycle: 'monthly' },
    ],
  },
  github: {
    descEs: 'Asistente de código con IA integrado en GitHub y tu editor.',
    descEn: 'AI coding assistant integrated directly inside your editor.',
    plans: [
      { id: 'pro', label: 'Pro', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro-plus', label: 'Pro+', price: 39.0, cycle: 'monthly' },
      { id: 'business', label: 'Business', price: 19.0, cycle: 'monthly' },
    ],
  },
  lovable: {
    descEs: 'Crea aplicaciones web completas describiéndolas en lenguaje natural.',
    descEn: 'Build full-stack web apps using natural language prompts.',
    plans: [
      { id: 'pro', label: 'Pro', price: 25.0, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 50.0, cycle: 'monthly' },
    ],
  },
  bolt: {
    descEs: 'Genera, edita y publica apps web con IA desde el navegador.',
    descEn: 'Prompt, edit, and deploy web apps with AI right in your browser.',
    plans: [
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'teams', label: 'Teams', price: 30.0, cycle: 'monthly' },
    ],
  },
  replit: {
    descEs: 'Entorno en la nube con agente de IA para crear y alojar apps.',
    descEn: 'Cloud coding environment with an AI agent and instant hosting.',
    plans: [
      { id: 'core', label: 'Core', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'teams', label: 'Teams', price: 35.0, cycle: 'monthly' },
    ],
  },
  v0: {
    descEs: 'Generador de interfaces React y UI con IA desarrollado por Vercel.',
    descEn: 'AI interface generator for React and web apps by Vercel.',
    plans: [
      { id: 'premium', label: 'Premium', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'team', label: 'Team', price: 30.0, cycle: 'monthly' },
    ],
  },
  poe: {
    descEs: 'Acceso unificado a decenas de modelos de IA en una sola app.',
    descEn: 'All-in-one chat app with access to top AI models together.',
    plans: [
      { id: 'standard', label: 'Monthly', price: 19.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Annual', price: 199.99, cycle: 'yearly' },
    ],
  },
  openrouter: {
    descEs: 'API unificada para consumir cientos de modelos LLM según uso.',
    descEn: 'Unified API router to access hundreds of LLM models.',
    plans: [
      { id: 'c10', label: '$10 / mes', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'c25', label: '$25 / mes', price: 25.0, cycle: 'monthly' },
      { id: 'c50', label: '$50 / mes', price: 50.0, cycle: 'monthly' },
    ],
  },
  huggingface: {
    descEs: 'Plataforma abierta para modelos, datasets y Spaces de IA.',
    descEn: 'Open platform for AI models, datasets, and hosted Spaces.',
    plans: [
      { id: 'pro', label: 'PRO', price: 9.0, cycle: 'monthly', popular: true },
      { id: 'team', label: 'Team', price: 20.0, cycle: 'monthly' },
    ],
  },
  midjourney: {
    descEs: 'Generador artístico de imágenes de alta calidad con IA.',
    descEn: 'High-craft AI image generator known for rich artistic style.',
    plans: [
      { id: 'basic', label: 'Basic', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'standard', label: 'Standard', price: 30.0, cycle: 'monthly' },
      { id: 'pro', label: 'Pro', price: 60.0, cycle: 'monthly' },
    ],
  },
  flux: {
    descEs: 'Modelos de imagen fotorrealista de Black Forest Labs.',
    descEn: 'Photorealistic AI image generation models by Black Forest Labs.',
    plans: [
      { id: 'starter', label: 'Starter', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 25.0, cycle: 'monthly' },
    ],
  },
  ideogram: {
    descEs: 'Creación de imágenes con IA y tipografía nítida integrada.',
    descEn: 'AI image generator excelling at crisp, legible typography.',
    plans: [
      { id: 'basic', label: 'Basic', price: 8.0, cycle: 'monthly', popular: true },
      { id: 'plus', label: 'Plus', price: 20.0, cycle: 'monthly' },
      { id: 'pro', label: 'Pro', price: 60.0, cycle: 'monthly' },
    ],
  },
  leonardo: {
    descEs: 'Suite creativa para generar imágenes, texturas y assets con IA.',
    descEn: 'Creative AI studio for images, textures, and design assets.',
    plans: [
      { id: 'apprentice', label: 'Apprentice', price: 12.0, cycle: 'monthly', popular: true },
      { id: 'artisan', label: 'Artisan', price: 30.0, cycle: 'monthly' },
      { id: 'maestro', label: 'Maestro', price: 60.0, cycle: 'monthly' },
    ],
  },
  runway: {
    descEs: 'Estudio de generación y edición de video con IA (Gen-3 / Gen-4).',
    descEn: 'AI video generation and creative editing studio.',
    plans: [
      { id: 'standard', label: 'Standard', price: 15.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 35.0, cycle: 'monthly' },
      { id: 'unlimited', label: 'Unlimited', price: 95.0, cycle: 'monthly' },
    ],
  },
  luma: {
    descEs: 'Generación de video cinematográfico y escenas 3D con IA.',
    descEn: 'Cinematic AI video generation and 3D capture platform.',
    plans: [
      { id: 'lite', label: 'Lite', price: 9.99, cycle: 'monthly', popular: true },
      { id: 'plus', label: 'Plus', price: 29.99, cycle: 'monthly' },
      { id: 'unlimited', label: 'Unlimited', price: 94.99, cycle: 'monthly' },
    ],
  },
  pika: {
    descEs: 'Generador de clips y efectos visuales animados con IA.',
    descEn: 'AI platform for turning prompts and images into video clips.',
    plans: [
      { id: 'standard', label: 'Standard', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 35.0, cycle: 'monthly' },
    ],
  },
  heygen: {
    descEs: 'Avatares parlantes y traducción automática de video con IA.',
    descEn: 'AI talking avatars and automatic video translation studio.',
    plans: [
      { id: 'creator', label: 'Creator', price: 29.0, cycle: 'monthly', popular: true },
      { id: 'team', label: 'Team', price: 39.0, cycle: 'monthly' },
    ],
  },
  synthesia: {
    descEs: 'Videos corporativos y formación creados con presentadores IA.',
    descEn: 'Enterprise training videos powered by realistic AI presenters.',
    plans: [
      { id: 'starter', label: 'Starter', price: 29.0, cycle: 'monthly', popular: true },
      { id: 'creator', label: 'Creator', price: 89.0, cycle: 'monthly' },
    ],
  },
  elevenlabs: {
    descEs: 'Síntesis y clonación de voz ultrarrealista en varios idiomas.',
    descEn: 'Ultra-realistic AI voice generation, dubbing, and cloning.',
    plans: [
      { id: 'starter', label: 'Starter', price: 5.0, cycle: 'monthly', popular: true },
      { id: 'creator', label: 'Creator', price: 22.0, cycle: 'monthly' },
      { id: 'pro', label: 'Pro', price: 99.0, cycle: 'monthly' },
    ],
  },
  'fish-audio': {
    descEs: 'Voces naturales y doblaje con IA rápidos y accesibles.',
    descEn: 'Natural AI text-to-speech and fast voice cloning platform.',
    plans: [
      { id: 'plus', label: 'Plus', price: 9.99, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 29.99, cycle: 'monthly' },
    ],
  },
  suno: {
    descEs: 'Crea canciones completas con letra, voz e instrumentos con IA.',
    descEn: 'Generate full original songs with vocals and instruments.',
    plans: [
      { id: 'pro', label: 'Pro', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'premier', label: 'Premier', price: 30.0, cycle: 'monthly' },
    ],
  },
  udio: {
    descEs: 'Estudio musical con IA para componer y remixear pistas.',
    descEn: 'AI music studio for composing and remixing full tracks.',
    plans: [
      { id: 'standard', label: 'Standard', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 30.0, cycle: 'monthly' },
    ],
  },
  gamma: {
    descEs: 'Presentaciones, documentos y webs generados en segundos con IA.',
    descEn: 'Create polished presentations, docs, and decks in seconds.',
    plans: [
      { id: 'plus', label: 'Plus', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly' },
    ],
  },
  'character-ai': {
    descEs: 'Conversa y crea personajes interactivos impulsados por IA.',
    descEn: 'Chat with and create interactive AI-powered characters.',
    plans: [
      { id: 'plus', label: 'c.ai+', price: 9.99, cycle: 'monthly', popular: true },
    ],
  },

  // === Streaming y Entretenimiento ===
  netflix: {
    descEs: 'Películas, series, documentales y juegos en streaming.',
    descEn: 'Movies, series, documentaries, and games on demand.',
    plans: [
      { id: 'ads', label: 'Con anuncios', price: 7.99, cycle: 'monthly' },
      { id: 'standard', label: 'Estándar', price: 17.99, cycle: 'monthly', popular: true },
      { id: 'premium', label: 'Premium 4K', price: 24.99, cycle: 'monthly' },
    ],
  },
  disney: {
    descEs: 'Catálogo de Disney, Pixar, Marvel, Star Wars y National Geographic.',
    descEn: 'Streaming home for Disney, Pixar, Marvel, and Star Wars.',
    plans: [
      { id: 'basic', label: 'Con anuncios', price: 9.99, cycle: 'monthly' },
      { id: 'premium', label: 'Premium', price: 15.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 159.99, cycle: 'yearly' },
    ],
  },
  max: {
    descEs: 'Series de HBO, cine de Warner Bros y estrenos exclusivos.',
    descEn: 'HBO originals, Warner Bros movies, and exclusive series.',
    plans: [
      { id: 'ads', label: 'Con anuncios', price: 9.99, cycle: 'monthly' },
      { id: 'adfree', label: 'Sin anuncios', price: 16.99, cycle: 'monthly', popular: true },
      { id: 'ultimate', label: 'Ultimate 4K', price: 20.99, cycle: 'monthly' },
    ],
  },
  prime: {
    descEs: 'Envíos rápidos en Amazon más Prime Video, Music y Gaming.',
    descEn: 'Fast Amazon delivery plus Prime Video, Music, and Gaming.',
    plans: [
      { id: 'monthly', label: 'Mensual', price: 14.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 139.0, cycle: 'yearly' },
      { id: 'video', label: 'Solo Video', price: 8.99, cycle: 'monthly' },
    ],
  },
  youtube: {
    descEs: 'Videos y YouTube Music sin anuncios y reproducción en segundo plano.',
    descEn: 'Ad-free videos, background play, and YouTube Music included.',
    plans: [
      { id: 'student', label: 'Estudiante', price: 7.99, cycle: 'monthly' },
      { id: 'individual', label: 'Individual', price: 13.99, cycle: 'monthly', popular: true },
      { id: 'family', label: 'Familiar', price: 22.99, cycle: 'monthly' },
    ],
  },
  'apple-tv': {
    descEs: 'Series y películas originales Apple Originals en 4K HDR.',
    descEn: 'Award-winning Apple Original series and films in 4K HDR.',
    plans: [
      { id: 'monthly', label: 'Mensual', price: 9.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 99.0, cycle: 'yearly' },
    ],
  },
  paramount: {
    descEs: 'Cine, series de Paramount y deportes en vivo.',
    descEn: 'Paramount movies, hit series, and live sports streaming.',
    plans: [
      { id: 'essential', label: 'Essential', price: 7.99, cycle: 'monthly', popular: true },
      { id: 'showtime', label: 'Con Showtime', price: 12.99, cycle: 'monthly' },
    ],
  },
  crunchyroll: {
    descEs: 'El mayor catálogo de anime en simulcast sin anuncios.',
    descEn: 'Largest anime library with ad-free simulcast streaming.',
    plans: [
      { id: 'fan', label: 'Fan', price: 7.99, cycle: 'monthly', popular: true },
      { id: 'mega', label: 'Mega Fan', price: 11.99, cycle: 'monthly' },
    ],
  },
  vix: {
    descEs: 'Novelas, cine en español y fútbol en vivo.',
    descEn: 'Spanish-language series, movies, and live soccer.',
    plans: [
      { id: 'monthly', label: 'Premium', price: 6.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 49.99, cycle: 'yearly' },
    ],
  },
  twitch: {
    descEs: 'Visualización sin anuncios en todo Twitch y emotes extra.',
    descEn: 'Site-wide ad-free viewing across Twitch with bonus perks.',
    plans: [
      { id: 'turbo', label: 'Turbo', price: 11.99, cycle: 'monthly', popular: true },
    ],
  },
  playstation: {
    descEs: 'Multijugador online, juegos mensuales y catálogo PS Plus.',
    descEn: 'Online multiplayer, monthly games, and PS Plus catalog.',
    plans: [
      { id: 'essential', label: 'Essential', price: 9.99, cycle: 'monthly', popular: true },
      { id: 'extra', label: 'Extra', price: 14.99, cycle: 'monthly' },
      { id: 'premium', label: 'Premium', price: 17.99, cycle: 'monthly' },
    ],
  },
  xbox: {
    descEs: 'Cientos de juegos para consola, PC y nube en un solo plan.',
    descEn: 'Hundreds of games across console, PC, and cloud gaming.',
    plans: [
      { id: 'core', label: 'Core', price: 9.99, cycle: 'monthly' },
      { id: 'pc', label: 'PC', price: 11.99, cycle: 'monthly' },
      { id: 'ultimate', label: 'Ultimate', price: 19.99, cycle: 'monthly', popular: true },
    ],
  },
  nintendo: {
    descEs: 'Juego en línea en Switch, guardado en nube y clásicos retro.',
    descEn: 'Online play on Switch, cloud saves, and classic libraries.',
    plans: [
      { id: 'individual', label: 'Individual', price: 3.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 19.99, cycle: 'yearly' },
      { id: 'expansion', label: 'Expansión', price: 49.99, cycle: 'yearly' },
    ],
  },

  // === Música y Audio ===
  spotify: {
    descEs: 'Música, pódcasts y audiolibros sin anuncios y sin conexión.',
    descEn: 'Ad-free music, podcasts, and offline listening everywhere.',
    plans: [
      { id: 'student', label: 'Estudiante', price: 5.99, cycle: 'monthly' },
      { id: 'individual', label: 'Individual', price: 11.99, cycle: 'monthly', popular: true },
      { id: 'duo', label: 'Duo', price: 16.99, cycle: 'monthly' },
      { id: 'family', label: 'Familiar', price: 19.99, cycle: 'monthly' },
    ],
  },
  'apple-music': {
    descEs: 'Catálogo de música en audio espacial y sin pérdida (Lossless).',
    descEn: 'Spatial and lossless music streaming across Apple devices.',
    plans: [
      { id: 'individual', label: 'Individual', price: 10.99, cycle: 'monthly', popular: true },
      { id: 'family', label: 'Familiar', price: 16.99, cycle: 'monthly' },
    ],
  },
  tidal: {
    descEs: 'Streaming de música en alta fidelidad pensado para audiófilos.',
    descEn: 'Hi-res music streaming built for audiophiles and creators.',
    plans: [
      { id: 'individual', label: 'Individual', price: 10.99, cycle: 'monthly', popular: true },
      { id: 'family', label: 'Familiar', price: 16.99, cycle: 'monthly' },
    ],
  },
  deezer: {
    descEs: 'Música en alta calidad con recomendaciones Flow personalizadas.',
    descEn: 'High-quality music streaming with personalized Flow mixes.',
    plans: [
      { id: 'premium', label: 'Premium', price: 11.99, cycle: 'monthly', popular: true },
      { id: 'family', label: 'Familiar', price: 19.99, cycle: 'monthly' },
    ],
  },
  audible: {
    descEs: 'Audiolibros, pódcasts exclusivos y créditos mensuales de Amazon.',
    descEn: 'Audiobooks, originals, and monthly credits by Amazon.',
    plans: [
      { id: 'plus', label: 'Plus', price: 7.95, cycle: 'monthly' },
      { id: 'premium', label: 'Premium Plus', price: 14.95, cycle: 'monthly', popular: true },
    ],
  },

  // === Automatización & CRM ===
  n8n: {
    descEs: 'Automatización visual de flujos e integraciones con nodos e IA.',
    descEn: 'Visual workflow automation with custom nodes and AI steps.',
    plans: [
      { id: 'starter', label: 'Starter', price: 24.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 60.0, cycle: 'monthly' },
    ],
  },
  make: {
    descEs: 'Conecta apps y automatiza escenarios sin programar.',
    descEn: 'Visual no-code platform for automating multi-app workflows.',
    plans: [
      { id: 'core', label: 'Core', price: 9.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 16.0, cycle: 'monthly' },
      { id: 'teams', label: 'Teams', price: 29.0, cycle: 'monthly' },
    ],
  },
  zapier: {
    descEs: 'Automatiza tareas conectando miles de apps con Zaps.',
    descEn: 'Automate everyday tasks across thousands of apps with Zaps.',
    plans: [
      { id: 'pro', label: 'Professional', price: 19.99, cycle: 'monthly', popular: true },
      { id: 'team', label: 'Team', price: 69.0, cycle: 'monthly' },
    ],
  },
  ifttt: {
    descEs: 'Automatizaciones sencillas para apps, móvil y hogar inteligente.',
    descEn: 'Simple applets connecting apps, phones, and smart home.',
    plans: [
      { id: 'pro', label: 'Pro', price: 3.49, cycle: 'monthly', popular: true },
      { id: 'pro-plus', label: 'Pro+', price: 14.99, cycle: 'monthly' },
    ],
  },
  airtable: {
    descEs: 'Bases de datos visuales tipo hoja de cálculo para equipos.',
    descEn: 'Visual relational databases and workflow apps for teams.',
    plans: [
      { id: 'team', label: 'Team', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 45.0, cycle: 'monthly' },
    ],
  },
  pabbly: {
    descEs: 'Automatización de webhooks e integraciones sin límites por tarea.',
    descEn: 'Affordable webhook and app workflow automation suite.',
    plans: [
      { id: 'standard', label: 'Standard', price: 16.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 33.0, cycle: 'monthly' },
    ],
  },
  pipedream: {
    descEs: 'Flujos de integración para desarrolladores con código y APIs.',
    descEn: 'Developer-first workflow automation with code and APIs.',
    plans: [
      { id: 'basic', label: 'Basic', price: 29.0, cycle: 'monthly', popular: true },
      { id: 'advanced', label: 'Advanced', price: 69.0, cycle: 'monthly' },
    ],
  },
  activepieces: {
    descEs: 'Automatización open-source moderna para negocios y equipos.',
    descEn: 'Open-source no-code workflow automation for modern teams.',
    plans: [
      { id: 'pro', label: 'Pro', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'team', label: 'Team', price: 25.0, cycle: 'monthly' },
    ],
  },
  hubspot: {
    descEs: 'CRM de ventas, marketing y atención al cliente en un solo lugar.',
    descEn: 'All-in-one CRM for sales pipelines, marketing, and support.',
    plans: [
      { id: 'starter', label: 'Starter', price: 20.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro Suite', price: 100.0, cycle: 'monthly' },
    ],
  },
  salesforce: {
    descEs: 'CRM empresarial líder para gestión comercial y automatización.',
    descEn: 'Enterprise CRM platform for sales and customer operations.',
    plans: [
      { id: 'starter', label: 'Starter', price: 25.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro Suite', price: 100.0, cycle: 'monthly' },
    ],
  },
  pipedrive: {
    descEs: 'CRM visual enfocado en embudos y cierre rápido de ventas.',
    descEn: 'Visual sales CRM built to track deals and close faster.',
    plans: [
      { id: 'essential', label: 'Essential', price: 14.0, cycle: 'monthly', popular: true },
      { id: 'advanced', label: 'Advanced', price: 29.0, cycle: 'monthly' },
    ],
  },
  zoho: {
    descEs: 'CRM completo y económico integrado con la suite Zoho.',
    descEn: 'Flexible CRM integrated with the broader Zoho business suite.',
    plans: [
      { id: 'standard', label: 'Standard', price: 14.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Professional', price: 23.0, cycle: 'monthly' },
    ],
  },
  monday: {
    descEs: 'Tableros visuales para gestionar ventas, proyectos y equipos.',
    descEn: 'Visual work OS for managing sales pipelines and projects.',
    plans: [
      { id: 'basic', label: 'Basic', price: 12.0, cycle: 'monthly', popular: true },
      { id: 'standard', label: 'Standard', price: 17.0, cycle: 'monthly' },
    ],
  },
  kommo: {
    descEs: 'CRM de mensajería para vender por WhatsApp, Instagram y chat.',
    descEn: 'Messenger-based CRM for closing leads on WhatsApp & chat.',
    plans: [
      { id: 'base', label: 'Base', price: 15.0, cycle: 'monthly', popular: true },
      { id: 'advanced', label: 'Advanced', price: 25.0, cycle: 'monthly' },
    ],
  },
  gohighlevel: {
    descEs: 'Plataforma todo en uno para agencias: CRM, embudos y campañas.',
    descEn: 'All-in-one agency platform for CRM, funnels, and automation.',
    plans: [
      { id: 'starter', label: 'Starter', price: 97.0, cycle: 'monthly', popular: true },
      { id: 'unlimited', label: 'Unlimited', price: 297.0, cycle: 'monthly' },
    ],
  },
  brevo: {
    descEs: 'Email marketing, SMS transaccional y CRM sencillo.',
    descEn: 'Email marketing, transactional SMS, and lightweight CRM.',
    plans: [
      { id: 'starter', label: 'Starter', price: 9.0, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 18.0, cycle: 'monthly' },
    ],
  },
  mailchimp: {
    descEs: 'Newsletters, campañas de correo y automatización comercial.',
    descEn: 'Email newsletters, marketing automation, and audience tools.',
    plans: [
      { id: 'essentials', label: 'Essentials', price: 13.0, cycle: 'monthly', popular: true },
      { id: 'standard', label: 'Standard', price: 20.0, cycle: 'monthly' },
    ],
  },

  // === Productividad ===
  notion: {
    descEs: 'Espacio todo en uno para notas, wikis, tareas y proyectos.',
    descEn: 'All-in-one workspace for notes, docs, wikis, and projects.',
    plans: [
      { id: 'plus', label: 'Plus', price: 12.0, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 18.0, cycle: 'monthly' },
    ],
  },
  slack: {
    descEs: 'Mensajería por canales y colaboración rápida para equipos.',
    descEn: 'Channel-based messaging and collaboration hub for teams.',
    plans: [
      { id: 'pro', label: 'Pro', price: 8.75, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business+', price: 15.0, cycle: 'monthly' },
    ],
  },
  linear: {
    descEs: 'Gestión moderna y ultrarrápida de incidencias y roadmaps.',
    descEn: 'Fast, streamlined issue tracking and roadmap tool for teams.',
    plans: [
      { id: 'basic', label: 'Basic', price: 8.0, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 14.0, cycle: 'monthly' },
    ],
  },
  zoom: {
    descEs: 'Videollamadas HD, grabaciones y reuniones sin límite de tiempo.',
    descEn: 'HD video meetings, cloud recordings, and team webinars.',
    plans: [
      { id: 'pro', label: 'Pro', price: 15.99, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 21.99, cycle: 'monthly' },
    ],
  },
  microsoft: {
    descEs: 'Word, Excel, PowerPoint, Outlook y 1 TB en OneDrive.',
    descEn: 'Word, Excel, PowerPoint, Outlook, and 1 TB on OneDrive.',
    plans: [
      { id: 'personal', label: 'Personal', price: 9.99, cycle: 'monthly', popular: true },
      { id: 'family', label: 'Family', price: 12.99, cycle: 'monthly' },
    ],
  },
  linkedin: {
    descEs: 'Herramientas avanzadas de empleo, InMail y prospección.',
    descEn: 'Career insights, InMail credits, and networking upgrades.',
    plans: [
      { id: 'career', label: 'Career', price: 29.99, cycle: 'monthly', popular: true },
      { id: 'business', label: 'Business', price: 59.99, cycle: 'monthly' },
    ],
  },
  todoist: {
    descEs: 'Gestor minimalista de tareas, recordatorios y hábitos.',
    descEn: 'Clean task manager with reminders, filters, and calendars.',
    plans: [
      { id: 'pro', label: 'Pro', price: 5.0, cycle: 'monthly', popular: true },
      { id: 'pro-yr', label: 'Pro Anual', price: 48.0, cycle: 'yearly' },
    ],
  },
  obsidian: {
    descEs: 'Sincronización cifrada para tu bóveda de notas en Markdown.',
    descEn: 'End-to-end encrypted sync for your local Markdown vault.',
    plans: [
      { id: 'sync', label: 'Sync', price: 5.0, cycle: 'monthly', popular: true },
      { id: 'publish', label: 'Publish', price: 10.0, cycle: 'monthly' },
    ],
  },
  grammarly: {
    descEs: 'Asistente de escritura y corrección de tono en tiempo real.',
    descEn: 'Real-time writing, grammar, and tone assistant everywhere.',
    plans: [
      { id: 'pro', label: 'Pro', price: 12.0, cycle: 'monthly', popular: true },
    ],
  },

  // === Diseño ===
  figma: {
    descEs: 'Diseño colaborativo de interfaces, prototipos y sistemas UI.',
    descEn: 'Collaborative interface design, prototyping, and dev handoff.',
    plans: [
      { id: 'pro', label: 'Professional', price: 16.0, cycle: 'monthly', popular: true },
      { id: 'org', label: 'Organization', price: 45.0, cycle: 'monthly' },
    ],
  },
  adobe: {
    descEs: 'Suite creativa con Photoshop, Illustrator, Premiere y más.',
    descEn: 'Creative suite including Photoshop, Illustrator, and Premiere.',
    plans: [
      { id: 'photo', label: 'Fotografía', price: 19.99, cycle: 'monthly' },
      { id: 'all', label: 'All Apps', price: 59.99, cycle: 'monthly', popular: true },
    ],
  },
  canva: {
    descEs: 'Diseño gráfico rápido con plantillas, fuentes y herramientas IA.',
    descEn: 'Fast graphic design with templates, brand kits, and AI tools.',
    plans: [
      { id: 'pro', label: 'Pro Mensual', price: 15.0, cycle: 'monthly', popular: true },
      { id: 'pro-yr', label: 'Pro Anual', price: 120.0, cycle: 'yearly' },
    ],
  },
  framer: {
    descEs: 'Diseña y publica sitios web interactivos con animaciones.',
    descEn: 'Design and publish responsive, animated sites effortlessly.',
    plans: [
      { id: 'mini', label: 'Mini', price: 10.0, cycle: 'monthly', popular: true },
      { id: 'basic', label: 'Basic', price: 20.0, cycle: 'monthly' },
      { id: 'pro', label: 'Pro', price: 40.0, cycle: 'monthly' },
    ],
  },
  webflow: {
    descEs: 'Constructor web visual con CMS profesional y hosting incluido.',
    descEn: 'Visual web builder with professional CMS and managed hosting.',
    plans: [
      { id: 'basic', label: 'Basic', price: 14.0, cycle: 'monthly', popular: true },
      { id: 'cms', label: 'CMS', price: 23.0, cycle: 'monthly' },
    ],
  },

  // === Nube y Dev ===
  'google-one': {
    descEs: 'Almacenamiento extra en Google Drive, Gmail y Google Fotos.',
    descEn: 'Extra cloud storage for Google Drive, Gmail, and Photos.',
    plans: [
      { id: '100gb', label: '100 GB', price: 1.99, cycle: 'monthly' },
      { id: '200gb', label: '200 GB', price: 2.99, cycle: 'monthly', popular: true },
      { id: '2tb', label: '2 TB', price: 9.99, cycle: 'monthly' },
    ],
  },
  dropbox: {
    descEs: 'Sincronización, respaldo y envío seguro de archivos en la nube.',
    descEn: 'Cloud file sync, backup, and easy large-file sharing.',
    plans: [
      { id: 'plus', label: 'Plus 2 TB', price: 11.99, cycle: 'monthly', popular: true },
      { id: 'essentials', label: 'Essentials', price: 22.0, cycle: 'monthly' },
    ],
  },
  icloud: {
    descEs: 'Respaldo cifrado de fotos, archivos y dispositivos Apple.',
    descEn: 'Private cloud backup for Apple photos, files, and devices.',
    plans: [
      { id: '50gb', label: '50 GB', price: 0.99, cycle: 'monthly' },
      { id: '200gb', label: '200 GB', price: 2.99, cycle: 'monthly', popular: true },
      { id: '2tb', label: '2 TB', price: 9.99, cycle: 'monthly' },
    ],
  },
  supabase: {
    descEs: 'Base de datos Postgres, auth y storage en la nube para apps.',
    descEn: 'Managed Postgres database, auth, and storage for apps.',
    plans: [
      { id: 'pro', label: 'Pro', price: 25.0, cycle: 'monthly', popular: true },
    ],
  },
  vercel: {
    descEs: 'Despliegue rápido y hosting global para sitios y apps web.',
    descEn: 'Fast global deployments and hosting for modern web apps.',
    plans: [
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly', popular: true },
    ],
  },
  railway: {
    descEs: 'Hosting sencillo para backends, bases de datos y contenedores.',
    descEn: 'Simple cloud hosting for APIs, databases, and containers.',
    plans: [
      { id: 'hobby', label: 'Hobby', price: 5.0, cycle: 'monthly', popular: true },
      { id: 'pro', label: 'Pro', price: 20.0, cycle: 'monthly' },
    ],
  },

  // === Utilidades, Salud y Otros ===
  '1password': {
    descEs: 'Gestor cifrado de contraseñas, llaves de acceso y tarjetas.',
    descEn: 'Encrypted password, passkey, and secure vault manager.',
    plans: [
      { id: 'individual', label: 'Individual', price: 2.99, cycle: 'monthly', popular: true },
      { id: 'families', label: 'Familias', price: 4.99, cycle: 'monthly' },
    ],
  },
  nordvpn: {
    descEs: 'VPN rápida y privada para proteger tu conexión en todo lugar.',
    descEn: 'Fast, private VPN protecting your connection everywhere.',
    plans: [
      { id: 'basic', label: 'Básico', price: 4.99, cycle: 'monthly', popular: true },
      { id: 'plus', label: 'Plus', price: 5.99, cycle: 'monthly' },
    ],
  },
  'proton-vpn': {
    descEs: 'VPN suiza enfocada en máxima privacidad y código abierto.',
    descEn: 'Swiss open-source VPN focused on strict privacy.',
    plans: [
      { id: 'plus', label: 'VPN Plus', price: 9.99, cycle: 'monthly', popular: true },
      { id: 'unlimited', label: 'Unlimited', price: 12.99, cycle: 'monthly' },
    ],
  },
  'x-premium': {
    descEs: 'Verificación, menos anuncios y acceso ampliado a funciones de X.',
    descEn: 'Verification, fewer ads, and creator tools on X.',
    plans: [
      { id: 'basic', label: 'Basic', price: 3.0, cycle: 'monthly' },
      { id: 'premium', label: 'Premium', price: 8.0, cycle: 'monthly', popular: true },
      { id: 'plus', label: 'Premium+', price: 40.0, cycle: 'monthly' },
    ],
  },
  duolingo: {
    descEs: 'Aprendizaje diario de idiomas sin anuncios ni límite de vidas.',
    descEn: 'Ad-free language lessons with unlimited hearts and practice.',
    plans: [
      { id: 'super', label: 'Super', price: 6.99, cycle: 'monthly', popular: true },
      { id: 'max', label: 'Max AI', price: 29.99, cycle: 'monthly' },
    ],
  },
  strava: {
    descEs: 'Seguimiento GPS de rutas, entrenamientos y análisis deportivo.',
    descEn: 'GPS tracking, routes, and training analytics for athletes.',
    plans: [
      { id: 'monthly', label: 'Mensual', price: 11.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 79.99, cycle: 'yearly' },
    ],
  },
  headspace: {
    descEs: 'Meditación guiada, sueño reparador y bienestar diario.',
    descEn: 'Guided meditation, sleep casts, and daily mindfulness.',
    plans: [
      { id: 'monthly', label: 'Mensual', price: 12.99, cycle: 'monthly', popular: true },
      { id: 'annual', label: 'Anual', price: 69.99, cycle: 'yearly' },
    ],
  },
};

export function getBrandDescription(
  serviceKey: string,
  lang: string,
  fallbackTagline?: string
): string {
  const key = serviceKey.trim().toLowerCase();
  const meta = BRAND_PLANS_META[key];
  if (meta) {
    return lang === 'es' ? meta.descEs : meta.descEn;
  }
  return fallbackTagline?.trim() || '';
}

export function getBrandPlans(serviceKey: string): BrandPlanOption[] {
  const key = serviceKey.trim().toLowerCase();
  return BRAND_PLANS_META[key]?.plans ?? [];
}

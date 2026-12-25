import type { LanguageCode } from './translations';
import type { PartnerOffer } from '../types';

interface LocalizedOfferCopy {
  name?: string;
  tagline: string;
  benefit: string;
  ctaLabel: string;
}

type OfferTranslations = Record<LanguageCode, LocalizedOfferCopy>;

const DEFAULT_OFFER_COPY: Record<string, OfferTranslations> = {
  'eco-nodyflow': {
    en: {
      tagline: 'Monitor runs, errors, and usage across your n8n and Make workflows.',
      benefit: 'Available on Google Play · $9.99/mo',
      ctaLabel: 'View on Google Play',
    },
    es: {
      tagline: 'Supervisa ejecuciones, errores y consumo de tus flujos en n8n y Make.',
      benefit: 'Disponible en Google Play · $9.99/mes',
      ctaLabel: 'Ver en Google Play',
    },
    pt: {
      tagline: 'Acompanhe execuções, erros e uso dos seus fluxos no n8n e Make.',
      benefit: 'Disponível no Google Play · $9.99/mês',
      ctaLabel: 'Ver no Google Play',
    },
    fr: {
      tagline: 'Surveillez les exécutions, erreurs et quotas de vos flux n8n et Make.',
      benefit: 'Disponible sur Google Play · $9.99/mois',
      ctaLabel: 'Voir sur Google Play',
    },
    de: {
      tagline: 'Überwache Läufe, Fehler und Verbrauch deiner n8n- und Make-Workflows.',
      benefit: 'Auf Google Play · $9.99/Mo',
      ctaLabel: 'Bei Google Play',
    },
    ja: {
      tagline: 'n8nやMakeのワークフロー実行状況・エラー・利用量を監視できます。',
      benefit: 'Google Playで配信中 · $9.99/月',
      ctaLabel: 'Google Playで見る',
    },
    ko: {
      tagline: 'n8n 및 Make 워크플로 실행, 오류, 사용량을 실시간 모니터링하세요.',
      benefit: 'Google Play 이용 가능 · $9.99/월',
      ctaLabel: 'Google Play에서 보기',
    },
    it: {
      tagline: 'Monitora esecuzioni, errori e consumo dei tuoi flussi n8n e Make.',
      benefit: 'Disponibile su Google Play · $9.99/mese',
      ctaLabel: 'Vedi su Google Play',
    },
    ar: {
      tagline: 'راقب تنفيذ المهام والأخطاء والاستهلاك في تدفقات n8n و Make.',
      benefit: 'متوفر على Google Play · $9.99/شهر',
      ctaLabel: 'عرض في Google Play',
    },
  },
  'eco-winit': {
    en: {
      tagline: 'WinIt - Code Center: organize your codes, goals, and daily shortcuts.',
      benefit: 'Available on Google Play · $0.99/mo',
      ctaLabel: 'View on Google Play',
    },
    es: {
      tagline: 'WinIt - Code Center: organiza tus códigos, metas y accesos diarios.',
      benefit: 'Disponible en Google Play · $0.99/mes',
      ctaLabel: 'Ver en Google Play',
    },
    pt: {
      tagline: 'WinIt - Code Center: organize seus códigos, metas e acessos diários.',
      benefit: 'Disponível no Google Play · $0.99/mês',
      ctaLabel: 'Ver no Google Play',
    },
    fr: {
      tagline: 'WinIt - Code Center : organisez vos codes, objectifs et accès quotidiens.',
      benefit: 'Disponible sur Google Play · $0.99/mois',
      ctaLabel: 'Voir sur Google Play',
    },
    de: {
      tagline: 'WinIt - Code Center: verwalte deine Codes, Ziele und täglichen Zugriffe.',
      benefit: 'Auf Google Play · $0.99/Mo',
      ctaLabel: 'Bei Google Play',
    },
    ja: {
      tagline: 'WinIt - Code Center: コード・目標・日々のアクセスを整理できます。',
      benefit: 'Google Playで配信中 · $0.99/月',
      ctaLabel: 'Google Playで見る',
    },
    ko: {
      tagline: 'WinIt - Code Center: 코드, 목표, 일상 바로가기를 깔끔하게 정리하세요.',
      benefit: 'Google Play 이용 가능 · $0.99/월',
      ctaLabel: 'Google Play에서 보기',
    },
    it: {
      tagline: 'WinIt - Code Center: organizza codici, obiettivi e accessi quotidiani.',
      benefit: 'Disponibile su Google Play · $0.99/mese',
      ctaLabel: 'Vedi su Google Play',
    },
    ar: {
      tagline: 'WinIt - Code Center: نظم رموزك وأهدافك ووصولك اليومي.',
      benefit: 'متوفر على Google Play · $0.99/شهر',
      ctaLabel: 'عرض في Google Play',
    },
  },
  'aff-revolut': {
    en: {
      name: 'Revolut Virtual Cards',
      tagline: 'Create monthly-limit or disposable virtual cards to prevent surprise charges.',
      benefit: 'Virtual card with no annual fee',
      ctaLabel: 'View virtual card',
    },
    es: {
      name: 'Revolut Tarjetas Virtuales',
      tagline: 'Crea tarjetas virtuales con límite mensual o desechables para evitar cobros sorpresa.',
      benefit: 'Tarjeta virtual sin cuota anual',
      ctaLabel: 'Ver tarjeta virtual',
    },
    pt: {
      name: 'Revolut Cartões Virtuais',
      tagline: 'Crie cartões virtuais com limite mensal ou descartáveis para evitar cobranças surpresa.',
      benefit: 'Cartão virtual sem anuidade',
      ctaLabel: 'Ver cartão virtual',
    },
    fr: {
      name: 'Revolut Cartes Virtuelles',
      tagline: 'Créez des cartes virtuelles limitées ou éphémères pour éviter les frais imprévus.',
      benefit: 'Carte virtuelle sans frais annuels',
      ctaLabel: 'Voir la carte',
    },
    de: {
      name: 'Revolut Virtuelle Karten',
      tagline: 'Erstelle virtuelle Karten mit Monatslimit oder Einwegkarten gegen unerwartete Abbuchungen.',
      benefit: 'Virtuelle Karte ohne Jahresgebühr',
      ctaLabel: 'Karte ansehen',
    },
    ja: {
      name: 'Revolut バーチャルカード',
      tagline: '月上限や使い捨てのバーチャルカードで予期せぬ請求を防げます。',
      benefit: '年会費無料のバーチャルカード',
      ctaLabel: '詳細を見る',
    },
    ko: {
      name: 'Revolut 가상 카드',
      tagline: '월 한도 또는 일회용 가상 카드로 예상치 못한 결제를 방지하세요.',
      benefit: '연회비 없는 가상 카드',
      ctaLabel: '카드 보기',
    },
    it: {
      name: 'Revolut Carte Virtuali',
      tagline: 'Crea carte virtuali con limite mensile o usa e getta per evitare addebiti imprevisti.',
      benefit: 'Carta virtuale senza canone annuo',
      ctaLabel: 'Vedi carta virtuale',
    },
    ar: {
      name: 'بطاقات Revolut الافتراضية',
      tagline: 'أنشئ بطاقات افتراضية بحد شهري أو مؤقتة لتجنب الخصومات المفاجئة.',
      benefit: 'بطاقة افتراضية بدون رسوم سنوية',
      ctaLabel: 'عرض البطاقة',
    },
  },
  'aff-wise': {
    en: {
      name: 'Wise Multi-Currency',
      tagline: 'Pay subscriptions in USD or EUR at the real exchange rate with no hidden bank markups.',
      benefit: 'Save on currency conversion fees',
      ctaLabel: 'Explore Wise',
    },
    es: {
      name: 'Wise Multidivisa',
      tagline: 'Paga suscripciones en USD o EUR con tipo de cambio real y sin recargos ocultos de banco.',
      benefit: 'Ahorra en comisiones por divisa',
      ctaLabel: 'Conocer Wise',
    },
    pt: {
      name: 'Wise Multimoeda',
      tagline: 'Pague assinaturas em USD ou EUR com câmbio real e sem taxas ocultas de bancos.',
      benefit: 'Economize em taxas de câmbio',
      ctaLabel: 'Conhecer a Wise',
    },
    fr: {
      name: 'Wise Multi-devises',
      tagline: 'Payez vos abonnements en USD ou EUR au taux réel sans frais bancaires cachés.',
      benefit: 'Économisez sur les frais de change',
      ctaLabel: 'Découvrir Wise',
    },
    de: {
      name: 'Wise Multi-Währung',
      tagline: 'Zahle Abos in USD oder EUR zum echten Wechselkurs ohne versteckte Bankgebühren.',
      benefit: 'Bei Wechselgebühren sparen',
      ctaLabel: 'Wise ansehen',
    },
    ja: {
      name: 'Wise マルチカレンシー',
      tagline: '隠れた手数料なしのリアルレートでUSDやEURのサブスクを支払えます。',
      benefit: '為替手数料を節約',
      ctaLabel: 'Wiseを見る',
    },
    ko: {
      name: 'Wise 멀티커런시',
      tagline: '숨겨진 은행 수수료 없이 실제 환율로 USD·EUR 구독을 결제하세요.',
      benefit: '환전 수수료 절약',
      ctaLabel: 'Wise 알아보기',
    },
    it: {
      name: 'Wise Multi-valuta',
      tagline: 'Paga abbonamenti in USD o EUR al tasso di cambio reale senza commissioni nascoste.',
      benefit: 'Risparmia sulle commissioni valuta',
      ctaLabel: 'Scopri Wise',
    },
    ar: {
      name: 'Wise متعدد العملات',
      tagline: 'ادفع الاشتراكات بالدولار أو اليورو بسعر الصرف الحقيقي دون رسوم مخفية.',
      benefit: 'وفر في رسوم تحويل العملات',
      ctaLabel: 'استكشف Wise',
    },
  },
  'aff-make': {
    en: {
      tagline: 'Visual automation that often costs less than Zapier at higher volumes.',
      benefit: 'Free plan + annual savings',
      ctaLabel: 'View Make offer',
    },
    es: {
      tagline: 'Automatización visual potente que suele costar menos que Zapier en alto volumen.',
      benefit: 'Plan gratis + ahorro en plan anual',
      ctaLabel: 'Ver oferta en Make',
    },
    pt: {
      tagline: 'Automação visual poderosa que costuma custar menos que o Zapier em alto volume.',
      benefit: 'Plano grátis + economia no anual',
      ctaLabel: 'Ver oferta no Make',
    },
    fr: {
      tagline: 'Automatisation visuelle puissante souvent moins chère que Zapier à grand volume.',
      benefit: 'Offre gratuite + remise annuelle',
      ctaLabel: 'Voir Make',
    },
    de: {
      tagline: 'Visuelle Automation, die bei höherem Volumen oft günstiger als Zapier ist.',
      benefit: 'Gratisplan + Rabatt jährlich',
      ctaLabel: 'Make ansehen',
    },
    ja: {
      tagline: '大量処理でもZapierより安価に使える強力なビジュアル自動化ツール。',
      benefit: '無料プラン + 年額割引',
      ctaLabel: 'Makeを見る',
    },
    ko: {
      tagline: '대량 자동화에서 Zapier보다 저렴하게 사용할 수 있는 비주얼 자동화 도구.',
      benefit: '무료 플랜 + 연간 할인',
      ctaLabel: 'Make 혜택 보기',
    },
    it: {
      tagline: 'Automazione visiva potente spesso più economica di Zapier ad alti volumi.',
      benefit: 'Piano gratuito + sconto annuale',
      ctaLabel: 'Vedi Make',
    },
    ar: {
      tagline: 'أتمتة مرئية قوية غالباً ما تكون أوفر من Zapier في الاستخدام المكثف.',
      benefit: 'خطة مجانية + توفير سنوي',
      ctaLabel: 'عرض Make',
    },
  },
  'aff-n8n': {
    en: {
      tagline: 'Orchestrate AI agent workflows and webhooks without paying per single step.',
      benefit: '14-day trial + 20% off yearly',
      ctaLabel: 'Try n8n Cloud',
    },
    es: {
      tagline: 'Orquesta flujos con agentes de IA y webhooks sin cobrar por cada paso individual.',
      benefit: '14 días de prueba + 20% anual',
      ctaLabel: 'Probar n8n Cloud',
    },
    pt: {
      tagline: 'Orquestre fluxos com agentes de IA e webhooks sem pagar por cada etapa.',
      benefit: '14 dias grátis + 20% no anual',
      ctaLabel: 'Testar n8n Cloud',
    },
    fr: {
      tagline: 'Orchestrez vos agents IA et webhooks sans facturation à chaque étape.',
      benefit: 'Essai 14 jours + 20% annuel',
      ctaLabel: 'Essayer n8n Cloud',
    },
    de: {
      tagline: 'Steuere KI-Agenten und Webhooks ohne Abrechnung pro Einzelschritt.',
      benefit: '14 Tage testen + 20% jährlich',
      ctaLabel: 'n8n Cloud testen',
    },
    ja: {
      tagline: 'ステップ課金なしでAIエージェントやWebhookを連携できます。',
      benefit: '14日間無料 + 年額20%オフ',
      ctaLabel: 'n8n Cloudを試す',
    },
    ko: {
      tagline: '단계별 과금 없이 AI 에이전트와 웹훅 워크플로를 자유롭게 구성하세요.',
      benefit: '14일 무료체험 + 연간 20% 할인',
      ctaLabel: 'n8n Cloud 시작',
    },
    it: {
      tagline: 'Orchestra flussi con agenti IA e webhook senza pagare ogni singolo passaggio.',
      benefit: '14 giorni gratis + 20% annuale',
      ctaLabel: 'Prova n8n Cloud',
    },
    ar: {
      tagline: 'نسق وكلاء الذكاء الاصطناعي والـ webhooks دون رسوم لكل خطوة.',
      benefit: 'تجربة 14 يوماً + خصم 20% سنوياً',
      ctaLabel: 'جرب n8n Cloud',
    },
  },
  'aff-notion': {
    en: {
      tagline: 'Unify notes, wikis, and projects in one workspace and cut duplicate tools.',
      benefit: 'Up to 20% off annual billing',
      ctaLabel: 'View annual plan',
    },
    es: {
      tagline: 'Unifica notas, wikis y proyectos en un espacio y reduce varias herramientas dispersas.',
      benefit: 'Hasta 20% menos en facturación anual',
      ctaLabel: 'Ver plan anual',
    },
    pt: {
      tagline: 'Reúna notas, wikis e projetos em um só lugar e reduza ferramentas duplicadas.',
      benefit: 'Até 20% off no plano anual',
      ctaLabel: 'Ver plano anual',
    },
    fr: {
      tagline: 'Réunissez notes, wikis et projets pour réduire les outils dispersés.',
      benefit: 'Jusqu’à -20% en annuel',
      ctaLabel: 'Voir le plan annuel',
    },
    de: {
      tagline: 'Vereine Notizen, Wikis und Projekte und spare dir mehrere Einzeltools.',
      benefit: 'Bis zu 20% Rabatt jährlich',
      ctaLabel: 'Jahresplan ansehen',
    },
    ja: {
      tagline: 'メモ・Wiki・プロジェクトを一元化してツール代を削減できます。',
      benefit: '年払いで最大20%オフ',
      ctaLabel: '年額プランを見る',
    },
    ko: {
      tagline: '노트·위키·프로젝트를 하나로 통합해 중복 구독을 줄여보세요.',
      benefit: '연간 결제 최대 20% 할인',
      ctaLabel: '연간 플랜 보기',
    },
    it: {
      tagline: 'Unifica note, wiki e progetti in un solo spazio riducendo gli strumenti doppi.',
      benefit: 'Fino al 20% in meno annuale',
      ctaLabel: 'Vedi piano annuale',
    },
    ar: {
      tagline: 'اجمع الملاحظات والمشاريع والويكي في مساحة واحدة وقلل الاشتراكات المكررة.',
      benefit: 'خصم حتى 20% سنوياً',
      ctaLabel: 'عرض الخطة السنوية',
    },
  },
  'aff-perplexity': {
    en: {
      tagline: 'Access top AI models and cited search inside a single subscription.',
      benefit: 'Consolidate multiple AI plans',
      ctaLabel: 'Explore Perplexity',
    },
    es: {
      tagline: 'Accede a varios modelos de IA líderes y búsqueda citada en una sola suscripción.',
      benefit: 'Consolida múltiples suscripciones de IA',
      ctaLabel: 'Explorar Perplexity',
    },
    pt: {
      tagline: 'Acesse vários modelos líderes de IA e busca com fontes em uma só assinatura.',
      benefit: 'Reúna várias assinaturas de IA',
      ctaLabel: 'Explorar Perplexity',
    },
    fr: {
      tagline: 'Accédez aux meilleurs modèles IA et à la recherche sourcée en un seul abonnement.',
      benefit: 'Regroupez vos abonnements IA',
      ctaLabel: 'Découvrir Perplexity',
    },
    de: {
      tagline: 'Nutze führende KI-Modelle und belegte Suche in einem einzigen Abo.',
      benefit: 'Mehrere KI-Abos bündeln',
      ctaLabel: 'Perplexity ansehen',
    },
    ja: {
      tagline: '主要AIモデルと出典付き検索を1つのサブスクで利用できます。',
      benefit: '複数のAI契約を一本化',
      ctaLabel: 'Perplexityを見る',
    },
    ko: {
      tagline: '주요 AI 모델과 출처 기반 검색을 하나의 구독으로 이용해 보세요.',
      benefit: '여러 AI 구독을 하나로 통합',
      ctaLabel: 'Perplexity 보기',
    },
    it: {
      tagline: 'Accedi ai migliori modelli IA e ricerca con fonti in un solo abbonamento.',
      benefit: 'Unifica più abbonamenti IA',
      ctaLabel: 'Esplora Perplexity',
    },
    ar: {
      tagline: 'احصل على أفضل نماذج الذكاء الاصطناعي والبحث الموثق في اشتراك واحد.',
      benefit: 'ادمج اشتراكات الذكاء الاصطناعي',
      ctaLabel: 'استكشف Perplexity',
    },
  },
  'aff-brevo': {
    en: {
      name: 'Brevo CRM & Email',
      tagline: 'Affordable email marketing and CRM without charging by contact count.',
      benefit: 'Free plan + lower monthly cost',
      ctaLabel: 'View Brevo',
    },
    es: {
      name: 'Brevo CRM & Email',
      tagline: 'Alternativa más accesible para email marketing y CRM sin cobrar por número de contactos.',
      benefit: 'Plan gratuito + menor costo mensual',
      ctaLabel: 'Ver Brevo',
    },
    pt: {
      name: 'Brevo CRM & Email',
      tagline: 'Alternativa acessível para email marketing e CRM sem cobrar por contatos.',
      benefit: 'Plano grátis + menor custo mensal',
      ctaLabel: 'Ver Brevo',
    },
    fr: {
      name: 'Brevo CRM & Email',
      tagline: 'Alternative accessible pour l’emailing et le CRM sans frais au nombre de contacts.',
      benefit: 'Plan gratuit + tarif réduit',
      ctaLabel: 'Voir Brevo',
    },
    de: {
      name: 'Brevo CRM & E-Mail',
      tagline: 'Günstige Alternative für E-Mail-Marketing und CRM ohne Kontaktlimit-Aufpreis.',
      benefit: 'Gratisplan + niedrigere Kosten',
      ctaLabel: 'Brevo ansehen',
    },
    ja: {
      name: 'Brevo CRM・メール',
      tagline: '連絡先数で課金されない手頃なメール配信・CRMツール。',
      benefit: '無料プラン + 低月額コスト',
      ctaLabel: 'Brevoを見る',
    },
    ko: {
      name: 'Brevo CRM·이메일',
      tagline: '연락처 수 기준 과금 없는 합리적인 이메일 마케팅 및 CRM.',
      benefit: '무료 플랜 + 저렴한 월 요금',
      ctaLabel: 'Brevo 보기',
    },
    it: {
      name: 'Brevo CRM & Email',
      tagline: 'Alternativa accessibile per email marketing e CRM senza costi per contatto.',
      benefit: 'Piano gratuito + costo ridotto',
      ctaLabel: 'Vedi Brevo',
    },
    ar: {
      name: 'Brevo CRM والبريد',
      tagline: 'بديل أوفر للتسويق عبر البريد و CRM دون رسوم على عدد جهات الاتصال.',
      benefit: 'خطة مجانية + تكلفة شهرية أقل',
      ctaLabel: 'عرض Brevo',
    },
  },
  'aff-framer': {
    en: {
      tagline: 'Launch fast websites straight from design with savings on annual billing.',
      benefit: 'Save with annual billing',
      ctaLabel: 'View Framer',
    },
    es: {
      tagline: 'Publica sitios rápidos directo desde diseño con ahorro en facturación anual.',
      benefit: 'Ahorra al pasar a plan anual',
      ctaLabel: 'Ver Framer',
    },
    pt: {
      tagline: 'Publique sites rápidos direto do design com economia no plano anual.',
      benefit: 'Economize no plano anual',
      ctaLabel: 'Ver Framer',
    },
    fr: {
      tagline: 'Publiez des sites rapides depuis votre design avec une remise annuelle.',
      benefit: 'Économisez en facturation annuelle',
      ctaLabel: 'Voir Framer',
    },
    de: {
      tagline: 'Veröffentliche schnelle Websites direkt aus dem Design mit Jahresrabatt.',
      benefit: 'Mit Jahresplan sparen',
      ctaLabel: 'Framer ansehen',
    },
    ja: {
      tagline: 'デザインからそのまま高速サイトを公開。年払いでさらに節約。',
      benefit: '年払いで割引あり',
      ctaLabel: 'Framerを見る',
    },
    ko: {
      tagline: '디자인에서 바로 빠른 웹사이트를 배포하고 연간 요금으로 절약하세요.',
      benefit: '연간 결제 시 할인',
      ctaLabel: 'Framer 보기',
    },
    it: {
      tagline: 'Pubblica siti veloci direttamente dal design risparmiando con il piano annuale.',
      benefit: 'Risparmia con il piano annuale',
      ctaLabel: 'Vedi Framer',
    },
    ar: {
      tagline: 'أطلق مواقع سريعة مباشرة من التصميم ووفر مع الفوترة السنوية.',
      benefit: 'وفر عند الاشتراك السنوي',
      ctaLabel: 'عرض Framer',
    },
  },
};

const BRAND_TAGLINE_OFFER_ID: Record<string, string> = {
  nodyflow: 'eco-nodyflow',
  winit: 'eco-winit',
};

/**
 * Returns localized display fields for built-in default partner offers while
 * preserving any custom text explicitly edited by the admin in Firestore.
 */
export function localizePartnerOffer(offer: PartnerOffer, lang: LanguageCode): PartnerOffer {
  const entry = DEFAULT_OFFER_COPY[offer.id];
  if (!entry) return offer;
  const loc = entry[lang] ?? entry.en;
  const es = entry.es;

  const isDefaultBenefit = offer.benefit === es.benefit;
  const isDefaultTagline =
    offer.tagline === es.tagline ||
    (offer.id === 'eco-nodyflow' &&
      offer.tagline.startsWith('Supervisa ejecuciones, errores y consumo de tus flujos')) ||
    (offer.id === 'eco-winit' &&
      offer.tagline.startsWith('WinIt - Code Center: organiza tus códigos'));
  const isDefaultCta = offer.ctaLabel === es.ctaLabel;
  const isDefaultName = !es.name || offer.name === es.name;

  return {
    ...offer,
    name: isDefaultName && loc.name ? loc.name : offer.name,
    tagline: isDefaultTagline ? loc.tagline : offer.tagline,
    benefit: isDefaultBenefit ? loc.benefit : offer.benefit,
    ctaLabel: isDefaultCta ? loc.ctaLabel : offer.ctaLabel,
  };
}

export function localizeBrandTagline(
  brandKey: string,
  fallbackTagline: string | undefined,
  lang: LanguageCode
): string {
  const offerId = BRAND_TAGLINE_OFFER_ID[brandKey];
  if (!offerId) return fallbackTagline || '';
  const entry = DEFAULT_OFFER_COPY[offerId];
  return (entry?.[lang] ?? entry?.en)?.tagline || fallbackTagline || '';
}

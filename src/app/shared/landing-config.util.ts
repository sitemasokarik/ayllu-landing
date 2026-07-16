import { resolveMediaUrl } from './media.util';

export interface HeroSlide {
  tag: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  orden?: number;
  activo?: boolean;
}

export interface PageBanners {
  homeCta?: string;
  nosotros?: string;
  servicios?: string;
  locales?: string;
  contacto?: string;
  presupuestador?: string;
  login?: string;
  registro?: string;
}

export interface StatItem {
  value: string;
  numericValue?: number | null;
  prefix?: string;
  suffix?: string;
  label: string;
  animate?: boolean;
  displayValue?: string;
}

export interface LandingConfig {
  heroSlides: HeroSlide[];
  pageBanners: PageBanners;
  stats: StatItem[];
}

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    tag: 'Matrimonios',
    title: 'Hacemos de tu boda un recuerdo inolvidable',
    subtitle: 'Cada detalle pensado para contar tu historia de amor con elegancia y calidez.',
    imageUrl: '/assets/images/banner-3.jpg',
  },
  {
    tag: 'Eventos corporativos',
    title: 'Experiencias que inspiran y conectan',
    subtitle: 'Producción integral para empresas que buscan impacto, orden y excelencia.',
    imageUrl: '/assets/images/banner_servicios.jpg',
  },
  {
    tag: 'Celebraciones',
    title: 'Momentos únicos, recuerdos para siempre',
    subtitle: 'Quinceañeros, aniversarios y fiestas con la magia que tu evento merece.',
    imageUrl: '/assets/images/banner_nosotros.jpg',
  },
];

export const DEFAULT_PAGE_BANNERS: PageBanners = {
  nosotros: '/assets/images/banner_nosotros.jpg',
  servicios: '/assets/images/banner_servicios.jpg',
  locales: '/assets/images/banner_locales.jpg',
  contacto: '/assets/images/banner_contacto.jpg',
  presupuestador: '/assets/images/banner_presupuestador.jpg',
  login: '/assets/images/banner_nosotros.jpg',
  registro: '/assets/images/banner_contacto.jpg',
  homeCta: '/assets/images/banner_presupuestador.jpg',
};

export const DEFAULT_STATS: StatItem[] = [
  { value: '+500', numericValue: 500, prefix: '+', suffix: '', label: 'Eventos realizados', animate: true },
  { value: '+15', numericValue: 15, prefix: '+', suffix: '', label: 'Años de experiencia', animate: true },
  { value: '100%', label: 'Compromiso personal', animate: false },
  { value: '360°', label: 'Producción integral', animate: false },
];

export function createDefaultLandingConfig(): LandingConfig {
  return {
    heroSlides: DEFAULT_HERO_SLIDES.map((s) => ({ ...s })),
    pageBanners: { ...DEFAULT_PAGE_BANNERS },
    stats: DEFAULT_STATS.map((s) => ({ ...s })),
  };
}

export function parseLandingConfig(raw: unknown): LandingConfig {
  const defaults = createDefaultLandingConfig();
  if (!raw || typeof raw !== 'object') return defaults;

  const src = raw as Record<string, unknown>;
  const heroSlides = Array.isArray(src['heroSlides']) && src['heroSlides'].length
    ? (src['heroSlides'] as HeroSlide[])
        .filter((s) => s?.activo !== false && (s?.imageUrl || s?.title))
        .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
        .map((s) => ({
          tag: s.tag || '',
          title: s.title || '',
          subtitle: s.subtitle || '',
          imageUrl: resolveMediaUrl(s.imageUrl) || s.imageUrl || '',
          orden: s.orden,
          activo: s.activo !== false,
        }))
    : [];

  const pageBannersSrc = (src['pageBanners'] || {}) as PageBanners;
  const pageBanners: PageBanners = {};
  (Object.keys(defaults.pageBanners) as (keyof PageBanners)[]).forEach((key) => {
    const url = pageBannersSrc[key] || defaults.pageBanners[key];
    pageBanners[key] = resolveMediaUrl(url) || url;
  });

  const stats = Array.isArray(src['stats']) && src['stats'].length
    ? (src['stats'] as StatItem[]).map((s) => mapStatForView(s))
    : defaults.stats.map((s) => mapStatForView(s));

  return {
    heroSlides: heroSlides.length ? heroSlides : defaults.heroSlides,
    pageBanners,
    stats,
  };
}

export function getPageBanner(config: LandingConfig | null | undefined, key: keyof PageBanners): string {
  const fallback = DEFAULT_PAGE_BANNERS[key] || '/assets/images/banner_nosotros.jpg';
  const url = config?.pageBanners?.[key] || fallback;
  return resolveMediaUrl(url) || url || fallback;
}

export function getHeroSlidesForView(config: LandingConfig | null | undefined): HeroSlide[] {
  const slides = config?.heroSlides?.length ? config.heroSlides : DEFAULT_HERO_SLIDES;
  return slides.map((s) => ({
    ...s,
    imageUrl: resolveMediaUrl(s.imageUrl) || s.imageUrl,
  }));
}

function mapStatForView(s: StatItem): StatItem {
  const shouldAnimate = s.animate === true && s.numericValue != null && s.numericValue !== undefined;
  if (!shouldAnimate) {
    const value = (s.value || '').trim();
    return {
      value,
      numericValue: null,
      prefix: '',
      suffix: '',
      label: s.label || '',
      animate: false,
      displayValue: value,
    };
  }

  const prefix = s.prefix ?? '';
  const suffix = s.suffix ?? '';
  const numericValue = Number(s.numericValue);
  const value = (s.value || '').trim() || `${prefix}${numericValue}${suffix}`;

  return {
    value,
    numericValue,
    prefix,
    suffix,
    label: s.label || '',
    animate: true,
    displayValue: value,
  };
}

export function buildMapEmbedUrl(address: string): string {
  const q = encodeURIComponent((address || '').trim());
  if (!q) return '';
  return `https://maps.google.com/maps?q=${q}&output=embed`;
}

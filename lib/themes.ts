export type SiteThemeId = 'modern-dark' | 'minimal-light';

export interface SiteThemeConfig {
  id: SiteThemeId;
  isDark: boolean;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
  bg: string;
  surface: string;
  elevated: string;
  primary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  ctaFg: string;
}

export const SITE_THEMES: Record<SiteThemeId, SiteThemeConfig> = {
  'modern-dark': {
    id: 'modern-dark',
    isDark: true,
    nameFa: 'تاریک مدرن',
    nameEn: 'Modern Dark',
    descFa: 'مناسب چت‌بات و AI',
    descEn: 'Built for AI & Chat',
    bg: '#0B0F19',
    surface: '#131A2A',
    elevated: '#1B253B',
    primary: '#6366F1',
    accent: '#22D3EE',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    ctaFg: '#FFFFFF',
  },
  'minimal-light': {
    id: 'minimal-light',
    isDark: false,
    nameFa: 'مینیمال روشن',
    nameEn: 'Minimal Light',
    descFa: 'مطالعه طولانی و تمیز',
    descEn: 'Clean long-form reading',
    bg: '#FAFAFA',
    surface: '#FFFFFF',
    elevated: '#F1F5F9',
    primary: '#2563EB',
    accent: '#10B981',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    ctaFg: '#FFFFFF',
  },
};

export const SITE_THEME_LIST: SiteThemeConfig[] = [
  SITE_THEMES['modern-dark'],
  SITE_THEMES['minimal-light'],
];

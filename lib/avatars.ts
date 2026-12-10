'use client';

import { useSyncExternalStore } from 'react';
import type { AgentId } from './agents';
import type { FlowAvatarId } from './flow-avatars';

export type AccentPreset = 'amber' | 'emerald' | 'rose' | 'copper' | 'teal' | 'gold';

export interface AvatarColorPalette {
  id: string;
  labelFa: string;
  labelEn: string;
  top: string;
  mid: string;
  deep: string;
  stroke: string;
  eye: string;
}

export interface AvatarShapeSpec {
  id: string;
  labelFa: string;
  labelEn: string;
  bodyPath: string;
  extraPath?: string;
  eyesY?: number;
  tallEyes?: boolean;
  tiltEyes?: number;
  cyclops?: boolean;
}

export interface AgentAvatarSelection {
  shapeId: string;
  colorId: string;
  flowId?: FlowAvatarId | null;
  customName?: string;
  tone?: 'standard' | 'concise' | 'detailed' | 'socratic';
}

export const ACCENT_PRESETS: Array<{ id: AccentPreset; labelFa: string; labelEn: string; swatch: string }> = [
  { id: 'amber', labelFa: 'کهربایی طلایی', labelEn: 'Warm Amber', swatch: '#F59E0B' },
  { id: 'emerald', labelFa: 'زمردی زنده', labelEn: 'Emerald Jade', swatch: '#10B981' },
  { id: 'rose', labelFa: 'یاقوتی سرخ', labelEn: 'Ruby Rose', swatch: '#F43F5E' },
  { id: 'copper', labelFa: 'مسی شعله‌ور', labelEn: 'Copper Flame', swatch: '#F97316' },
  { id: 'teal', labelFa: 'فیروزه‌ای عمیق', labelEn: 'Deep Teal', swatch: '#14B8A6' },
  { id: 'gold', labelFa: 'زرین خورشیدی', labelEn: 'Solar Gold', swatch: '#EAB308' },
];

/** 20 OpenBot-inspired fuzzy gradients covering warm, botanical, gem & neutral tones */
export const AGENT_COLORS: AvatarColorPalette[] = [
  { id: 'amber', labelFa: 'کهربایی', labelEn: 'Amber', top: '#fde68a', mid: '#f59e0b', deep: '#b45309', stroke: '#fcd34d', eye: '#fffbeb' },
  { id: 'coral', labelFa: 'مرجانی', labelEn: 'Coral', top: '#fca5a5', mid: '#ef4444', deep: '#991b1b', stroke: '#f87171', eye: '#fff1f2' },
  { id: 'tangerine', labelFa: 'نارنجی گرم', labelEn: 'Tangerine', top: '#fdba74', mid: '#f97316', deep: '#9a3412', stroke: '#fb923c', eye: '#fff7ed' },
  { id: 'honey', labelFa: 'عسلی', labelEn: 'Honey', top: '#fef08a', mid: '#eab308', deep: '#854d0e', stroke: '#facc15', eye: '#fefce8' },
  { id: 'lime', labelFa: 'لیمویی', labelEn: 'Lime', top: '#bef264', mid: '#84cc16', deep: '#3f6212', stroke: '#a3e635', eye: '#f7fee7' },
  { id: 'emerald', labelFa: 'زمردی', labelEn: 'Emerald', top: '#86efac', mid: '#10b981', deep: '#065f46', stroke: '#34d399', eye: '#ecfdf5' },
  { id: 'teal', labelFa: 'یشمی', labelEn: 'Teal', top: '#5eead4', mid: '#14b8a6', deep: '#115e59', stroke: '#2dd4bf', eye: '#f0fdfa' },
  { id: 'jade', labelFa: 'جنگلی', labelEn: 'Forest', top: '#6ee7b7', mid: '#059669', deep: '#064e3b', stroke: '#34d399', eye: '#ecfdf5' },
  { id: 'crimson', labelFa: 'آلبالویی', labelEn: 'Crimson', top: '#fda4af', mid: '#e11d48', deep: '#881337', stroke: '#fb7185', eye: '#fff1f2' },
  { id: 'rose', labelFa: 'صورتی رز', labelEn: 'Rose', top: '#fbcfe8', mid: '#ec4899', deep: '#831843', stroke: '#f472b6', eye: '#fdf2f8' },
  { id: 'fuchsia', labelFa: 'ارغوانی', labelEn: 'Fuchsia', top: '#f5d0fe', mid: '#d946ef', deep: '#701a75', stroke: '#e879f9', eye: '#fdf4ff' },
  { id: 'copper', labelFa: 'مسی', labelEn: 'Copper', top: '#fed7aa', mid: '#ea580c', deep: '#7c2d12', stroke: '#fb923c', eye: '#fff7ed' },
  { id: 'bronze', labelFa: 'برنزی', labelEn: 'Bronze', top: '#e7d0b3', mid: '#a16207', deep: '#422006', stroke: '#ca8a04', eye: '#fefce8' },
  { id: 'espresso', labelFa: 'قهوه‌ای تیره', labelEn: 'Espresso', top: '#d6b497', mid: '#78350f', deep: '#451a03', stroke: '#b45309', eye: '#fffbeb' },
  { id: 'sand', labelFa: 'شنی کرم', labelEn: 'Sand', top: '#fef3c7', mid: '#d6b88d', deep: '#786245', stroke: '#e7d2b2', eye: '#1c1917' },
  { id: 'silver', labelFa: 'نقره‌ای', labelEn: 'Silver', top: '#f4f4f5', mid: '#a1a1aa', deep: '#3f3f46', stroke: '#d4d4d8', eye: '#18181b' },
  { id: 'graphite', labelFa: 'گرافیتی', labelEn: 'Graphite', top: '#a1a1aa', mid: '#52525b', deep: '#18181b', stroke: '#71717a', eye: '#fafafa' },
  { id: 'ruby', labelFa: 'یاقوتی', labelEn: 'Ruby', top: '#fecdd3', mid: '#be123c', deep: '#4c0519', stroke: '#fb7185', eye: '#fff1f2' },
  { id: 'pistachio', labelFa: 'پسته‌ای', labelEn: 'Pistachio', top: '#dcfce7', mid: '#4ade80', deep: '#14532d', stroke: '#86efac', eye: '#f0fdf4' },
  { id: 'peach', labelFa: 'هلویی', labelEn: 'Peach', top: '#ffedd5', mid: '#fb923c', deep: '#9a3412', stroke: '#fdba74', eye: '#fff7ed' },
];

/** 22 Distinct Expressive Geometric & Creature Models */
export const AGENT_SHAPES: AvatarShapeSpec[] = [
  { id: 'blob', labelFa: 'حباب نرم', labelEn: 'Soft Blob', bodyPath: 'M21 4Q31 2 44 4Q58 5 60 21Q63 32 59 45Q57 59 43 60Q31 62 19 60Q5 58 4 43Q2 31 5 20Q7 6 21 4Z', eyesY: 28 },
  { id: 'diamond', labelFa: 'الماس', labelEn: 'Diamond', bodyPath: 'M24 4Q32-3 40 5L59 24Q67 32 59 40L40 59Q32 67 24 59L5 40Q-3 32 5 24Z', eyesY: 26, tallEyes: true, tiltEyes: -12 },
  { id: 'squircle', labelFa: 'مربع گرد', labelEn: 'Squircle', bodyPath: 'M16 6H48Q58 6 58 16V48Q58 58 48 58H16Q6 58 6 48V16Q6 6 16 6Z', eyesY: 27, tallEyes: true },
  { id: 'triangle', labelFa: 'هرم گرد', labelEn: 'Triangular', bodyPath: 'M32 4Q38 4 42 12L58 44Q62 56 50 58H14Q2 56 6 44L22 12Q26 4 32 4Z', eyesY: 33 },
  { id: 'hexagon', labelFa: 'شش‌ضلعی', labelEn: 'Hexagon', bodyPath: 'M22 6H42Q48 6 51 11L59 27Q62 32 59 37L51 53Q48 58 42 58H22Q16 58 13 53L5 37Q2 32 5 27L13 11Q16 6 22 6Z', eyesY: 27 },
  { id: 'pentagon', labelFa: 'پنج‌ضلعی', labelEn: 'Pentagon', bodyPath: 'M32 3Q38 3 43 8L57 21Q62 26 60 33L54 51Q51 59 43 59H21Q13 59 10 51L4 33Q2 26 7 21L21 8Q26 3 32 3Z', eyesY: 29 },
  { id: 'pill', labelFa: 'کپسول چابک', labelEn: 'Capsule', bodyPath: 'M18 14H46A18 18 0 0 1 64 32A18 18 0 0 1 46 50H18A18 18 0 0 1 0 32A18 18 0 0 1 18 14Z', eyesY: 28 },
  { id: 'cloud', labelFa: 'ابر مواج', labelEn: 'Cloud', bodyPath: 'M20 14A14 14 0 0 1 46 14A13 13 0 0 1 60 28A13 13 0 0 1 54 50H12A13 13 0 0 1 4 32A13 13 0 0 1 20 14Z', eyesY: 29 },
  { id: 'star', labelFa: 'ستاره گرد', labelEn: 'Soft Star', bodyPath: 'M32 3L39 16L54 15L48 29L58 41L44 47L41 60L28 53L14 58L15 43L4 34L15 24L13 10L26 14Z', eyesY: 28 },
  { id: 'clover', labelFa: 'شبدر چهاربرگ', labelEn: 'Clover', bodyPath: 'M32 10A14 14 0 0 1 54 10A14 14 0 0 1 54 32A14 14 0 0 1 54 54A14 14 0 0 1 32 54A14 14 0 0 1 10 54A14 14 0 0 1 10 32A14 14 0 0 1 10 10A14 14 0 0 1 32 10Z', eyesY: 28 },
  { id: 'cat', labelFa: 'گربه گوش‌تیز', labelEn: 'Kitty Bot', bodyPath: 'M12 8L24 18H40L52 8Q57 18 57 32Q57 58 32 58Q7 58 7 32Q7 18 12 8Z', eyesY: 31, tallEyes: true },
  { id: 'owl', labelFa: 'جغد دانا', labelEn: 'Scholar Owl', bodyPath: 'M14 9L24 15H40L50 9Q58 18 58 34Q58 58 32 58Q6 58 6 34Q6 18 14 9Z', extraPath: 'M28 40L32 45L36 40Z', eyesY: 28 },
  { id: 'robot', labelFa: 'ربات آنتن‌دار', labelEn: 'Antenna Bot', bodyPath: 'M14 16H50Q58 16 58 24V48Q58 56 50 56H14Q6 56 6 48V24Q6 16 14 16Z', extraPath: 'M30 8H34V16H30ZM28 6A4 4 0 1 1 36 6A4 4 0 1 1 28 6Z', eyesY: 32 },
  { id: 'bunny', labelFa: 'خرگوش کنجکاو', labelEn: 'Bunny', bodyPath: 'M18 16Q18 3 24 3Q29 3 29 17H35Q35 3 40 3Q46 3 46 16Q56 22 56 36Q56 58 32 58Q8 58 8 36Q8 22 18 16Z', eyesY: 33, tallEyes: true },
  { id: 'sprout', labelFa: 'جوانه علمی', labelEn: 'Sprout', bodyPath: 'M14 14H50Q58 22 58 36Q58 58 32 58Q6 58 6 36Q6 22 14 14Z', extraPath: 'M32 14Q32 4 44 3Q42 13 32 14ZM32 14Q26 6 19 8Q24 15 32 14Z', eyesY: 32 },
  { id: 'atom', labelFa: 'هسته اتمی', labelEn: 'Orbital Core', bodyPath: 'M32 7A25 25 0 1 1 31.9 7Z', extraPath: 'M8 32A24 10 0 1 0 56 32A24 10 0 1 0 8 32Z', eyesY: 28 },
  { id: 'shield', labelFa: 'سپر منطق', labelEn: 'Logic Shield', bodyPath: 'M12 8H52Q58 8 58 16V33Q58 50 32 60Q6 50 6 33V16Q6 8 12 8Z', eyesY: 27, tallEyes: true },
  { id: 'crown', labelFa: 'تاج‌دار', labelEn: 'Crown Bot', bodyPath: 'M8 10L20 20L32 8L44 20L56 10V44Q56 58 32 58Q8 58 8 44Z', eyesY: 33 },
  { id: 'ghost', labelFa: 'شبح چابک', labelEn: 'Wavy Spirit', bodyPath: 'M10 28A22 22 0 0 1 54 28V56L46 50L39 56L32 50L25 56L18 50L10 56Z', eyesY: 27, tallEyes: true },
  { id: 'pebble', labelFa: 'سنگ‌ریزه کج', labelEn: 'Tilted Pebble', bodyPath: 'M16 9Q34 2 50 11Q63 22 57 42Q50 60 28 58Q8 56 6 36Q4 16 16 9Z', eyesY: 28, tiltEyes: 10 },
  { id: 'cyclops', labelFa: 'تک‌چشم کیهانی', labelEn: 'Mono Lens', bodyPath: 'M32 6A26 26 0 1 1 31.9 6Z', eyesY: 27, cyclops: true },
  { id: 'rocket', labelFa: 'کاوشگر کلاهدار', labelEn: 'Explorer', bodyPath: 'M32 3Q52 14 54 38L58 52L44 56H20L6 52L10 38Q12 14 32 3Z', eyesY: 31 },
];

export const DEFAULT_AVATARS: Record<AgentId, AgentAvatarSelection> = {
  discrete: { shapeId: 'blob', colorId: 'amber', flowId: 'lattice', tone: 'standard' },
  physics: { shapeId: 'diamond', colorId: 'emerald', flowId: 'orbit', tone: 'standard' },
  general1: { shapeId: 'atom', colorId: 'fuchsia', flowId: 'prism', tone: 'standard' },
  persian: { shapeId: 'owl', colorId: 'teal', flowId: 'folio', tone: 'standard' },
  cs1: { shapeId: 'robot', colorId: 'jade', flowId: 'cog', tone: 'standard' },
  english: { shapeId: 'sprout', colorId: 'coral', flowId: 'seed', tone: 'standard' },
};

const STORAGE_KEY = 'darsai-agent-avatars';
const ACCENT_STORAGE_KEY = 'darsai-accent';
const AVATAR_EVENT = 'darsai-avatar-change';

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: Record<AgentId, AgentAvatarSelection> = DEFAULT_AVATARS;

function parseAvatarStore(): Record<AgentId, AgentAvatarSelection> {
  if (typeof window === 'undefined') return DEFAULT_AVATARS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = DEFAULT_AVATARS;
      return cachedParsed;
    }
    const obj = JSON.parse(raw) as Partial<Record<AgentId, AgentAvatarSelection>>;
    cachedParsed = {
      discrete: { ...DEFAULT_AVATARS.discrete, ...(obj.discrete ?? {}) },
      physics: { ...DEFAULT_AVATARS.physics, ...(obj.physics ?? {}) },
      general1: { ...DEFAULT_AVATARS.general1, ...(obj.general1 ?? {}) },
      persian: { ...DEFAULT_AVATARS.persian, ...(obj.persian ?? {}) },
      cs1: { ...DEFAULT_AVATARS.cs1, ...(obj.cs1 ?? {}) },
      english: { ...DEFAULT_AVATARS.english, ...(obj.english ?? {}) },
    };
    return cachedParsed;
  } catch {
    return DEFAULT_AVATARS;
  }
}

function subscribeAvatars(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === STORAGE_KEY) callback();
  };
  const onCustom = () => callback();
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
    window.addEventListener(AVATAR_EVENT, onCustom);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(AVATAR_EVENT, onCustom);
    }
  };
}

export function saveAvatarStyleMap(map: Partial<Record<AgentId, AgentAvatarSelection>>) {
  if (typeof window === 'undefined') return;
  const merged = {
    discrete: { ...DEFAULT_AVATARS.discrete, ...(map.discrete ?? {}) },
    physics: { ...DEFAULT_AVATARS.physics, ...(map.physics ?? {}) },
    general1: { ...DEFAULT_AVATARS.general1, ...(map.general1 ?? {}) },
    persian: { ...DEFAULT_AVATARS.persian, ...(map.persian ?? {}) },
    cs1: { ...DEFAULT_AVATARS.cs1, ...(map.cs1 ?? {}) },
    english: { ...DEFAULT_AVATARS.english, ...(map.english ?? {}) },
  };
  const raw = JSON.stringify(merged);
  cachedRaw = raw;
  cachedParsed = merged;
  try {
    localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Ignore storage quota failure
  }
  window.dispatchEvent(new CustomEvent(AVATAR_EVENT));
  listeners.forEach((cb) => cb());
}

export function useAgentAvatarSelection(agent: AgentId): AgentAvatarSelection {
  const map = useSyncExternalStore(
    subscribeAvatars,
    parseAvatarStore,
    () => DEFAULT_AVATARS
  );
  return map[agent] ?? DEFAULT_AVATARS[agent];
}

export function applyCustomAccent(preset: AccentPreset = 'amber') {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-accent', preset);
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, preset);
  } catch {
    // Ignore storage error
  }
}

export function getShapeSpec(shapeId?: string): AvatarShapeSpec {
  return AGENT_SHAPES.find((s) => s.id === shapeId) ?? AGENT_SHAPES[0];
}

export function getColorPalette(colorId?: string): AvatarColorPalette {
  return AGENT_COLORS.find((c) => c.id === colorId) ?? AGENT_COLORS[0];
}

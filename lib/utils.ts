import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Language } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Resolves HTML dir attribute for text inputs/textareas.
 * When empty, forces the active UI language direction so Persian placeholders
 * and cursor always align cleanly on the right (never jumping to the left).
 */
export function resolveComposerDir(value: string, language: Language): 'rtl' | 'ltr' | 'auto' {
  if (value.trim().length === 0) {
    return language === 'fa' ? 'rtl' : 'ltr';
  }
  return 'auto';
}

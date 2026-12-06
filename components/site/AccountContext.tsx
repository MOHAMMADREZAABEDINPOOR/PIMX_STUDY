'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ProviderConfig } from '@/lib/types';

export type Account = { id: string; email: string; username?: string; role: 'admin' | 'user'; plan: 'free' | 'plus' };
type Assignment = { id: string; name: string; endpoint: string; model: string };

export function accountPost(action: string, body: Record<string, unknown> = {}, keepalive = false) {
  const htmlLang = typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'fa';
  const payload = body.language ? body : { language: htmlLang, ...body };
  return fetch(`/api/account/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify(payload), keepalive });
}

async function accountGet<T>(action: string): Promise<T> {
  const result = await fetch(`/api/account/${action}`, { cache: 'no-store' });
  if (!result.ok) throw new Error(String(result.status));
  return result.json() as Promise<T>;
}

function asProvider(entry: Assignment): ProviderConfig {
  const id = `managed-${entry.id}`;
  return {
    id, managedId: entry.id, name: entry.name, shortMark: entry.name.slice(0, 2), protocol: 'openai-compatible',
    baseUrl: new URL(entry.endpoint).origin, modelsEndpoint: '/v1/models', chatEndpoint: '/v1/chat/completions',
    apiKey: '', apiKeys: [], customHeaders: [], useCorsProxy: false, isCustom: true, supportsVisionDefault: false, supportsPdfDefault: false,
    models: [{ id: entry.model, name: entry.model, providerId: id, enabled: true, testStatus: 'untested', capabilities: { vision: false, pdf: false, reasoning: false } }],
  };
}

const emptyProviders: ProviderConfig[] = [];
const Context = createContext({ account: null as Account | null, checking: true, expired: false, providers: emptyProviders, refresh: async () => {} });

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [checking, setChecking] = useState(true);
  const [expired, setExpired] = useState(false);
  const [assigned, setAssigned] = useState<{ userId: string; providers: ProviderConfig[] }>();
  const refresh = useCallback(async () => {
    try {
      const result = await accountGet<{ user: Account }>('me');
      setAccount(result.user);
      setExpired(false);
    } catch (error) {
      if (error instanceof Error && error.message === '401') setAccount(null);
    } finally { setChecking(false); }
  }, []);
  useEffect(() => {
    const initial = window.setTimeout(refresh, 0);
    window.addEventListener('focus', refresh);
    return () => { window.clearTimeout(initial); window.removeEventListener('focus', refresh); };
  }, [refresh]);

  const userId = account?.id;
  useEffect(() => {
    if (!userId) return;
    let disposed = false;
    let lastInput = Date.now();
    let lastBeat = 0;
    const activity = () => { lastInput = Date.now(); };
    async function beat(forceFlush = false) {
      if (!forceFlush && (document.hidden || Date.now() - lastInput > 90_000 || Date.now() - lastBeat < 16_000)) return;
      lastBeat = Date.now();
      try {
        const result = await accountPost('heartbeat', {}, true);
        if (result.status === 401 && !disposed) { setAccount(null); setExpired(true); }
        if (result.ok) {
          const data = await accountGet<{ providers: Assignment[] }>('managed');
          if (!disposed) setAssigned({ userId: userId!, providers: data.providers.map(asProvider) });
        }
      } catch { /* retry on next active interval */ }
    }
    const visible = () => { if (!document.hidden) { activity(); void beat(); } };
    const onPageHide = () => { void beat(true); };
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    events.forEach(event => window.addEventListener(event, activity, { passive: true }));
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('pagehide', onPageHide);
    void beat(true);
    const timer = window.setInterval(() => void beat(), 25_000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('pagehide', onPageHide);
      events.forEach(event => window.removeEventListener(event, activity));
    };
  }, [userId]);

  return <Context.Provider value={{ account, checking, expired, refresh, providers: userId && assigned?.userId === userId ? assigned.providers : emptyProviders }}>{children}</Context.Provider>;
}

export const useAccount = () => useContext(Context);

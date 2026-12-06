import type { EntitlementState, RemoteConfig } from './types';

export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0';
export const ENABLE_SUBSCRIPTIONS = false;

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export const RemoteConfigService = {
  async fetchConfig(): Promise<RemoteConfig | null> {
    const url = process.env.NEXT_PUBLIC_REMOTE_CONFIG_URL;
    if (!url || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      return null;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
      if (!res.ok) return null;
      const data = (await res.json()) as RemoteConfig;
      return data;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  },

  isUpdateAvailable(config: RemoteConfig | null): boolean {
    if (!config?.latestVersion) return false;
    return compareSemver(config.latestVersion, APP_VERSION) > 0;
  },
};

/**
 * Cleanly stubbed EntitlementService ready for future subscription/license checks.
 * Disabled by default via ENABLE_SUBSCRIPTIONS = false.
 */
export const EntitlementService = {
  isEnabled(): boolean {
    return ENABLE_SUBSCRIPTIONS;
  },

  async checkStatus(): Promise<EntitlementState> {
    if (!ENABLE_SUBSCRIPTIONS) {
      return {
        enabled: false,
        active: true,
        plan: 'free',
      };
    }
    return {
      enabled: true,
      active: true,
      plan: 'pro',
    };
  },

  onExpired(callback: () => void): () => void {
    if (!ENABLE_SUBSCRIPTIONS) {
      return () => undefined;
    }
    void callback;
    return () => undefined;
  },
};

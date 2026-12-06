import type {
  ApiKeyEntry,
  ApiKeyStatus,
  AppErrorDetails,
  ProviderConfig,
} from './types';

/**
 * Returns the provider's normalized API key pool, seamlessly including any
 * legacy single `provider.apiKey` value if `apiKeys` was empty.
 */
export function normalizeProviderKeys(provider: ProviderConfig): ApiKeyEntry[] {
  const existing = Array.isArray(provider.apiKeys) ? provider.apiKeys : [];
  if (existing.length > 0) return existing;
  const legacy = provider.apiKey?.trim();
  if (!legacy) return [];
  return [
    {
      id: `key-legacy-${provider.id}`,
      label: 'Key 1',
      value: legacy,
      enabled: true,
      status: 'active',
      createdAt: Date.now(),
    },
  ];
}

/**
 * Returns enabled keys ordered for failover rotation:
 * 1) Active keys (or keys whose cooldown has expired)
 * 2) Still-cooling rate_limited keys (as a last resort if everything is cooling)
 * Invalid and exhausted keys are skipped unless manually reset.
 */
export function getEligibleKeys(
  provider: ProviderConfig,
  now: number = Date.now()
): ApiKeyEntry[] {
  const pool = normalizeProviderKeys(provider).filter(
    (k) => k.enabled && k.value.trim().length > 0
  );

  const ready: ApiKeyEntry[] = [];
  const cooling: ApiKeyEntry[] = [];

  for (const key of pool) {
    if (key.status === 'invalid' || key.status === 'exhausted') {
      continue;
    }
    if (key.status === 'rate_limited') {
      if (!key.cooldownUntil || key.cooldownUntil <= now) {
        ready.push(key);
      } else {
        cooling.push(key);
      }
      continue;
    }
    ready.push(key);
  }

  return [...ready, ...cooling];
}

export function countEnabledKeys(provider: ProviderConfig): number {
  return normalizeProviderKeys(provider).filter(
    (k) => k.enabled && k.value.trim().length > 0
  ).length;
}

export function isProviderConfigured(provider: ProviderConfig): boolean {
  if (provider.protocol === 'ollama') return true;
  if (
    provider.baseUrl.includes('localhost') ||
    provider.baseUrl.includes('127.0.0.1')
  ) {
    return true;
  }
  return countEnabledKeys(provider) > 0;
}

/**
 * Errors that warrant seamless failover to the next API key in the same provider pool.
 */
export function shouldRotateApiKey(error: AppErrorDetails): boolean {
  if (
    error.kind === 'rate_limit' ||
    error.kind === 'quota' ||
    error.kind === 'invalid_key' ||
    error.kind === 'server_outage' ||
    error.kind === 'timeout'
  ) {
    return true;
  }
  if (
    error.statusCode &&
    [401, 402, 403, 429, 500, 502, 503, 504].includes(error.statusCode)
  ) {
    return true;
  }
  return false;
}

export function classifyKeyFailure(
  error: AppErrorDetails,
  now: number = Date.now()
): { status: ApiKeyStatus; cooldownUntil?: number } {
  if (error.kind === 'rate_limit' || error.statusCode === 429) {
    const seconds = Math.max(15, Math.min(error.retryAfterSeconds ?? 60, 600));
    return {
      status: 'rate_limited',
      cooldownUntil: now + seconds * 1000,
    };
  }
  if (error.kind === 'quota' || error.statusCode === 402) {
    return { status: 'exhausted' };
  }
  if (
    error.kind === 'invalid_key' ||
    error.statusCode === 401 ||
    error.statusCode === 403
  ) {
    return { status: 'invalid' };
  }
  // 5xx or timeout gets a brief 30s cooldown so next key handles traffic
  return {
    status: 'rate_limited',
    cooldownUntil: now + 30_000,
  };
}

export function maskApiKey(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••${trimmed.slice(-4)}`;
}

export function addApiKeyToProvider(
  provider: ProviderConfig,
  input: { label?: string; value: string }
): { provider: ProviderConfig; added: boolean; error?: string } {
  const value = input.value.trim();
  if (!value) {
    return { provider, added: false, error: 'API key cannot be empty' };
  }
  const existing = normalizeProviderKeys(provider);
  if (existing.some((k) => k.value.trim() === value)) {
    return { provider, added: false, error: 'This API key already exists in the pool' };
  }
  const label = input.label?.trim() || `Key ${existing.length + 1}`;
  const entry: ApiKeyEntry = {
    id: `key-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    value,
    enabled: true,
    status: 'active',
    createdAt: Date.now(),
  };
  return {
    added: true,
    provider: {
      ...provider,
      apiKey: '',
      apiKeys: [...existing, entry],
    },
  };
}

export function updateApiKeyStatusInProviders(
  providers: ProviderConfig[],
  providerId: string,
  keyId: string,
  status: ApiKeyStatus,
  cooldownUntil?: number,
  lastError?: string
): ProviderConfig[] {
  return providers.map((p) => {
    if (p.id !== providerId) return p;
    const keys = normalizeProviderKeys(p).map((k) =>
      k.id === keyId
        ? {
            ...k,
            status,
            cooldownUntil,
            lastError,
          }
        : k
    );
    return { ...p, apiKey: '', apiKeys: keys };
  });
}

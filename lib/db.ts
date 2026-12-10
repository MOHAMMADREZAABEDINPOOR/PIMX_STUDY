import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  ApiKeyEntry,
  AppSettings,
  BackupPayload,
  ChatMessage,
  Conversation,
  FallbackCombo,
  MemoryItem,
  ProviderConfig,
  ThemePreference,
} from './types';
import { createBuiltInProviders, getBuiltInProviderLogoMeta } from './providers-registry';
import { normalizeProviderKeys } from './key-rotation';
import { AGENT_IDS, DEFAULT_AGENT, type AgentId } from './agents';
import type { UsageRecord } from './usage';
import {
  advanceAgentMemoryReview,
  deduplicateNewMemories,
  memoryKey,
  memoryScope,
  normalizeLegacyMemoryContent,
  sameMemoryValue,
  memoriesForAgent,
  memorySlotsForAgent,
  type AgentMemoryReviewState,
  type AgentMemoryReviewStates,
  type AgentMemorySettings,
  type ExtractedMemoryCandidate,
  type ScopedMemoryItem,
} from './memory-engine';

interface DarsAIDB extends DBSchema {
  providers: {
    key: string;
    value: ProviderConfig;
  };
  combos: {
    key: string;
    value: FallbackCombo;
  };
  conversations: {
    key: string;
    value: Conversation;
    indexes: { 'by-updated': number };
  };
  messages: {
    key: string;
    value: ChatMessage;
    indexes: { 'by-conversation': string };
  };
  memories: {
    key: string;
    value: ScopedMemoryItem;
    indexes: { 'by-created': number };
  };
  usage: { key: string; value: UsageRecord; indexes: { 'by-created': number } };
  memoryReviews: {
    key: AgentId;
    value: AgentMemoryReviewState;
  };
  memoryState: { key: 'historyCutoff'; value: number };
  settings: {
    key: string;
    value: AppSettings;
  };
}

const DB_NAME = 'darsai-workspace';
const DB_VERSION = 5;

function openWorkspaceDb(name: string, blocking: () => void) {
  return openDB<DarsAIDB>(name, DB_VERSION, {
    blocking,
    upgrade(db) {
        if (!db.objectStoreNames.contains('providers')) {
          db.createObjectStore('providers', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('combos')) {
          db.createObjectStore('combos', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('conversations')) {
          const convStore = db.createObjectStore('conversations', { keyPath: 'id' });
          convStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('messages')) {
          const msgStore = db.createObjectStore('messages', { keyPath: 'id' });
          msgStore.createIndex('by-conversation', 'conversationId');
        }
        if (!db.objectStoreNames.contains('memories')) {
          const memStore = db.createObjectStore('memories', { keyPath: 'id' });
          memStore.createIndex('by-created', 'createdAt');
        }
        if (!db.objectStoreNames.contains('usage')) {
          db.createObjectStore('usage',{keyPath:'id'}).createIndex('by-created','createdAt');
        }
        if (!db.objectStoreNames.contains('memoryReviews')) {
          db.createObjectStore('memoryReviews');
        }
        if (!db.objectStoreNames.contains('memoryState')) {
          db.createObjectStore('memoryState');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
    },
  });
}


export const DEFAULT_SETTINGS: AppSettings = {
  language: 'fa',
  theme: 'dark',
  fontSize: 'md',
  sendWithEnter: true,
  reducedMotion: false,
  activeTarget: null,
  studyMode: 'auto',
  streamingEnabled: true,
  temperature: 0.4,
  maxHistoryMessages: 16,
  renderLatex: true,
  memoryEnabled: true,
  memoryAutoSave: true,
  globalCorsProxyUrl: '/api/proxy',
  compressImages: true,
  sidebarCollapsed: false,
  customAccent: 'amber',
  showStarterPrompts: true,
  autoScrollStreaming: true,
  schemaMigrationVersion: 4,
};

function migrateProviderRecord(
  provider: ProviderConfig,
  stripLegacyUnconfiguredDefaults: boolean
): ProviderConfig {
  const apiKeys = normalizeProviderKeys(provider);
  const hasAnyKeys = apiKeys.length > 0;
  let models = Array.isArray(provider.models) ? provider.models : [];

  if (stripLegacyUnconfiguredDefaults && !provider.isCustom && !hasAnyKeys) {
    // Strip old pre-seeded untested non-custom default models so every provider starts clean with 0 models
    models = models.filter((m) => m.isCustom || m.testStatus !== 'untested');
  }

  const logoMeta = provider.isCustom ? {} : getBuiltInProviderLogoMeta(provider.id);

  return {
    ...provider,
    ...logoMeta,
    apiKey: '',
    apiKeys,
    customHeaders: Array.isArray(provider.customHeaders) ? provider.customHeaders : [],
    models,
  };
}

export function createWorkspaceStorage(accountId: string) {
let dbPromise: Promise<IDBPDatabase<DarsAIDB>> | null = null;
function getDb() {
  dbPromise ??= openWorkspaceDb(`${DB_NAME}:${accountId}`, () => {
    void dbPromise?.then((db) => db.close());
    dbPromise = null;
  }).catch((error) => { dbPromise = null; throw error; });
  return dbPromise;
}

async function loadInitialWorkspace(): Promise<{
  providers: ProviderConfig[];
  combos: FallbackCombo[];
  conversations: Conversation[];
  memories: ScopedMemoryItem[];
  memoryReviews: AgentMemoryReviewStates;
  settings: AppSettings;
}> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return {
      providers: createBuiltInProviders(),
      combos: [],
      conversations: [],
      memories: [],
      memoryReviews: {},
      settings: DEFAULT_SETTINGS,
    };
  }

  const db = await getDb();
  const savedSettings = await db.get('settings', 'app');
  const currentSchemaVersion = savedSettings?.schemaMigrationVersion ?? 1;
  const needsV2Migration = currentSchemaVersion < 2;
  const needsV3Migration = currentSchemaVersion < 3;
  const needsV4Migration = currentSchemaVersion < 4;

  let providers = await db.getAll('providers');
  if (providers.length === 0) {
    providers = createBuiltInProviders();
    const tx = db.transaction('providers', 'readwrite');
    for (const p of providers) {
      await tx.store.put(p);
    }
    await tx.done;
  } else {
    const defaults = createBuiltInProviders();
    const existingIds = new Set(providers.map((p) => p.id));
    const missing = defaults.filter((d) => !existingIds.has(d.id));

    providers = providers.map((p) => migrateProviderRecord(p, needsV2Migration));
    providers.push(...missing);

    const builtInOrder = new Map(defaults.map((d, idx) => [d.id, idx]));
    providers.sort((a, b) => {
      const ai = builtInOrder.get(a.id) ?? 999;
      const bi = builtInOrder.get(b.id) ?? 999;
      if (ai !== bi) return ai - bi;
      return a.name.localeCompare(b.name);
    });

    if (needsV2Migration || needsV3Migration || missing.length > 0) {
      const tx = db.transaction('providers', 'readwrite');
      for (const p of providers) {
        await tx.store.put(p);
      }
      await tx.done;
    }
  }

  const combos = await db.getAll('combos');
  combos.sort((a, b) => b.updatedAt - a.updatedAt);

  const conversations = await db.getAll('conversations');
  conversations.sort((a, b) => b.updatedAt - a.updatedAt);

  const reviewTx = db.transaction(['memories', 'memoryReviews'], 'readonly');
  const [storedMemories, ...reviews] = await Promise.all([
    reviewTx.objectStore('memories').getAll(),
    ...AGENT_IDS.map((id) => reviewTx.objectStore('memoryReviews').get(id)),
  ]);
  await reviewTx.done;
  const memories = storedMemories.map((item) => normalizeStoredMemory(item, DEFAULT_AGENT));
  memories.sort((a, b) => b.createdAt - a.createdAt);
  const memoryReviews: AgentMemoryReviewStates = Object.fromEntries(AGENT_IDS.map((id, i) => [id, reviews[i]]));

  let storedTheme: ThemePreference | null = null;
  let storedLang: 'en' | 'fa' | null = null;
  if (typeof window !== 'undefined') {
    try {
      const rawTheme = window.localStorage.getItem('darsai-theme');
      if (rawTheme === 'light' || rawTheme === 'dark' || rawTheme === 'system') {
        storedTheme = rawTheme;
      }
      const rawLang = window.localStorage.getItem('darsai-lang');
      if (rawLang === 'en' || rawLang === 'fa') {
        storedLang = rawLang;
      }
    } catch {
      // Ignore storage restrictions in private mode
    }
  }

  const activeTarget = savedSettings?.activeTarget ?? null;

  const settings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...(savedSettings || {}),
    activeTarget,
    ...(needsV4Migration ? { studyMode: 'auto', chatReasoningEffort: undefined } : {}),
    ...(storedTheme ? { theme: storedTheme } : {}),
    ...(storedLang ? { language: storedLang } : {}),
    schemaMigrationVersion: 4,
  };

  if (needsV2Migration || needsV3Migration || needsV4Migration) {
    await db.put('settings', settings, 'app');
  }

  return { providers, combos, conversations, memories, memoryReviews, settings };
}

async function saveProviders(providers: ProviderConfig[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('providers', 'readwrite');
  await tx.store.clear();
  for (const p of providers) {
    await tx.store.put(p);
  }
  await tx.done;
}

async function deleteProviderFromDb(providerId: string): Promise<void> {
  const db = await getDb();
  await db.delete('providers', providerId);
}

async function saveCombo(combo: FallbackCombo): Promise<void> {
  const db = await getDb();
  await db.put('combos', combo);
}

async function deleteComboFromDb(comboId: string): Promise<void> {
  const db = await getDb();
  await db.delete('combos', comboId);
}

async function loadUsageRecords(): Promise<UsageRecord[]> {
  return (await getDb()).getAllFromIndex('usage','by-created');
}

async function saveUsageRecord(record: UsageRecord): Promise<void> {
  await (await getDb()).put('usage',record);
}

async function saveSettings(settings: AppSettings): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem('darsai-theme', settings.theme);
      window.localStorage.setItem('darsai-lang', settings.language);
    } catch {
      // Ignore storage quota/security errors
    }
  }
  try {
    const db = await getDb();
    await db.put('settings', settings, 'app');
  } catch {
    // Allow app to continue cleanly in restricted/private mode
  }
}

async function saveConversation(conv: Conversation): Promise<void> {
  const db = await getDb();
  await db.put('conversations', conv);
}

async function deleteConversationFromDb(conversationId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['conversations', 'messages'], 'readwrite');
  await tx.objectStore('conversations').delete(conversationId);
  const msgStore = tx.objectStore('messages');
  const idx = msgStore.index('by-conversation');
  const keys = await idx.getAllKeys(conversationId);
  for (const k of keys) {
    await msgStore.delete(k);
  }
  await tx.done;
}

async function loadMessagesForConversation(conversationId: string): Promise<ChatMessage[]> {
  const db = await getDb();
  const msgs = await db.getAllFromIndex('messages', 'by-conversation', conversationId);
  msgs.sort((a, b) => a.createdAt - b.createdAt);
  return msgs;
}

async function saveMessage(msg: ChatMessage): Promise<void> {
  const db = await getDb();
  await db.put('messages', msg);
}

async function saveMessagesForConversation(
  conversationId: string,
  messages: ChatMessage[]
): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('messages', 'readwrite');
  const idx = tx.store.index('by-conversation');
  const existingKeys = await idx.getAllKeys(conversationId);
  for (const k of existingKeys) {
    await tx.store.delete(k);
  }
  for (const msg of messages) {
    await tx.store.put(msg);
  }
  await tx.done;
}

async function clearAllChatHistory(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['conversations', 'messages'], 'readwrite');
  await tx.objectStore('conversations').clear();
  await tx.objectStore('messages').clear();
  await tx.done;
}

async function saveMemoryItem(item: ScopedMemoryItem, course: AgentId): Promise<ScopedMemoryItem[]> {
  const db = await getDb();
  const tx = db.transaction(['memories', 'memoryState'], 'readwrite');
  const store = tx.objectStore('memories');
  const rows = await store.getAll();
  if (rows.some((row) => row.id === item.id)) {
    const updated = normalizeStoredMemory(item, course);
    await writeMemory(store, rows, updated);
    await markForgotten(tx.objectStore('memoryState'));
  }
  const latest = await store.getAll();
  await tx.done;
  return latest;
}

async function addScopedMemoryWithinBudget(item: ScopedMemoryItem, course: AgentId, budget: number): Promise<ScopedMemoryItem[] | undefined> {
  const db = await getDb();
  const tx = db.transaction('memories', 'readwrite');
  const rows = await tx.store.getAll();
  const normalized = normalizeStoredMemory(item, course);
  const available = budget > 0 && (memorySlotsForAgent(rows, course, budget) > 0 || matchingMemory(rows, normalized).length > 0);
  if (available) await writeMemory(tx.store, rows, normalized);
  const latest = available ? await tx.store.getAll() : undefined;
  await tx.done;
  return latest;
}

async function recordSuccessfulAgentMemoryTurn(params: {
  agentId: AgentId;
  settings: AgentMemorySettings;
  userText?: string;
  userCreatedAt: number;
  candidates?: ExtractedMemoryCandidate[];
}): Promise<{ state?: AgentMemoryReviewState; added: ScopedMemoryItem[]; memories: ScopedMemoryItem[] }> {
  const { agentId, settings, userText, userCreatedAt, candidates = [] } = params;
  const db = await getDb();
  const tx = db.transaction(['memories', 'memoryReviews', 'memoryState'], 'readwrite');
  const store = tx.objectStore('memories');
  const reviews = tx.objectStore('memoryReviews');
  const [memories, previous, cutoff] = await Promise.all([store.getAll(), reviews.get(agentId), tx.objectStore('memoryState').get('historyCutoff')]);
  if (userCreatedAt <= (cutoff ?? 0)) {
    await tx.done;
    return { added: [], memories };
  }
  const added: ScopedMemoryItem[] = [];
  for (const candidate of settings.budget > 0 ? deduplicateNewMemories(candidates, []) : []) {
    const item = normalizeStoredMemory(candidate, agentId);
    const matching = matchingMemory(memories, item);
    const identity = memoryKey(item).startsWith('profile:');
    if (matching.some((row) => !row.enabled || (row.updatedAt > userCreatedAt && row.source === 'manual') ||
      sameMemoryValue(row, item))) continue;
    if (matching.length ? !identity : memorySlotsForAgent(memories, agentId, settings.budget) === 0) continue;
    await writeMemory(store, memories, item);
    added.push(item);
  }
  const state = advanceAgentMemoryReview({ agentId, settings, state: previous, memories, userText });
  await reviews.put(state, agentId);
  await tx.done;
  return { state, added, memories };
}

async function saveMemoriesBatch(items: ScopedMemoryItem[], course: AgentId): Promise<ScopedMemoryItem[]> {
  const db = await getDb();
  const tx = db.transaction('memories', 'readwrite');
  const rows = await tx.store.getAll();
  for (const item of [...items].sort((a, b) => a.updatedAt - b.updatedAt)) {
    await writeMemory(tx.store, rows, normalizeStoredMemory(item, course));
  }
  await tx.done;
  return rows;
}

async function deleteMemoryItem(memoryId: string): Promise<ScopedMemoryItem[]> {
  const db = await getDb();
  const tx = db.transaction(['memories', 'memoryState'], 'readwrite');
  const store = tx.objectStore('memories');
  const rows = await store.getAll();
  const target = rows.find((item) => item.id === memoryId);
  if (target) {
    for (const item of matchingMemory(rows, normalizeStoredMemory(target, DEFAULT_AGENT))) await store.delete(item.id);
    await markForgotten(tx.objectStore('memoryState'));
  }
  const latest = await store.getAll();
  await tx.done;
  return latest;
}

async function clearAllMemories(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['memories', 'memoryReviews', 'memoryState'], 'readwrite');
  await Promise.all([tx.objectStore('memories').clear(), tx.objectStore('memoryReviews').clear(), markForgotten(tx.objectStore('memoryState'))]);
  await tx.done;
}

async function loadTurnMemory() {
  const db = await getDb();
  const tx = db.transaction(['memories', 'memoryState'], 'readonly');
  const [rows, cutoff] = await Promise.all([tx.objectStore('memories').getAll(), tx.objectStore('memoryState').get('historyCutoff')]);
  await tx.done;
  return { memories: rows.map((row) => normalizeStoredMemory(row, DEFAULT_AGENT)), cutoff: cutoff ?? 0 };
}

return {
  addScopedMemoryWithinBudget, clearAllChatHistory, clearAllMemories, deleteComboFromDb, deleteConversationFromDb,
  deleteMemoryItem, deleteProviderFromDb, loadInitialWorkspace, loadMessagesForConversation, loadTurnMemory,
  loadUsageRecords, recordSuccessfulAgentMemoryTurn, saveCombo, saveConversation, saveMemoriesBatch,
  saveMemoryItem, saveMessage, saveMessagesForConversation, saveProviders, saveSettings, saveUsageRecord,
};
}

function normalizeStoredMemory(item: ScopedMemoryItem, agentId: AgentId): ScopedMemoryItem {
  const normalized = { ...item, content: normalizeLegacyMemoryContent(item.content).trim() };
  return { ...normalized, agentId: memoryScope(normalized, agentId) };
}

function matchingMemory(rows: ScopedMemoryItem[], incoming: ScopedMemoryItem) {
  return rows.filter((row) => row.id === incoming.id ||
    (memoryScope(row, DEFAULT_AGENT) === incoming.agentId && memoryKey(row) === memoryKey(incoming)));
}

async function writeMemory(store: { delete(id: string): Promise<void>; put(item: ScopedMemoryItem): Promise<string> }, rows: ScopedMemoryItem[], incoming: ScopedMemoryItem) {
  for (const item of matchingMemory(rows, incoming)) {
    if (item.id !== incoming.id) await store.delete(item.id);
    rows.splice(rows.indexOf(item), 1);
  }
  await store.put(incoming);
  rows.push(incoming);
}

async function markForgotten(store: { get(key: 'historyCutoff'): Promise<number | undefined>; put(value: number, key: 'historyCutoff'): Promise<'historyCutoff'> }) {
  await store.put(Math.max(Date.now(), (await store.get('historyCutoff')) ?? 0), 'historyCutoff');
}

function cleanBackupBaseUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    url.username = ''; url.password = ''; url.search = ''; url.hash = '';
    return url.href.replace(/\/$/, '');
  } catch { return ''; }
}

export function buildBackupPayload(
  providers: ProviderConfig[],
  combos: FallbackCombo[],
  includeKeys: boolean,
  memories: MemoryItem[] = [],
  extra?: Pick<
    BackupPayload,
    'conversations' | 'messagesByConversation' | 'settings' | 'usageRecords'
  >
): BackupPayload {
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    includesKeys: includeKeys,
    providers: providers.map((p) => {
      const keys = normalizeProviderKeys(p);
      return {
        ...p,
        apiKey: '',
        apiKeys: includeKeys ? keys : [],
        customHeaders: includeKeys ? p.customHeaders : [],
        corsProxyUrl: undefined,
        baseUrl: includeKeys ? p.baseUrl : cleanBackupBaseUrl(p.baseUrl),
      };
    }),
    combos,
    memories,
    ...(extra?.conversations ? { conversations: extra.conversations } : {}),
    ...(extra?.messagesByConversation
      ? { messagesByConversation: extra.messagesByConversation }
      : {}),
    ...(extra?.settings ? { settings: extra.settings } : {}),
    ...(extra?.usageRecords ? { usageRecords: extra.usageRecords } : {}),
  };
}

export function parseBackupPayload(rawJson: string):
  | {
      ok: true;
      providers: ProviderConfig[];
      combos: FallbackCombo[];
      memories: MemoryItem[];
      conversations?: BackupPayload['conversations'];
      messagesByConversation?: BackupPayload['messagesByConversation'];
      settings?: BackupPayload['settings'];
      usageRecords?: BackupPayload['usageRecords'];
    }
  | {
      ok: false;
      error: string;
    } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<BackupPayload>;
    if (!Array.isArray(parsed.providers)) {
      return { ok: false, error: 'Invalid backup: missing providers array' };
    }
    const validProviders: ProviderConfig[] = parsed.providers
      .filter((p): p is ProviderConfig =>
        Boolean(p && typeof p.id === 'string' && typeof p.name === 'string')
      )
      .map((p) => {
        const rawKeys: ApiKeyEntry[] = Array.isArray(p.apiKeys)
          ? p.apiKeys.filter(
              (k): k is ApiKeyEntry =>
                Boolean(k && typeof k.id === 'string' && typeof k.value === 'string')
            )
          : [];
        const migrated = normalizeProviderKeys({
          ...p,
          apiKey: typeof p.apiKey === 'string' ? p.apiKey : '',
          apiKeys: rawKeys,
        });
        const logoMeta = p.isCustom ? {} : getBuiltInProviderLogoMeta(p.id);
        return {
          ...p,
          ...logoMeta,
          baseUrl: typeof p.baseUrl === 'string' ? p.baseUrl.trim() : '',
          modelsEndpoint: typeof p.modelsEndpoint === 'string' ? p.modelsEndpoint : '/models',
          apiKey: '',
          apiKeys: migrated,
          customHeaders: Array.isArray(p.customHeaders) ? p.customHeaders : [],
          models: Array.isArray(p.models) ? p.models : [],
        };
      });

    const validCombos: FallbackCombo[] = Array.isArray(parsed.combos)
      ? parsed.combos.filter((c): c is FallbackCombo =>
          Boolean(c && typeof c.id === 'string' && Array.isArray(c.steps))
        )
      : [];

    const validMemories: MemoryItem[] = Array.isArray(parsed.memories)
      ? parsed.memories.filter((m): m is MemoryItem =>
          Boolean(m && typeof m.id === 'string' && typeof m.content === 'string')
        )
      : [];

    return {
      ok: true,
      providers: validProviders,
      combos: validCombos,
      memories: validMemories,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : undefined,
      messagesByConversation:
        parsed.messagesByConversation && typeof parsed.messagesByConversation === 'object'
          ? parsed.messagesByConversation
          : undefined,
      settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : undefined,
      usageRecords: Array.isArray(parsed.usageRecords) ? parsed.usageRecords : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse JSON backup',
    };
  }
}

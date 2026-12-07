import type { AgentId, Clarification } from './agents';
import type { UsageRecord } from './usage';

export type Language = 'en' | 'fa';
export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ChatFontSize = 'sm' | 'md' | 'lg';

export type ProviderProtocol =
  | 'gemini-native'
  | 'anthropic-native'
  | 'openai-compatible'
  | 'cloudflare-ai'
  | 'ollama';

export const REASONING_EFFORTS = ['none','minimal','low','medium','high','xhigh','max'] as const;
export type ReasoningEffort = typeof REASONING_EFFORTS[number];
export type StudyRole = 'solver' | 'reviewer' | 'synthesis';
export type StudyRoleConfig = Partial<ComboStep> & { effort?: ReasoningEffort };
export type CourseTeam = { enabled: boolean; collaborate?: boolean; roles: Partial<Record<StudyRole, StudyRoleConfig>> };

export type ModelTestStatus = 'untested' | 'testing' | 'passed' | 'failed';

export type StudyMode =
  | 'auto'
  | 'default'
  | 'concept'
  | 'step-by-step'
  | 'quiz'
  | 'summarize'
  | 'exam-prep'
  | 'exam-night'
  | 'error-check'
  | 'cheat-sheet'
  | 'socratic';

export type ApiKeyStatus = 'active' | 'rate_limited' | 'exhausted' | 'invalid';

export interface ApiKeyEntry {
  id: string;
  label: string;
  value: string;
  enabled: boolean;
  status: ApiKeyStatus;
  cooldownUntil?: number;
  lastError?: string;
  createdAt: number;
}

export interface ModelCapabilities {
  vision: boolean;
  pdf: boolean;
  reasoning: boolean;
}

export interface ModelConfig {
  id: string;
  name: string;
  providerId: string;
  enabled: boolean;
  isCustom?: boolean;
  contextLength?: number;
  maxOutputTokens?: number;
  reasoningEfforts?: ReasoningEffort[];
  catalogPricing?: import('./usage').ModelPricing;
  capabilities: ModelCapabilities;
  testStatus: ModelTestStatus;
  latencyMs?: number;
  lastTestedAt?: number;
  lastError?: string;
  lastErrorCode?: string;
}

export interface CustomHeaderEntry {
  key: string;
  value: string;
}

export interface ProviderConfig {
  id: string;
  managedId?: string;
  name: string;
  shortMark: string;
  logoSlug?: string;
  fallbackLogoSlug?: string;
  invertLogoInDark?: boolean;
  protocol: ProviderProtocol;
  baseUrl: string;
  modelsEndpoint: string;
  chatEndpoint?: string;
  /** Legacy single key field kept for backwards-compatible migration */
  apiKey: string;
  /** Multi-API key pool with automatic failover rotation */
  apiKeys: ApiKeyEntry[];
  accountId?: string;
  customHeaders: CustomHeaderEntry[];
  useCorsProxy: boolean;
  corsProxyUrl?: string;
  isCustom: boolean;
  supportsVisionDefault: boolean;
  supportsPdfDefault: boolean;
  models: ModelConfig[];
}

export interface ComboStep {
  providerId: string;
  modelId: string;
}

export interface FallbackCombo {
  id: string;
  name: string;
  description?: string;
  steps: ComboStep[];
  createdAt: number;
  updatedAt: number;
}

export type ModelIdChange = { providerId: string; oldId: string; newId: string };

export type ActiveTarget =
  | { type: 'model'; providerId: string; modelId: string }
  | { type: 'combo'; comboId: string };

export type MemoryCategory = 'profile' | 'academic' | 'weaknesses' | 'preferences';

export interface MemoryItem {
  id: string;
  content: string;
  category: MemoryCategory;
  enabled: boolean;
  source: 'auto' | 'manual';
  createdAt: number;
  updatedAt: number;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'pdf' | 'text';
  dataUrl?: string;
  textContent?: string;
  width?: number;
  height?: number;
}

export type AppErrorKind =
  | 'offline'
  | 'cors'
  | 'invalid_key'
  | 'quota'
  | 'rate_limit'
  | 'not_found'
  | 'payload_too_large'
  | 'server_outage'
  | 'timeout'
  | 'stream_interrupted'
  | 'file_error'
  | 'storage_error'
  | 'no_model_selected'
  | 'unknown';

export interface AppErrorDetails {
  kind: AppErrorKind;
  statusCode?: number;
  providerId?: string;
  providerName?: string;
  modelId?: string;
  baseUrl?: string;
  latencyMs?: number;
  retryAfterSeconds?: number;
  rawMessage: string;
  rawJson?: string;
}

export interface FallbackNotice {
  fromModel: string;
  fromProvider: string;
  toModel: string;
  toProvider: string;
  reason: string;
}

export interface KeyRotationNotice {
  providerId: string;
  providerName: string;
  fromKeyLabel: string;
  toKeyLabel: string;
  reason: string;
}

export interface MessageBranchVariant {
  id: string;
  content: string;
  reasoning?: string;
  studyProgress?: string;
  modelId?: string;
  reportedModelId?: string;
  providerId?: string;
  providerName?: string;
  latencyMs?: number;
  createdAt: number;
  wasInterrupted?: boolean;
  error?: AppErrorDetails;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  reasoning?: string;
  studyProgress?: string;
  attachments?: AttachmentItem[];
  createdAt: number;
  modelId?: string;
  reportedModelId?: string;
  providerId?: string;
  providerName?: string;
  latencyMs?: number;
  isStreaming?: boolean;
  wasInterrupted?: boolean;
  error?: AppErrorDetails;
  fallbackNotice?: FallbackNotice;
  keyRotationNotice?: KeyRotationNotice;
  clarification?: Clarification;
  replyTo?: { author: 'user' | 'assistant'; excerpt: string; createdAt?: number };
  pinned?: boolean;
  reaction?: string;
  aiReaction?: string;
  unread?: boolean;
  savedMemories?: Array<{ id: string; content: string; category: MemoryCategory }>;
  branches?: MessageBranchVariant[];
  activeBranchIndex?: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  studyMode: StudyMode;
  target?: ActiveTarget;
  agentId?: AgentId;
  pinned?: boolean;
}

export interface AppSettings {
  language: Language;
  theme: ThemePreference;
  fontSize: ChatFontSize;
  sendWithEnter: boolean;
  reducedMotion: boolean;
  activeTarget: ActiveTarget | null;
  chatReasoningEffort?: ReasoningEffort;
  modelEfforts?: Record<string, ReasoningEffort>;
  courseTeams?: Partial<Record<AgentId, CourseTeam>>;
  manualPricing?: Record<string, import('./usage').ModelPricing>;
  agentMemorySettings?: import('./memory-engine').AgentMemorySettingsMap;
  studyMode: StudyMode;
  streamingEnabled: boolean;
  temperature: number;
  maxHistoryMessages: number;
  renderLatex: boolean;
  memoryEnabled: boolean;
  memoryAutoSave: boolean;
  globalCorsProxyUrl: string;
  compressImages: boolean;
  sidebarCollapsed: boolean;
  customAccent?: import('./avatars').AccentPreset;
  agentCustomization?: Partial<Record<AgentId, import('./avatars').AgentAvatarSelection>>;
  customSystemPrompt?: string;
  showStarterPrompts?: boolean;
  autoScrollStreaming?: boolean;
  schemaMigrationVersion?: number;
}

export interface RemoteConfig {
  latestVersion?: string;
  forceUpdate?: boolean;
  announcement?: {
    id: string;
    en: string;
    fa: string;
    link?: string;
  };
}

export interface EntitlementState {
  enabled: boolean;
  active: boolean;
  plan: 'free' | 'pro';
  expiresAt?: number;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  includesKeys: boolean;
  providers: ProviderConfig[];
  combos: FallbackCombo[];
  memories?: MemoryItem[];
  conversations?: Conversation[];
  messagesByConversation?: Record<string, ChatMessage[]>;
  settings?: Partial<AppSettings>;
  usageRecords?: UsageRecord[];
}

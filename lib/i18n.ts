import type { ApiKeyStatus, Language, MemoryCategory, StudyMode } from './types';

export interface Translations {
  appName: string;
  splashSubtitle: string;
  newChat: string;
  searchChats: string;
  searchPlaceholder: string;
  noChatsYet: string;
  today: string;
  yesterday: string;
  earlier: string;
  rename: string;
  delete: string;
  edit: string;
  cancel: string;
  save: string;
  close: string;
  confirm: string;
  back: string;
  settings: string;
  providersAndModels: string;
  smartMemory: string;
  websiteHome: string;
  activeModelsCount: (enabled: number, passed: number) => string;
  lightMode: string;
  darkMode: string;
  systemMode: string;
  installApp: string;
  installOnIOS: string;
  iosInstallTitle: string;
  iosInstallStep1: string;
  iosInstallStep2: string;
  iosInstallStep3: string;
  offlineBanner: string;
  onlineRestoredToast: string;
  otaUpdateReady: string;
  otaReload: string;
  studyModeLabel: string;
  studyModeButtonLabel: string;
  studyModeResetLabel: string;
  studyModes: Record<StudyMode, { label: string; short: string; desc: string }>;
  selectModelOrCombo: string;
  searchModels: string;
  noEnabledModels: string;
  openProviderSetup: string;
  combosSection: string;
  modelsSection: string;
  emptyHeroTitle: string;
  emptyHeroSubtitle: string;
  starterCards: Array<{
    title: string;
    subtitle: string;
    prompt: string;
    mode: StudyMode;
  }>;
  composerPlaceholder: string;
  attachFile: string;
  attachImage: string;
  send: string;
  stop: string;
  dropFilesHere: string;
  visionWarning: string;
  switchToVisionModel: string;
  sendAnyway: string;
  copy: string;
  copied: string;
  regenerate: string;
  editAndResend: string;
  continueGeneration: string;
  studyOnlyBadge: string;
  fallbackSwitched: (toModel: string, fromModel: string, reason: string) => string;
  keyRotatedNotice: (toKeyLabel: string, providerName: string) => string;
  // Error actions
  editProviderKey: string;
  configureCorsProxy: string;
  showOllamaFix: string;
  switchModel: string;
  activateCombo: string;
  retryNow: string;
  retryInSeconds: (s: number) => string;
  testProvider: string;
  startNewChat: string;
  manageStorage: string;
  technicalDetails: string;
  copyError: string;
  ollamaGuideTitle: string;
  ollamaGuideBody: string;
  // Settings Modal Navigation & Plain-Language Descriptions
  settingsTitle: string;
  tabGeneral: string;
  tabProviders: string;
  tabCombos: string;
  tabMemory: string;
  tabBehavior: string;
  tabData: string;
  // General Settings
  generalHeading: string;
  generalSubtitle: string;
  languageLabel: string;
  languageDesc: string;
  themeLabel: string;
  themeDesc: string;
  fontSizeLabel: string;
  fontSizeDesc: string;
  fontSmall: string;
  fontMedium: string;
  fontLarge: string;
  sendWithEnterLabel: string;
  sendWithEnterDesc: string;
  reducedMotionLabel: string;
  reducedMotionDesc: string;
  // Study & Chat Behavior Settings
  behaviorHeading: string;
  behaviorSubtitle: string;
  streamingLabel: string;
  streamingDesc: string;
  temperatureLabel: string;
  temperatureDesc: string;
  tempPrecise: string;
  tempBalanced: string;
  tempCreative: string;
  maxHistoryLabel: string;
  maxHistoryDesc: string;
  renderLatexLabel: string;
  renderLatexDesc: string;
  defaultProxyLabel: string;
  defaultProxyDesc: string;
  compressImagesLabel: string;
  compressImagesDesc: string;
  // Providers Card Grid + Detail + Multi-Key Pool
  providersHeading: string;
  providersSubtitle: string;
  backToProviders: string;
  addCustomProvider: string;
  addCustomProviderDesc: string;
  connectedBadge: string;
  notConfiguredBadge: string;
  providerCardMeta: (keyCount: number, enabledModels: number) => string;
  apiKeysPoolTitle: string;
  apiKeysPoolDesc: string;
  addApiKeyTitle: string;
  keyLabelPlaceholder: string;
  keyValuePlaceholder: string;
  addKeyBtn: string;
  noKeysYet: string;
  keyStatusLabels: Record<ApiKeyStatus, string>;
  resetKeyStatus: string;
  baseUrlLabel: string;
  baseUrlDesc: string;
  modelsEndpointLabel: string;
  accountIdLabel: string;
  customHeadersLabel: string;
  customHeadersDesc: string;
  addHeader: string;
  useCorsProxyLabel: string;
  corsProxyHint: string;
  corsProxyUrlPlaceholder: string;
  importModels: string;
  importingModels: string;
  addCustomModel: string;
  testAll: string;
  testingAll: string;
  testModel: string;
  bulkEnableAll: string;
  bulkDisableAll: string;
  bulkEnablePassed: string;
  bulkDisableFailed: string;
  globalBulkLabel: string;
  statusUntested: string;
  statusTesting: string;
  statusPassed: string;
  statusFailed: string;
  visionCap: string;
  pdfCap: string;
  reasoningCap: string;
  deleteProviderConfirm: string;
  emptyModelsTitle: string;
  emptyModelsDesc: string;
  customProviderFormTitle: string;
  providerNameLabel: string;
  protocolLabel: string;
  createProviderBtn: string;
  customModelFormTitle: string;
  modelIdLabel: string;
  modelDisplayNameLabel: string;
  contextLengthLabel: string;
  addModelBtn: string;
  filterModelsPlaceholder: string;
  // Fallback Combos
  combosHeading: string;
  combosSubtitle: string;
  createComboTitle: string;
  comboNamePlaceholder: string;
  addStepLabel: string;
  saveComboBtn: string;
  activateComboBtn: string;
  noCombosYet: string;
  // Smart Memory
  memoryHeading: string;
  memorySubtitle: string;
  memoryGlobalToggle: string;
  memoryGlobalDesc: string;
  memoryAutoSaveToggle: string;
  memoryAutoSaveDesc: string;
  memoryAddTitle: string;
  memoryAddPlaceholder: string;
  memoryAddBtn: string;
  memorySearchPlaceholder: string;
  memoryAllFilter: string;
  memoryCategories: Record<MemoryCategory, string>;
  memorySourceAuto: string;
  memorySourceManual: string;
  memoryEmpty: string;
  memoryClearAll: string;
  memoryClearAllConfirm: string;
  memorySavedToast: (content: string) => string;
  memoryViewBtn: string;
  memoryUndoBtn: string;
  memoryUndoneToast: string;
  // Data & Backup
  dataHeading: string;
  dataSubtitle: string;
  backupTitle: string;
  backupDesc: string;
  exportWithoutKeys: string;
  exportWithKeys: string;
  importBackupBtn: string;
  storageTitle: string;
  storageDesc: string;
  clearChatHistory: string;
  clearChatConfirm: string;
  // Toasts
  modelsImportedToast: (count: number) => string;
  bulkActionToast: string;
  backupExportedToast: string;
  backupImportedToast: string;
  historyClearedToast: string;
  corsProxyEnabledToast: string;
  keyAddedToast: string;
  // Public Landing Page (/)
  landing: {
    navHome: string;
    navFeatures: string;
    navProviders: string;
    navHowItWorks: string;
    navAbout: string;
    navOpenChat: string;
    trustPill: string;
    heroLine1: string;
    heroLine2: string;
    heroSubhead: string;
    heroPrimaryCta: string;
    heroInstallCta: string;
    stats: Array<{
      value: number;
      prefix?: string;
      suffix: string;
      label: string;
      staticDisplay?: string;
    }>;
    marqueeKicker: string;
    featuresTitle: string;
    featuresSubtitle: string;
    bento: {
      failoverTitle: string;
      failoverDesc: string;
      failoverSimulateBtn: string;
      failoverKey1: string;
      failoverKey2: string;
      failoverLimit: string;
      failoverHealthy: string;
      failoverStreamText: string;
      composerTitle: string;
      composerDesc: string;
      composerModes: Array<{
        mode: StudyMode;
        label: string;
        prompt: string;
        output: string;
      }>;
      memoryTitle: string;
      memoryDesc: string;
      memoryChips: Array<{
        id: string;
        label: string;
        category: string;
      }>;
      pwaTitle: string;
      pwaDesc: string;
      pwaInstallHint: string;
      pwaDirectBadge: string;
    };
    howTitle: string;
    howSubtitle: string;
    steps: Array<{
      num: string;
      title: string;
      desc: string;
    }>;
    aboutTitle: string;
    aboutLead: string;
    aboutBody: string;
    aboutPoints: Array<{ title: string; desc: string }>;
    ctaTitle: string;
    ctaSubhead: string;
    footerNote: string;
  };
}

const en: Translations = {
  appName: 'PIMXSTUDY',
  splashSubtitle: 'Preparing your study workspace...',
  newChat: 'New Study Chat',
  searchChats: 'Search chats',
  searchPlaceholder: 'Search conversations by title...',
  noChatsYet: 'No study sessions yet',
  today: 'Today',
  yesterday: 'Yesterday',
  earlier: 'Earlier',
  rename: 'Rename',
  delete: 'Delete',
  edit: 'Edit',
  cancel: 'Cancel',
  save: 'Save',
  close: 'Close',
  confirm: 'Confirm',
  back: 'Back',
  settings: 'Settings',
  providersAndModels: 'Providers & APIs',
  smartMemory: 'Smart Memory',
  websiteHome: 'Product Overview',
  activeModelsCount: (enabled, passed) =>
    passed > 0 ? `${enabled} enabled · ${passed} verified` : `${enabled} enabled`,
  lightMode: 'Light',
  darkMode: 'Dark',
  systemMode: 'System',
  installApp: 'Install App',
  installOnIOS: 'Add to Home Screen',
  iosInstallTitle: 'Install PIMXSTUDY on iPhone / iPad',
  iosInstallStep1: 'Tap the Share button in Safari’s bottom toolbar.',
  iosInstallStep2: 'Scroll down and tap "Add to Home Screen".',
  iosInstallStep3: 'Tap "Add" to launch PIMXSTUDY straight into Study Chat.',
  offlineBanner: 'You are offline — reading cached history only.',
  onlineRestoredToast: 'Connection restored. You can continue studying.',
  otaUpdateReady: 'A new version of PIMXSTUDY is ready.',
  otaReload: 'Update Now',
  studyModeLabel: 'Study Mode',
  studyModeButtonLabel: 'Mode',
  studyModeResetLabel: 'Return to Standard Tutor',
  studyModes: {
    auto: {
      label: 'Auto (Adaptive)',
      short: 'Auto',
      desc: 'Automatically selects the best solving or tutoring strategy for your question.',
    },
    'exam-night': {
      label: 'Exam Night',
      short: 'Exam Night',
      desc: 'High-yield survival guide & rapid review for exam night.',
    },
    default: {
      label: 'Standard Tutor',
      short: 'Tutor',
      desc: 'Balanced academic guidance for everyday homework and questions.',
    },
    concept: {
      label: 'Deep Concept',
      short: 'Concept',
      desc: 'Builds intuition from first principles with clear analogies and recaps.',
    },
    'step-by-step': {
      label: 'Step-by-Step Solver',
      short: 'Step-by-Step',
      desc: 'Numbers every derivation step, theorem used, and final verification.',
    },
    quiz: {
      label: 'Quiz Me',
      short: 'Quiz',
      desc: 'Creates exam drills and checks your answers with progressive hints.',
    },
    summarize: {
      label: 'Summarizer',
      short: 'Summary',
      desc: 'Distills notes, PDFs, or chapters into crisp formulas and exam takeaways.',
    },
    'exam-prep': {
      label: 'Exam Prep',
      short: 'Exam',
      desc: 'High-yield exam problems, point breakdown, and common pitfalls.',
    },
    'error-check': {
      label: 'Error Checker',
      short: 'Check',
      desc: 'Finds the first mistake in your solution, explains why, and fixes it.',
    },
    'cheat-sheet': {
      label: 'Formula Sheet',
      short: 'Formulas',
      desc: 'Compact table of formulas, units, conditions, and sign rules.',
    },
    socratic: {
      label: 'Socratic Coach',
      short: 'Socratic',
      desc: 'Guides you with short targeted hints without spoiling the final answer.',
    },
  },
  selectModelOrCombo: 'Select Model or Combo',
  searchModels: 'Filter enabled models or combos...',
  noEnabledModels: 'No models imported yet. Open Providers & APIs to import your models.',
  openProviderSetup: 'Configure Providers & APIs',
  combosSection: 'Fallback Combos',
  modelsSection: 'Models',
  emptyHeroTitle: 'Focused academic study, on your own keys.',
  emptyHeroSubtitle:
    'Ask homework, math, physics, programming, or exam-prep questions. Upload textbook photos, PDFs, or code files.',
  starterCards: [
    {
      title: 'Solve a calculus problem',
      subtitle: 'Step-by-step integration with LaTeX derivations',
      prompt:
        'Solve ∫ x² eˣ dx step by step using integration by parts, format all steps in LaTeX, and verify by differentiating the result.',
      mode: 'step-by-step',
    },
    {
      title: 'Explain a physics concept',
      subtitle: 'Intuition behind Faraday’s law and Lenz’s law',
      prompt:
        'Explain Faraday’s Law of electromagnetic induction and Lenz’s Law from first principles using a clear mental model and real-world example.',
      mode: 'concept',
    },
    {
      title: 'Debug & learn algorithms',
      subtitle: 'Time complexity analysis and clean implementation',
      prompt:
        'Explain how Dijkstra’s shortest-path algorithm works, why it fails with negative edge weights, and write a clean Python implementation with complexity analysis.',
      mode: 'concept',
    },
    {
      title: 'Quiz me for an exam',
      subtitle: '5 progressive multiple-choice & short-answer drills',
      prompt:
        'Quiz me on organic chemistry functional groups with 5 progressive questions. Ask one question at a time and wait for my answer before giving feedback.',
      mode: 'quiz',
    },
  ],
  composerPlaceholder: 'Ask an academic question, paste an equation, or drop study files...',
  attachFile: 'Attach document or code',
  attachImage: 'Attach image or photo',
  send: 'Send',
  stop: 'Stop',
  dropFilesHere: 'Drop images, PDFs, or code files to attach',
  visionWarning:
    'This model is marked as text-only. Images may be rejected or ignored.',
  switchToVisionModel: 'Switch to Vision Model',
  sendAnyway: 'Send Anyway',
  copy: 'Copy',
  copied: 'Copied',
  regenerate: 'Regenerate',
  editAndResend: 'Edit',
  continueGeneration: 'Continue',
  studyOnlyBadge: 'Study-Only Tutor',
  fallbackSwitched: (toModel, fromModel, reason) =>
    `Switched to ${toModel} because ${fromModel} returned ${reason}.`,
  keyRotatedNotice: (toKeyLabel, providerName) =>
    `Automatically rotated to backup key (${toKeyLabel}) on ${providerName}.`,
  editProviderKey: 'Edit Provider Keys',
  configureCorsProxy: 'Enable CORS Proxy',
  showOllamaFix: 'Show Local Setup Fix',
  switchModel: 'Switch Model',
  activateCombo: 'Configure Fallback Combo',
  retryNow: 'Retry Now',
  retryInSeconds: (s) => `Retry in ${s}s`,
  testProvider: 'Test Provider',
  startNewChat: 'Start New Chat',
  manageStorage: 'Manage Storage',
  technicalDetails: 'Technical Details',
  copyError: 'Copy Error',
  ollamaGuideTitle: 'Allow Browser Requests to Local Ollama',
  ollamaGuideBody:
    'Start Ollama with OLLAMA_ORIGINS="*" (macOS/Linux: OLLAMA_ORIGINS="*" ollama serve) so your browser can reach http://localhost:11434 directly.',
  settingsTitle: 'Settings',
  tabGeneral: 'General & Appearance',
  tabProviders: 'Providers & APIs',
  tabCombos: 'Fallback Combos',
  tabMemory: 'Smart Memory',
  tabBehavior: 'Study & Chat Behavior',
  tabData: 'Data & Backup',
  generalHeading: 'General & Appearance',
  generalSubtitle: 'Personalize language, visual theme, reading comfort, and keyboard behavior.',
  languageLabel: 'Interface Language',
  languageDesc: 'Switch menus, layout direction (LTR / RTL), and error guides between English and Persian.',
  themeLabel: 'Color Theme',
  themeDesc: 'Choose crisp porcelain Light mode, rich obsidian Dark mode, or match your device automatically.',
  fontSizeLabel: 'Chat Reading Size',
  fontSizeDesc: 'Adjust the text size of tutor explanations and equations for comfortable long study sessions.',
  fontSmall: 'Small',
  fontMedium: 'Medium',
  fontLarge: 'Large',
  sendWithEnterLabel: 'Send message with Enter',
  sendWithEnterDesc: 'Press Enter to send immediately and Shift+Enter for a new line. Turn off if you write multi-line formulas.',
  reducedMotionLabel: 'Reduce Animations',
  reducedMotionDesc: 'Disables rotating composer beams and spring transitions for maximum battery life or motion sensitivity.',
  behaviorHeading: 'Study & Chat Behavior',
  behaviorSubtitle: 'Control how responses stream, how focused answers are, and how much history is sent.',
  streamingLabel: 'Stream answers word by word',
  streamingDesc: 'Shows explanations live as the model writes them. Turn off to wait for the full completed answer.',
  temperatureLabel: 'Answer Style (Creativity)',
  temperatureDesc: 'Lower values keep math and science derivations strict and deterministic; higher values allow creative analogies.',
  tempPrecise: 'Precise',
  tempBalanced: 'Balanced',
  tempCreative: 'Creative',
  maxHistoryLabel: 'Conversation Memory Window',
  maxHistoryDesc: 'Limits how many recent messages are sent with each turn to save API tokens and stay focused.',
  renderLatexLabel: 'Auto-render LaTeX Math',
  renderLatexDesc: 'Formats equations written with $...$ and $$...$$ into crisp textbook-grade mathematical notation.',
  defaultProxyLabel: 'Default CORS Proxy Endpoint',
  defaultProxyDesc: 'Used only when a provider has CORS Proxy enabled because its API blocks direct browser requests.',
  compressImagesLabel: 'Smart Image Compression',
  compressImagesDesc: 'Resizes large textbook photos to 1600px max before sending to save bandwidth and avoid upload size errors.',
  providersHeading: 'Providers & APIs',
  providersSubtitle: 'Add multiple API keys per provider for seamless failover rotation, then import your real models.',
  backToProviders: 'Back to Providers',
  addCustomProvider: 'Add Custom Provider',
  addCustomProviderDesc: 'Connect any OpenAI-compatible, Gemini, Anthropic, or self-hosted endpoint.',
  connectedBadge: 'Connected',
  notConfiguredBadge: 'Not Configured',
  providerCardMeta: (keys, models) => `${keys} keys · ${models} enabled models`,
  apiKeysPoolTitle: 'API Key Pool & Auto-Rotation',
  apiKeysPoolDesc: 'Add multiple keys for this provider. If a key hits a rate limit (429), quota (402), or error, PIMXSTUDY rotates to the next key automatically without interrupting your chat.',
  addApiKeyTitle: 'Add API Key',
  keyLabelPlaceholder: 'Label (e.g. Key 1 - Personal)',
  keyValuePlaceholder: 'Paste your API key...',
  addKeyBtn: 'Add Key',
  noKeysYet: 'No API keys added yet. Add at least one key to import models and start studying.',
  keyStatusLabels: {
    active: 'Active',
    rate_limited: 'Rate Limited',
    exhausted: 'Exhausted',
    invalid: 'Invalid',
  },
  resetKeyStatus: 'Reset Status',
  baseUrlLabel: 'Base URL',
  baseUrlDesc: 'Root API endpoint for this provider. Edit only if using a custom gateway or mirror.',
  modelsEndpointLabel: 'Models Endpoint',
  accountIdLabel: 'Cloudflare Account ID',
  customHeadersLabel: 'Custom HTTP Headers',
  customHeadersDesc: 'Optional extra headers sent with every request (for example organization or routing headers).',
  addHeader: 'Add Header',
  useCorsProxyLabel: 'Route through CORS Proxy',
  corsProxyHint: 'Turn this on if your browser reports a CORS error when connecting directly to this provider.',
  corsProxyUrlPlaceholder: '/api/proxy (built-in stateless)',
  importModels: 'Import Models',
  importingModels: 'Importing...',
  addCustomModel: 'Add Custom Model',
  testAll: 'Test All',
  testingAll: 'Testing...',
  testModel: 'Test',
  bulkEnableAll: 'Enable All',
  bulkDisableAll: 'Disable All',
  bulkEnablePassed: 'Enable Only Working',
  bulkDisableFailed: 'Disable Failed',
  globalBulkLabel: 'Global Bulk Controls',
  statusUntested: 'Untested',
  statusTesting: 'Testing...',
  statusPassed: 'Passed',
  statusFailed: 'Failed',
  visionCap: 'Vision',
  pdfCap: 'PDF',
  reasoningCap: 'Reasoning',
  deleteProviderConfirm: 'Delete this custom provider?',
  emptyModelsTitle: 'No models added for this provider yet',
  emptyModelsDesc: 'PIMXSTUDY never ships fake or hardcoded models. Import live models using your API key, or add a model ID manually.',
  customProviderFormTitle: 'Add Custom Provider',
  providerNameLabel: 'Provider Name',
  protocolLabel: 'API Protocol',
  createProviderBtn: 'Create Provider',
  customModelFormTitle: 'Add Custom Model',
  modelIdLabel: 'Model ID',
  modelDisplayNameLabel: 'Display Name (optional)',
  contextLengthLabel: 'Context Length (optional)',
  addModelBtn: 'Add Model',
  filterModelsPlaceholder: 'Search models by ID or name...',
  combosHeading: 'Fallback Combos',
  combosSubtitle: 'Chain models across different providers. If one provider hits an outage or quota limit, PIMXSTUDY switches automatically.',
  createComboTitle: 'Create Fallback Combo',
  comboNamePlaceholder: 'Combo name (e.g. Fast Free Study Chain)',
  addStepLabel: 'Add Model Step',
  saveComboBtn: 'Save Combo',
  activateComboBtn: 'Use Active',
  noCombosYet: 'No fallback combos yet. Import models first, then create a priority chain.',
  memoryHeading: 'Smart Memory',
  memorySubtitle: 'Helps PIMXSTUDY remember your grade, subjects, weak topics, and preferred teaching style across every chat — stored locally on your device.',
  memoryGlobalToggle: 'Enable Smart Memory',
  memoryGlobalDesc: 'Include your enabled memories in every study session so you never have to repeat your background.',
  memoryAutoSaveToggle: 'Auto-save facts from chat',
  memoryAutoSaveDesc: 'Allow the tutor to detect enduring academic info (like your name, grade, or weak topics) and save it automatically.',
  memoryAddTitle: 'Add a memory manually',
  memoryAddPlaceholder: 'e.g. Grade 12 student focusing on calculus & electromagnetism...',
  memoryAddBtn: 'Save Memory',
  memorySearchPlaceholder: 'Search saved memories...',
  memoryAllFilter: 'All',
  memoryCategories: {
    profile: 'Profile',
    academic: 'Academic',
    weaknesses: 'Weaknesses & Goals',
    preferences: 'Preferences',
  },
  memorySourceAuto: 'Auto',
  memorySourceManual: 'Manual',
  memoryEmpty: 'No memories saved yet. Add facts above or mention your study goals in chat.',
  memoryClearAll: 'Clear All Memory',
  memoryClearAllConfirm: 'Delete every saved memory permanently?',
  memorySavedToast: (content) => `Saved to memory: ${content}`,
  memoryViewBtn: 'View',
  memoryUndoBtn: 'Undo',
  memoryUndoneToast: 'Memory removed.',
  dataHeading: 'Data & Backup',
  dataSubtitle: 'All chats, keys, models, and memories live strictly in your browser’s IndexedDB storage.',
  backupTitle: 'Export & Import Backup',
  backupDesc: 'Save your providers, fallback combos, and smart memories as a portable JSON file.',
  exportWithoutKeys: 'Export Without Keys (Safe)',
  exportWithKeys: 'Export With Keys (Encrypted/Private)',
  importBackupBtn: 'Import JSON Backup',
  storageTitle: 'Local Browser Storage (IndexedDB)',
  storageDesc: 'Clear old chat transcripts if you want to free space on your device. Provider keys and memories remain intact.',
  clearChatHistory: 'Clear Chat History',
  clearChatConfirm: 'Clear all conversations and attachments?',
  modelsImportedToast: (count) =>
    count > 0 ? `Imported ${count} new model${count === 1 ? '' : 's'}.` : 'All fetched models are already imported.',
  bulkActionToast: 'Model selection updated.',
  backupExportedToast: 'Backup JSON downloaded.',
  backupImportedToast: 'Backup imported successfully.',
  historyClearedToast: 'Chat history cleared.',
  corsProxyEnabledToast: 'CORS Proxy enabled for this provider.',
  keyAddedToast: 'API key added to rotation pool.',
  landing: {
    navHome: 'Home',
    navFeatures: 'Features',
    navProviders: 'Providers',
    navHowItWorks: 'How It Works',
    navAbout: 'About',
    navOpenChat: 'Launch Chat',
    trustPill: 'Powered by 15+ AI Providers',
    heroLine1: 'Study Intelligence',
    heroLine2: 'Designed For Focus',
    heroSubhead:
      'Connect your own API keys across 15+ frontier & local AI providers, rotate backup keys automatically, and master math, science, and code in a calm local-first study workspace.',
    heroPrimaryCta: 'Open Study Chat',
    heroInstallCta: 'Install PWA',
    stats: [
      { value: 15, suffix: '+', label: 'AI Providers' },
      { value: 0, suffix: 'ms', label: 'Local-First Storage' },
      { value: 100, suffix: '%', label: 'Study-Only Focus' },
      { value: 24, suffix: '/7', label: 'Auto Key Failover' },
    ],
    marqueeKicker: 'Bring your own keys to 15 built-in & unlimited custom providers',
    featuresTitle: 'Engineered for deep focus, not endless noise.',
    featuresSubtitle:
      'Every interaction is crafted for students who want unstoppable API reliability, textbook-grade math, and total ownership of their data.',
    bento: {
      failoverTitle: 'Multi-Key Auto-Failover',
      failoverDesc:
        'Attach multiple API keys per provider or chain fallback combos. Hit a 429 rate limit mid-session and PIMXSTUDY swaps seamlessly without dropping a single word.',
      failoverSimulateBtn: 'Simulate 429 Switch',
      failoverKey1: 'Key #1 · Primary',
      failoverKey2: 'Key #2 · Backup',
      failoverLimit: '429 Rate Limit',
      failoverHealthy: '200 OK · Streaming',
      failoverStreamText: '∫ x² eˣ dx = eˣ(x² − 2x + 2) + C',
      composerTitle: 'Living Study Composer',
      composerDesc:
        'Switch teaching modes directly inside the composer. Watch the adaptive beam and tutor rubric shift instantly to match your task.',
      composerModes: [
        {
          mode: 'concept',
          label: 'Concept',
          prompt: 'Why does Lenz’s law carry a minus sign?',
          output: 'Induced current opposes flux change to preserve conservation of energy: ε = −dΦ/dt.',
        },
        {
          mode: 'step-by-step',
          label: 'Step-by-Step',
          prompt: 'Solve ∫ x² eˣ dx with full derivation.',
          output: 'Step 1: Set u = x², dv = eˣ dx. Step 2: Apply ∫ u dv = uv − ∫ v du twice.',
        },
        {
          mode: 'quiz',
          label: 'Quiz',
          prompt: 'Drill me on Dijkstra’s time complexity.',
          output: 'Q1: With a binary min-heap on V nodes and E edges, what is the tight bound?',
        },
        {
          mode: 'summarize',
          label: 'Summary',
          prompt: 'Distill Chapter 4 thermodynamics notes.',
          output: '3 Core Laws · ΔU = Q − W · Carnot efficiency η = 1 − T_c / T_h.',
        },
      ],
      memoryTitle: 'Smart Student Memory',
      memoryDesc:
        'Remembers your grade, weak topics, and preferred explanation style locally in IndexedDB. Toggle, edit, or delete any fact anytime.',
      memoryChips: [
        { id: 'name', label: 'Name: Ali', category: 'Profile' },
        { id: 'grade', label: 'Grade 12 Science', category: 'Academic' },
        { id: 'weak', label: 'Strengthen Integrals', category: 'Goal' },
        { id: 'style', label: 'Concise Numerical Answers', category: 'Preference' },
      ],
      pwaTitle: 'Installable PWA Everywhere',
      pwaDesc:
        'Install on iPhone, Android, or Desktop in seconds. Launching from your home screen skips marketing and opens directly into /chat with offline history.',
      pwaInstallHint: 'Direct launch to /chat · Works offline for history',
      pwaDirectBadge: 'Home Screen → /chat',
    },
    howTitle: 'Up and studying in three simple steps.',
    howSubtitle: 'Zero sign-up walls, zero fake hardcoded models, and full control from minute one.',
    steps: [
      {
        num: '01',
        title: 'Add your API keys',
        desc: 'Open Settings → Providers & APIs, pick from 15+ official providers, and add one or multiple backup API keys.',
      },
      {
        num: '02',
        title: 'Import & auto-test live models',
        desc: 'Fetch real models directly from the provider API, run instant health checks, and enable only working ones.',
      },
      {
        num: '03',
        title: 'Study with personal memory',
        desc: 'Choose a living Study Mode in the composer, drop textbook photos or PDFs, and let Smart Memory adapt to you.',
      },
    ],
    aboutTitle: 'About PIMXSTUDY',
    aboutLead:
      'Students deserve a calm, distraction-free study desk without mandatory subscriptions or server tracking.',
    aboutBody:
      'PIMXSTUDY is a free, privacy-first study companion running strictly in your browser. By pairing your own API keys (including free tiers and local Ollama models) with automatic key failover, bilingual Persian/English RTL typography, and transparent student memory, it puts academic mastery back in your hands.',
    aboutPoints: [
      {
        title: 'Zero Mandatory Subscriptions',
        desc: 'Talk directly to official provider APIs with your own keys, free tiers, or local Ollama models.',
      },
      {
        title: 'Bilingual From the Ground Up',
        desc: 'Crafted equally for Persian (Vazirmatn RTL) and English (LTR) with isolated LaTeX math and code blocks.',
      },
      {
        title: 'Private On Your Device',
        desc: 'Chats, API keys, attachments, and memories stay in your local IndexedDB with portable JSON backups.',
      },
    ],
    ctaTitle: 'Ready for a calmer study session?',
    ctaSubhead: 'Launch the distraction-free study workspace or install PIMXSTUDY straight to your home screen.',
    footerNote: 'PIMXSTUDY — Minimalist Study-Only AI Tutor',
  },
};

const fa: Translations = {
  appName: 'PIMXSTUDY',
  splashSubtitle: 'در حال آماده‌سازی فضای مطالعه...',
  newChat: 'گفتگوی مطالعه جدید',
  searchChats: 'جستجو در گفتگوها',
  searchPlaceholder: 'جستجوی گفتگو بر اساس عنوان...',
  noChatsYet: 'هنوز جلسه مطالعه‌ای ثبت نشده است',
  today: 'امروز',
  yesterday: 'دیروز',
  earlier: 'گذشته',
  rename: 'تغییر نام',
  delete: 'حذف',
  edit: 'ویرایش',
  cancel: 'انصراف',
  save: 'ذخیره',
  close: 'بستن',
  confirm: 'تایید',
  back: 'بازگشت',
  settings: 'تنظیمات',
  providersAndModels: 'ارائه‌دهندگان و کلیدها',
  smartMemory: 'حافظه هوشمند',
  websiteHome: 'معرفی محصول',
  activeModelsCount: (enabled, passed) =>
    passed > 0 ? `${enabled} فعال · ${passed} تاییدشده` : `${enabled} مدل فعال`,
  lightMode: 'روشن',
  darkMode: 'تیره',
  systemMode: 'سیستم',
  installApp: 'نصب اپلیکیشن',
  installOnIOS: 'افزودن به صفحه اصلی',
  iosInstallTitle: 'نصب PIMXSTUDY روی آیفون و آیپد',
  iosInstallStep1: 'در نوار پایین مرورگر سافاری روی دکمه اشتراک‌گذاری (Share) بزنید.',
  iosInstallStep2: 'به پایین بروید و گزینه «Add to Home Screen» را انتخاب کنید.',
  iosInstallStep3: 'روی «Add» بزنید تا PIMXSTUDY مستقیم در محیط چت مطالعه باز شود.',
  offlineBanner: 'اتصال اینترنت قطع است — فقط مطالعه تاریخچه ذخیره شده ممکن است.',
  onlineRestoredToast: 'اتصال اینترنت برقرار شد. می‌توانید به مطالعه ادامه دهید.',
  otaUpdateReady: 'نسخه جدید PIMXSTUDY آماده است.',
  otaReload: 'بروزرسانی',
  studyModeLabel: 'حالت مطالعه',
  studyModeButtonLabel: 'حالت',
  studyModeResetLabel: 'بازگشت به حالت عادی',
  studyModes: {
    auto: {
      label: 'خودکار (هوشمند)',
      short: 'خودکار',
      desc: 'مدل با تحلیل پرسش شما، بهترین روش آموزش، حل گام‌به‌گام یا خلاصه‌سازی را خودکار برمی‌گزیند.',
    },
    'exam-night': {
      label: 'شب امتحان',
      short: 'شب امتحان',
      desc: 'جزوهٔ فشرده، نکات قطعی و مرور سریع برای شب امتحان.',
    },
    default: {
      label: 'عادی (معلم استاندارد)',
      short: 'عادی',
      desc: 'پاسخ‌گویی متعادل و آموزشی برای سوالات روزمره درسی و تمرین‌ها.',
    },
    concept: {
      label: 'توضیح مفهومی',
      short: 'مفهومی',
      desc: 'آموزش عمیق از پایه با مثال‌های شهودی، رفع ابهام و جمع‌بندی.',
    },
    'step-by-step': {
      label: 'حل گام‌به‌گام',
      short: 'گام‌به‌گام',
      desc: 'شماره‌گذاری دقیق مراحل حل، ذکر فرمول‌ها و بررسی صحت پاسخ نهایی.',
    },
    quiz: {
      label: 'آزمون و کوییز',
      short: 'آزمون',
      desc: 'طراحی سوالات امتحانی مرحله‌به‌مرحله و ارزیابی پاسخ شما با راهنمایی.',
    },
    summarize: {
      label: 'خلاصه‌ساز جزوه',
      short: 'خلاصه‌ساز',
      desc: 'تبدیل جزوه، PDF یا متن درسی به نکات کلیدی، فرمول‌ها و خلاصه امتحانی.',
    },
    'exam-prep': {
      label: 'آمادگی امتحان',
      short: 'امتحان',
      desc: 'نمونه‌سؤال امتحانی با بارم‌بندی، نکته‌های کلیدی و دام‌های رایج.',
    },
    'error-check': {
      label: 'غلط‌یاب راه‌حل',
      short: 'غلط‌یاب',
      desc: 'یافتن دقیق اولین خطای راه‌حل شما، علت آن و اصلاح مرحله‌به‌مرحله.',
    },
    'cheat-sheet': {
      label: 'فرمول‌نامه سریع',
      short: 'فرمول‌ها',
      desc: 'جدول فشردهٔ فرمول‌ها، واحدها، شرط‌های کاربرد و قرارداد علامت.',
    },
    socratic: {
      label: 'آموزش سقراطی',
      short: 'سقراطی',
      desc: 'هدایت با پرسش و سرنخ کوتاه بدون لو دادن مستقیم جواب نهایی.',
    },
  },
  selectModelOrCombo: 'انتخاب مدل یا ترکیب',
  searchModels: 'جستجوی مدل‌های فعال یا ترکیب‌ها...',
  noEnabledModels: 'هنوز مدلی وارد نشده است. از بخش ارائه‌دهندگان و کلیدها مدل‌ها را ایمپورت کنید.',
  openProviderSetup: 'تنظیم ارائه‌دهندگان و کلیدها',
  combosSection: 'ترکیب‌های جایگزینی',
  modelsSection: 'مدل‌ها',
  emptyHeroTitle: 'فضای مطالعه متمرکز، با کلید API خودتان.',
  emptyHeroSubtitle:
    'سوالات درسی، ریاضی، فیزیک، برنامه‌نویسی یا آمادگی آزمون بپرسید. عکس تمرین دست‌نویس، صفحه کتاب، PDF یا کد ارسال کنید.',
  starterCards: [
    {
      title: 'حل گام‌به‌گام ریاضی',
      subtitle: 'انتگرال‌گیری جزءبه‌جزء همراه با فرمول‌های LaTeX',
      prompt:
        'انتگرال ∫ x² eˣ dx را به‌صورت گام‌به‌گام با روش جزءبه‌جزء حل کن، همه مراحل را با LaTeX بنویس و با مشتق‌گیری پاسخ را بررسی کن.',
      mode: 'step-by-step',
    },
    {
      title: 'توضیح مفهومی فیزیک',
      subtitle: 'درک شهودی قانون القای فارادی و قانون لنز',
      prompt:
        'قانون القای الکترومغناطیسی فارادی و قانون لنز را از پایه و با یک تصویر ذهنی شفاف و مثال واقعی توضیح بده.',
      mode: 'concept',
    },
    {
      title: 'آموزش و دیباگ الگوریتم',
      subtitle: 'تحلیل پیچیدگی زمانی و پیاده‌سازی تمیز پایتون',
      prompt:
        'الگوریتم کوتاه‌ترین مسیر دایکسترا چگونه کار می‌کند، چرا با یال‌های منفی به خطا می‌خورد و پیاده‌سازی تمیز آن در پایتون چیست؟',
      mode: 'concept',
    },
    {
      title: 'آزمون تمرینی امتحانی',
      subtitle: '۵ سوال تدریجی برای محک زدن تسلط درسی',
      prompt:
        'از من درباره گروه‌های عاملی شیمی آلی ۵ سوال تمرینی تدریجی بپرس. هر بار فقط یک سوال بپرس و منتظر پاسخ من بمان.',
      mode: 'quiz',
    },
  ],
  composerPlaceholder: 'سوال درسی خود را بنویسید، فرمول وارد کنید یا فایل جزوه را اینجا رها کنید...',
  attachFile: 'پیوست فایل، PDF یا کد',
  attachImage: 'پیوست عکس یا تصویر تمرین',
  send: 'ارسال',
  stop: 'توقف',
  dropFilesHere: 'تصویر، PDF یا فایل کد را اینجا رها کنید',
  visionWarning:
    'این مدل فقط متنی است و ممکن است تصویر پیوست‌شده را نپذیرد یا نادیده بگیرد.',
  switchToVisionModel: 'تغییر به مدل تصویری',
  sendAnyway: 'ارسال با همین مدل',
  copy: 'کپی',
  copied: 'کپی شد',
  regenerate: 'تولید مجدد',
  editAndResend: 'ویرایش',
  continueGeneration: 'ادامه پاسخ',
  studyOnlyBadge: 'فقط مطالعه و آموزش',
  fallbackSwitched: (toModel, fromModel, reason) =>
    `مدل ${fromModel} خطای ${reason} داد؛ پاسخ به‌صورت خودکار با ${toModel} ادامه یافت.`,
  keyRotatedNotice: (toKeyLabel, providerName) =>
    `کلید API بعدی (${toKeyLabel}) در ${providerName} به‌صورت خودکار جایگزین شد.`,
  editProviderKey: 'ویرایش کلیدهای ارائه‌دهنده',
  configureCorsProxy: 'فعال‌سازی پراکسی CORS',
  showOllamaFix: 'راهنمای رفع خطای لوکال',
  switchModel: 'تغییر مدل',
  activateCombo: 'تنظیم ترکیب جایگزین',
  retryNow: 'تلاش مجدد',
  retryInSeconds: (s) => `تلاش مجدد تا ${s} ثانیه`,
  testProvider: 'تست ارائه‌دهنده',
  startNewChat: 'شروع گفتگوی جدید',
  manageStorage: 'مدیریت حافظه محلی',
  technicalDetails: 'جزئیات فنی',
  copyError: 'کپی خطا',
  ollamaGuideTitle: 'فعال‌سازی دسترسی مرورگر به Ollama لوکال',
  ollamaGuideBody:
    'برای اتصال مستقیم مرورگر به http://localhost:11434، برنامه Ollama را با متغیر OLLAMA_ORIGINS="*" اجرا کنید.',
  settingsTitle: 'تنظیمات',
  tabGeneral: 'عمومی و ظاهر',
  tabProviders: 'ارائه‌دهندگان و کلیدها',
  tabCombos: 'ترکیب‌ها و جایگزینی',
  tabMemory: 'حافظه هوشمند',
  tabBehavior: 'تنظیمات چت و مطالعه',
  tabData: 'حافظه محلی و بکاپ',
  generalHeading: 'عمومی و ظاهر',
  generalSubtitle: 'زبان برنامه، تم رنگی، اندازه متن مطالعه و رفتار صفحه‌کلید را تنظیم کنید.',
  languageLabel: 'زبان رابط کاربری',
  languageDesc: 'تغییر کامل زبان منوها، جهت صفحه‌بندی (راست‌به‌چپ / چپ‌به‌راست) و پیام‌های راهنما.',
  themeLabel: 'پوسته و رنگ محیط',
  themeDesc: 'انتخاب تم روشن، تیره یا هماهنگ‌سازی خودکار با تنظیمات سیستم عامل شما.',
  fontSizeLabel: 'اندازه نوشته در گفتگو',
  fontSizeDesc: 'اندازه متن پاسخ‌های معلم و فرمول‌ها را برای راحتی چشم در مطالعه طولانی تنظیم کنید.',
  fontSmall: 'کوچک',
  fontMedium: 'متوسط',
  fontLarge: 'بزرگ',
  sendWithEnterLabel: 'ارسال پیام با کلید Enter',
  sendWithEnterDesc: 'با زدن Enter پیام ارسال می‌شود و Shift+Enter خط جدید می‌سازد. برای نوشتن فرمول چندخطی می‌توانید خاموش کنید.',
  reducedMotionLabel: 'کاهش انیمیشن‌ها',
  reducedMotionDesc: 'انیمیشن نور متحرک کادر پیام و حرکت‌های فنری را برای صرفه‌جویی در باتری یا راحتی بیشتر غیرفعال می‌کند.',
  behaviorHeading: 'تنظیمات چت و مطالعه',
  behaviorSubtitle: 'نحوه نمایش پاسخ‌ها، میزان خلاقیت معلم و تعداد پیام‌های ارسالی به مدل را کنترل کنید.',
  streamingLabel: 'نمایش کلمه‌به‌کلمه پاسخ (Streaming)',
  streamingDesc: 'پاسخ را هم‌زمان با نوشته شدن نمایش می‌دهد. در صورت خاموش بودن، کل پاسخ یک‌جا نمایش داده می‌شود.',
  temperatureLabel: 'سبک پاسخ‌گویی (خلاقیت)',
  temperatureDesc: 'مقدار کمتر برای حل دقیق ریاضی و فیزیک مناسب است؛ مقدار بالاتر مثال‌ها و توضیح‌های متنوع‌تر می‌سازد.',
  tempPrecise: 'دقیق',
  tempBalanced: 'متعادل',
  tempCreative: 'خلاق',
  maxHistoryLabel: 'تعداد پیام‌های ارسالی تاریخچه',
  maxHistoryDesc: 'مشخص می‌کند چند پیام آخر گفتگو همراه سوال جدید ارسال شود تا مصرف توکن API بهینه بماند.',
  renderLatexLabel: 'نمایش خودکار فرمول‌های ریاضی (LaTeX)',
  renderLatexDesc: 'فرمول‌های بین $...$ و $$...$$ را به شکل تمیز و کتابی رندر می‌کند.',
  defaultProxyLabel: 'آدرس پیش‌فرض پراکسی CORS',
  defaultProxyDesc: 'تنها زمانی استفاده می‌شود که برای یک ارائه‌دهنده گزینه پراکسی CORS را روشن کرده باشید.',
  compressImagesLabel: 'فشرده‌سازی هوشمند تصاویر',
  compressImagesDesc: 'عکس‌های حجیم کتاب و دفتر را پیش از ارسال به حداکثر ۱۶۰۰ پیکسل کاهش می‌دهد تا سریع‌تر ارسال شوند.',
  providersHeading: 'ارائه‌دهندگان و کلیدها',
  providersSubtitle: 'کارت هر ارائه‌دهنده را انتخاب کنید، چند کلید API برای جایگزینی خودکار اضافه کنید و مدل‌های واقعی را ایمپورت نمایید.',
  backToProviders: 'بازگشت به لیست ارائه‌دهندگان',
  addCustomProvider: 'افزودن ارائه‌دهنده سفارشی',
  addCustomProviderDesc: 'اتصال به هر سرویس سازگار با OpenAI، جمینی، کلود یا سرور شخصی شما.',
  connectedBadge: 'متصل',
  notConfiguredBadge: 'تنظیم نشده',
  providerCardMeta: (keys, models) => `${keys} کلید · ${models} مدل فعال`,
  apiKeysPoolTitle: 'استخر کلیدهای API و چرخش خودکار',
  apiKeysPoolDesc: 'می‌توانید چند کلید API اضافه کنید. اگر کلید اول به محدودیت درخواست (429)، اتمام اعتبار (402) یا خطا بخورد، PIMXSTUDY بی‌وقفه سراغ کلید بعدی می‌رود.',
  addApiKeyTitle: 'افزودن کلید API جدید',
  keyLabelPlaceholder: 'نام کلید (مثلاً کلید ۱ - شخصی)',
  keyValuePlaceholder: 'کلید API خود را اینجا جای‌گذاری کنید...',
  addKeyBtn: 'افزودن کلید',
  noKeysYet: 'هنوز کلید API ثبت نشده است. حداقل یک کلید اضافه کنید تا مدل‌ها را ایمپورت نمایید.',
  keyStatusLabels: {
    active: 'فعال',
    rate_limited: 'محدودیت موقت',
    exhausted: 'اتمام اعتبار',
    invalid: 'نامعتبر',
  },
  resetKeyStatus: 'بازنشانی وضعیت',
  baseUrlLabel: 'آدرس پایه (Base URL)',
  baseUrlDesc: 'آدرس اصلی سرور API این ارائه‌دهنده؛ فقط در صورت استفاده از آدرس واسط یا شخصی تغییر دهید.',
  modelsEndpointLabel: 'مسیر لیست مدل‌ها',
  accountIdLabel: 'شناسه اکانت کلودفلر (Account ID)',
  customHeadersLabel: 'هدرهای سفارشی HTTP',
  customHeadersDesc: 'هدرهای اختیاری که همراه هر درخواست ارسال می‌شوند (در صورت نیاز سرور یا روتر).',
  addHeader: 'افزودن هدر',
  useCorsProxyLabel: 'ارسال از طریق پراکسی CORS',
  corsProxyHint: 'اگر مرورگر هنگام اتصال مستقیم به این سرویس خطای CORS می‌دهد، این گزینه را روشن کنید.',
  corsProxyUrlPlaceholder: '/api/proxy (پراکسی داخلی بدون ذخیره کلید)',
  importModels: 'ایمپورت مدل‌ها',
  importingModels: 'در حال دریافت...',
  addCustomModel: 'افزودن مدل دستی',
  testAll: 'تست همه',
  testingAll: 'در حال تست...',
  testModel: 'تست',
  bulkEnableAll: 'فعال‌سازی همه',
  bulkDisableAll: 'غیرفعال‌سازی همه',
  bulkEnablePassed: 'فقط مدل‌های سالم',
  bulkDisableFailed: 'خاموش کردن خطادارها',
  globalBulkLabel: 'عملیات گروهی سراسری',
  statusUntested: 'تست نشده',
  statusTesting: 'در حال تست...',
  statusPassed: 'سالم',
  statusFailed: 'ناموفق',
  visionCap: 'تصویر',
  pdfCap: 'PDF',
  reasoningCap: 'استدلال',
  deleteProviderConfirm: 'این ارائه‌دهنده سفارشی حذف شود؟',
  emptyModelsTitle: 'هنوز مدلی برای این ارائه‌دهنده ثبت نشده است',
  emptyModelsDesc: 'PIMXSTUDY هیچ مدل جعلی یا از پیش‌ساخته ندارد. با کلید API خود مدل‌های واقعی را ایمپورت کنید یا شناسه مدل را دستی وارد نمایید.',
  customProviderFormTitle: 'افزودن ارائه‌دهنده سفارشی',
  providerNameLabel: 'نام ارائه‌دهنده',
  protocolLabel: 'پروتکل API',
  createProviderBtn: 'ساخت ارائه‌دهنده',
  customModelFormTitle: 'افزودن مدل دستی',
  modelIdLabel: 'شناسه دقیق مدل (Model ID)',
  modelDisplayNameLabel: 'نام نمایشی (اختیاری)',
  contextLengthLabel: 'ظرفیت متن (اختیاری)',
  addModelBtn: 'افزودن مدل',
  filterModelsPlaceholder: 'جستجو در نام یا شناسه مدل...',
  combosHeading: 'ترکیب‌ها و جایگزینی (Fallback Combos)',
  combosSubtitle: 'مدل‌هایی از ارائه‌دهندگان مختلف را به ترتیب اولویت بچینید تا در زمان قطعی یا محدودیت، پاسخ خودکار ادامه یابد.',
  createComboTitle: 'ساخت ترکیب جایگزینی جدید',
  comboNamePlaceholder: 'نام ترکیب (مثلاً زنجیره مطالعه سریع)',
  addStepLabel: 'افزودن مرحله مدل',
  saveComboBtn: 'ذخیره ترکیب',
  activateComboBtn: 'انتخاب به‌عنوان فعال',
  noCombosYet: 'هنوز ترکیبی نساخته‌اید. ابتدا مدل‌ها را ایمپورت کنید و سپس زنجیره اولویت بسازید.',
  memoryHeading: 'حافظه هوشمند',
  memorySubtitle: 'به معلم کمک می‌کند پایه تحصیلی، رشته، نقاط ضعف و سبک آموزش دلخواه شما را در تمام گفتگوها به یاد داشته باشد — ذخیره کاملاً محلی روی دستگاه شما.',
  memoryGlobalToggle: 'فعال بودن حافظه هوشمند',
  memoryGlobalDesc: 'اطلاعات فعال این فهرست به‌صورت خودکار در هر جلسه مطالعه لحاظ می‌شود تا مجبور به تکرار نباشید.',
  memoryAutoSaveToggle: 'ذخیره خودکار اطلاعات از گفتگو',
  memoryAutoSaveDesc: 'اجازه می‌دهد وقتی نام، پایه تحصیلی، درس‌های دشوار یا سبک آموزش دلخواهتان را در چت می‌گویید، خودکار ذخیره شود.',
  memoryAddTitle: 'افزودن مورد جدید به حافظه',
  memoryAddPlaceholder: 'مثلاً: دانش‌آموز پایه دوازدهم تجربی، توضیحات کوتاه با مثال عددی دوست دارد...',
  memoryAddBtn: 'ذخیره در حافظه',
  memorySearchPlaceholder: 'جستجو در حافظه ذخیره‌شده...',
  memoryAllFilter: 'همه',
  memoryCategories: {
    profile: 'پروفایل',
    academic: 'درسی',
    weaknesses: 'نقاط ضعف و اهداف',
    preferences: 'ترجیحات',
  },
  memorySourceAuto: 'خودکار',
  memorySourceManual: 'دستی',
  memoryEmpty: 'هنوز موردی در حافظه ذخیره نشده است. از بالا اضافه کنید یا در گفتگو درباره هدف درسی‌تان بنویسید.',
  memoryClearAll: 'پاک‌سازی کل حافظه',
  memoryClearAllConfirm: 'تمام اطلاعات ذخیره شده در حافظه هوشمند حذف شوند؟',
  memorySavedToast: (content) => `در حافظه ذخیره شد: ${content}`,
  memoryViewBtn: 'مشاهده',
  memoryUndoBtn: 'حذف',
  memoryUndoneToast: 'از حافظه حذف شد.',
  dataHeading: 'حافظه محلی و بکاپ',
  dataSubtitle: 'تمام گفتگوها، کلیدها، مدل‌ها و حافظه هوشمند فقط در IndexedDB مرورگر خودتان نگهداری می‌شوند.',
  backupTitle: 'پشتیبان‌گیری و بازیابی (JSON)',
  backupDesc: 'تنظیمات ارائه‌دهندگان، ترکیب‌های جایگزینی و حافظه هوشمند را به شکل فایل JSON ذخیره یا بازیابی کنید.',
  exportWithoutKeys: 'خروجی بدون کلیدها (امن)',
  exportWithKeys: 'خروجی همراه کلیدها (شخصی)',
  importBackupBtn: 'وارد کردن فایل بکاپ',
  storageTitle: 'فضای ذخیره‌سازی مرورگر (IndexedDB)',
  storageDesc: 'در صورت نیاز می‌توانید تاریخچه گفتگوهای قدیمی را پاک کنید. کلیدها و حافظه هوشمند حفظ می‌شوند.',
  clearChatHistory: 'پاک‌سازی تاریخچه گفتگوها',
  clearChatConfirm: 'همه گفتگوها و فایل‌های پیوست حذف شوند؟',
  modelsImportedToast: (count) =>
    count > 0 ? `${count} مدل جدید ایمپورت شد.` : 'همه مدل‌های دریافتی قبلاً اضافه شده بودند.',
  bulkActionToast: 'وضعیت مدل‌ها بروزرسانی شد.',
  backupExportedToast: 'فایل بکاپ دانلود شد.',
  backupImportedToast: 'بکاپ با موفقیت بازیابی شد.',
  historyClearedToast: 'تاریخچه گفتگوها پاک شد.',
  corsProxyEnabledToast: 'پراکسی CORS برای این ارائه‌دهنده فعال شد.',
  keyAddedToast: 'کلید API به استخر چرخش خودکار اضافه شد.',
  landing: {
    navHome: 'خانه',
    navFeatures: 'امکانات',
    navProviders: 'ارائه‌دهندگان',
    navHowItWorks: 'نحوه کار',
    navAbout: 'درباره ما',
    navOpenChat: 'شروع چت',
    trustPill: 'متصل به ۱۵+ ارائه‌دهنده برتر هوش مصنوعی',
    heroLine1: 'هوش مصنوعیِ درسی',
    heroLine2: 'ساخته‌شده برای تمرکز واقعی',
    heroSubhead:
      'کلیدهای API خودتان را از بیش از ۱۵ ارائه‌دهنده برتر و مدل‌های لوکال وصل کنید، از چرخش خودکار کلیدهای پشتیبان بهره ببرید و بدون حواس‌پرتی ریاضی، فیزیک و برنامه‌نویسی بخوانید.',
    heroPrimaryCta: 'شروع مطالعه رایگان',
    heroInstallCta: 'نصب روی گوشی',
    stats: [
      { value: 15, suffix: '+', label: 'ارائه‌دهنده هوش مصنوعی' },
      { value: 0, suffix: 'ms', label: 'ذخیره محلی بدون سرور' },
      { value: 100, suffix: '%', label: 'تمرکز صرفاً درسی' },
      { value: 24, suffix: '/7', label: 'چرخش خودکار کلیدها' },
    ],
    marqueeKicker: 'اتصال مستقیم با کلید خودتان به ۱۵ ارائه‌دهنده رسمی و سرویس‌های سفارشی',
    featuresTitle: 'طراحی‌شده برای تمرکز عمیق، نه شلوغی.',
    featuresSubtitle:
      'هر جزئیات برای دانش‌آموزان و دانشجویانی ساخته شده که پایداری بی‌وقفه، فرمول‌نویسی دقیق و حریم خصوصی واقعی می‌خواهند.',
    bento: {
      failoverTitle: 'چرخش خودکار چند کلید API',
      failoverDesc:
        'برای هر سرویس چند کلید پشتیبان ثبت کنید. در لحظه خطای ۴۲۹ یا محدودیت درخواست، کلید بعدی بدون قطع شدن حتی یک کلمه جایگزین می‌شود.',
      failoverSimulateBtn: 'شبیه‌سازی خطای ۴۲۹',
      failoverKey1: 'کلید #۱ · اصلی',
      failoverKey2: 'کلید #۲ · پشتیبان',
      failoverLimit: '۴۲۹ محدودیت نرخ',
      failoverHealthy: '۲۰۰ سالم · در حال پاسخ',
      failoverStreamText: '∫ x² eˣ dx = eˣ(x² − 2x + 2) + C',
      composerTitle: 'کادر پیام زنده با حالت‌های مطالعه',
      composerDesc:
        'حالت آموزش را مستقیماً داخل کادر پیام انتخاب کنید و ببینید پرتو نوری و سبک پاسخ‌گویی معلم در لحظه با نیاز درسی شما هماهنگ می‌شود.',
      composerModes: [
        {
          mode: 'concept',
          label: 'مفهومی',
          prompt: 'چرا در قانون لنز همیشه علامت منفی داریم؟',
          output: 'جریان القایی با تغییر شار مخالفت می‌کند تا قانون پایستگی انرژی نقض نشود: ε = −dΦ/dt',
        },
        {
          mode: 'step-by-step',
          label: 'گام‌به‌گام',
          prompt: 'انتگرال ∫ x² eˣ dx را مرحله‌به‌مرحله حل کن.',
          output: 'گام ۱: قرار می‌دهیم u = x² و dv = eˣ dx. گام ۲: فرمول جزءبه‌جزء را دو بار اعمال می‌کنیم.',
        },
        {
          mode: 'quiz',
          label: 'آزمون',
          prompt: 'از پیچیدگی الگوریتم دایکسترا سوال بپرس.',
          output: 'سوال ۱: با هرم دودویی روی V راس و E یال، پیچیدگی زمانی دقیق چقدر است؟',
        },
        {
          mode: 'summarize',
          label: 'خلاصه‌ساز',
          prompt: 'نکات فصل ۴ ترمودینامیک را خلاصه کن.',
          output: '۳ قانون کلیدی · ΔU = Q − W · بازده کارنو η = 1 − T_c / T_h',
        },
      ],
      memoryTitle: 'حافظه هوشمند دانش‌آموز',
      memoryDesc:
        'پایه تحصیلی، نقاط ضعف و سبک پاسخ دلخواه شما را کاملاً محلی در دستگاه به یاد می‌سپارد و هر زمان قابل ویرایش یا خاموش کردن است.',
      memoryChips: [
        { id: 'name', label: 'نام: علی', category: 'پروفایل' },
        { id: 'grade', label: 'دوازدهم تجربی', category: 'درسی' },
        { id: 'weak', label: 'تقویت انتگرال', category: 'هدف' },
        { id: 'style', label: 'پاسخ کوتاه و عددی', category: 'ترجیح' },
      ],
      pwaTitle: 'اپلیکیشن قابل نصب همه‌جا (PWA)',
      pwaDesc:
        'در چند ثانیه روی آیفون، اندروید و دسکتاپ نصب کنید. پس از نصب، با لمس آیکون صفحه اصلی مستقیماً وارد فضای خلوت /chat می‌شوید.',
      pwaInstallHint: 'ورود مستقیم به /chat · مشاهده آفلاین تاریخچه',
      pwaDirectBadge: 'صفحه اصلی ← چت مطالعه',
    },
    howTitle: 'در سه قدم ساده مطالعه را شروع کنید.',
    howSubtitle: 'بدون ثبت‌نام اجباری، بدون مدل‌های جعلی و با کنترل کامل از دقیقه اول.',
    steps: [
      {
        num: '۱',
        title: 'افزودن کلیدهای API',
        desc: 'وارد تنظیمات ← ارائه‌دهندگان شوید، از میان ۱۵+ سرویس رسمی انتخاب کنید و یک یا چند کلید پشتیبان ثبت نمایید.',
      },
      {
        num: '۲',
        title: 'ایمپورت و تست خودکار مدل‌ها',
        desc: 'مدل‌های واقعی را مستقیم از API دریافت کنید، با یک کلیک سلامتشان را بسنجید و فقط مدل‌های سالم را فعال نمایید.',
      },
      {
        num: '۳',
        title: 'مطالعه هوشمند با حافظه شخصی',
        desc: 'حالت مطالعه دلخواه را انتخاب کنید، عکس تمرین یا PDF بفرستید و بگذارید حافظه هوشمند با شما هماهنگ شود.',
      },
    ],
    aboutTitle: 'درباره ما',
    aboutLead:
      'یادگیری عمیق نباید گروگان اشتراک‌های سنگین، سرورهای ردیاب یا چت‌بات‌های پرحاشیه باشد.',
    aboutBody:
      'PIMXSTUDY یک همراه مطالعه رایگان، سریع و محلی است که کاملاً روی گوشی و مرورگر خودتان اجرا می‌شود. با ترکیب کلیدهای API خودتان (شامل سهمیه‌های رایگان و مدل‌های لوکال Ollama)، چرخش خودکار کلیدهای پشتیبان، تایپوگرافی استاندارد فارسی با فونت وزیرمتن و حافظه شفاف، یک میز مطالعه آرام برای تسلط واقعی در اختیار دارید.',
    aboutPoints: [
      {
        title: 'بدون اشتراک اجباری و واسطه',
        desc: 'اتصال مستقیم به API رسمی ارائه‌دهندگان با کلید خودتان یا مدل‌های لوکال بدون کارمزد اضافه.',
      },
      {
        title: 'طراحی بومی فارسی و انگلیسی',
        desc: 'تایپوگرافی دقیق وزیرمتن راست‌به‌چپ همراه با جداسازی تمیز فرمول‌های LaTeX و بلوک‌های کد.',
      },
      {
        title: 'حریم خصوصی کامل روی دستگاه',
        desc: 'تمام گفتگوها، کلیدها و حافظه فقط در IndexedDB دستگاه شما می‌ماند و قابل بکاپ‌گیری JSON است.',
      },
    ],
    ctaTitle: 'آماده یک جلسه مطالعه آرام و پربازده هستید؟',
    ctaSubhead: 'همین حالا وارد فضای مطالعه شوید یا PIMXSTUDY را به شکل اپلیکیشن روی صفحه اصلی نصب کنید.',
    footerNote: 'PIMXSTUDY — دستیار هوشمند و متمرکز مطالعه',
  },
};

export function getTranslations(lang: Language): Translations {
  return lang === 'fa' ? fa : en;
}

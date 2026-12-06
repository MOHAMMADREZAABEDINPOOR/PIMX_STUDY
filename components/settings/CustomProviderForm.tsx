'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { getTranslations } from '@/lib/i18n';
import { normalizeEndpointPath, normalizeProviderEndpoint, type CustomProtocol } from '@/lib/provider-endpoints';
import { createCustomProvider } from '@/lib/providers-registry';
import type { Language, ProviderConfig } from '@/lib/types';
import { resolveComposerDir } from '@/lib/utils';
import styles from './provider-settings.module.css';
import { AnimatedSelect } from '../ui/AnimatedSelect';

interface Props {
  language: Language;
  onCancel: () => void;
  onCreate: (provider: ProviderConfig) => void;
}

export function CustomProviderForm({ language, onCancel, onCreate }: Props) {
  const t = getTranslations(language);
  const fa = language === 'fa';
  const [name, setName] = useState('');
  const [protocol, setProtocol] = useState<CustomProtocol>('auto');
  const [wire, setWire] = useState<'openai-compatible' | 'anthropic-native'>('openai-compatible');
  const [baseUrl, setBaseUrl] = useState('');
  const [modelsPath, setModelsPath] = useState('/models');
  const [chatPath, setChatPath] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');
  const defaultChatPath = wire === 'anthropic-native' ? '/messages' : '/chat/completions';

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    let created: ProviderConfig;
    try {
      if (!name.trim() || name.trim().length > 80 || apiKey.length > 4096) throw new Error('Check the provider name and key length.');
      const endpoint = normalizeProviderEndpoint(baseUrl, protocol, wire);
      created = createCustomProvider({
        ...endpoint,
        name,
        modelsEndpoint: normalizeEndpointPath(modelsPath, '/models'),
        chatEndpoint: protocol === 'api' ? normalizeEndpointPath(chatPath, defaultChatPath) : undefined,
        useCorsProxy: false,
        apiKey,
      });
    } catch (cause) {
      setError(fa ? 'نام، نشانی پایه (HTTPS یا مدل محلی) و مسیرهای API را بررسی کن. کلید یا پارامتر را در نشانی پایه نگذار.' : cause instanceof Error ? cause.message : 'Check your provider settings.');
      return;
    }
    onCreate(created);
  }

  return (
    <section className={styles.panelScope} aria-labelledby="custom-provider-heading">
      <button type="button" onClick={onCancel} className={styles.button}>
        <ArrowLeft size={15} aria-hidden="true" className="rtl:rotate-180" /> {t.backToProviders}
      </button>
      <header className="mb-4 mt-5">
        <h3 id="custom-provider-heading" className="text-lg font-semibold text-[var(--text-primary)]">{t.customProviderFormTitle}</h3>
        <p className={styles.hint}>{fa ? 'نشانی اتصال را وارد کن. پس از ذخیره می‌توانی مدل‌ها و قابلیت هر مدل را تنظیم کنی.' : 'Set up the connection first. After saving, add or import models and configure what each one accepts.'}</p>
      </header>
      <form noValidate onSubmit={save} className={styles.form}>
        <div className={styles.fieldGrid}>
          <label className={styles.field}>
            {t.providerNameLabel}
            <input className={styles.input} autoFocus maxLength={80} dir={resolveComposerDir(name, language)} value={name} onChange={(event) => setName(event.target.value)} placeholder="Groq, Together, 9Router" />
          </label>
          <div className={styles.field}>
            <span>{t.protocolLabel}</span>
            <AnimatedSelect
              value={protocol}
              onChange={(val) => setProtocol(val as CustomProtocol)}
              ariaLabel={t.protocolLabel}
              ariaDescribedBy={protocol === 'auto' ? 'provider-protocol-hint' : undefined}
              options={[
                { value: 'auto', label: fa ? 'خودکار (Auto)' : 'Auto' },
                { value: 'api', label: fa ? 'API با مسیر سفارشی' : 'API with a custom path' },
                { value: 'openai-compatible', label: 'OpenAI-compatible' },
                { value: 'anthropic-native', label: 'Anthropic-compatible' },
                { value: 'gemini-native', label: 'Google Gemini' },
                { value: 'ollama', label: 'Ollama' },
              ]}
            />
          </div>
          {protocol === 'auto' && <p className={`${styles.hint} ${styles.full}`} id="provider-protocol-hint">{fa ? 'پروتکل از روی نشانی تشخیص داده می‌شود. برای مقصد ناشناخته، قالب OpenAI امتحان می‌شود.' : 'Uses the URL to infer known protocols and defaults to OpenAI-compatible.'}</p>}
          <label className={styles.field}>
            {t.baseUrlLabel}
            <input className={styles.input} type="text" dir="ltr" maxLength={2048} spellCheck={false} value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.example.com/v1" />
          </label>
          <label className={styles.field}>
            {t.modelsEndpointLabel}
            <input className={styles.input} dir="ltr" maxLength={220} spellCheck={false} value={modelsPath} onChange={(event) => setModelsPath(event.target.value)} placeholder="/models" />
          </label>
          {protocol === 'api' && <>
            <div className={styles.field}>
              <span>{fa ? 'قالب پیام' : 'Message format'}</span>
              <AnimatedSelect
                value={wire}
                onChange={(val) => setWire(val === 'anthropic-native' ? 'anthropic-native' : 'openai-compatible')}
                ariaLabel={fa ? 'قالب پیام' : 'Message format'}
                options={[
                  { value: 'openai-compatible', label: 'OpenAI-compatible' },
                  { value: 'anthropic-native', label: 'Anthropic-compatible' },
                ]}
              />
            </div>
            <label className={styles.field}>
              {fa ? 'مسیر چت نسبت به نشانی پایه' : 'Chat path relative to base URL'}
              <input className={styles.input} dir="ltr" maxLength={220} spellCheck={false} value={chatPath} onChange={(event) => setChatPath(event.target.value)} placeholder={defaultChatPath} />
            </label>
          </>}
          <label className={`${styles.field} ${styles.full}`}>
            {fa ? 'کلید API (اختیاری)' : 'API key (optional)'}
            <input className={styles.input} type="password" autoComplete="off" dir="ltr" maxLength={4096} value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={t.keyValuePlaceholder} />
          </label>
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.formActions}>
          <button type="button" className={styles.button} onClick={onCancel}>{t.cancel}</button>
          <button type="submit" className={styles.primary}>{t.createProviderBtn}</button>
        </div>
      </form>
    </section>
  );
}

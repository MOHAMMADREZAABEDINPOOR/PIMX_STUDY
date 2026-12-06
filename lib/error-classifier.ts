import type { AppErrorDetails, AppErrorKind, Language } from './types';

export interface ClassifyErrorInput {
  error?: unknown;
  statusCode?: number;
  responseBody?: string;
  retryAfterHeader?: string | null;
  providerId?: string;
  providerName?: string;
  modelId?: string;
  baseUrl?: string;
  latencyMs?: number;
  isOffline?: boolean;
  wasStreaming?: boolean;
}

export function parseRetryAfter(header?: string | null): number | undefined {
  if (!header) return undefined;
  const trimmed = header.trim();
  const asNum = Number(trimmed);
  if (!Number.isNaN(asNum) && asNum > 0) {
    return Math.ceil(asNum);
  }
  const asDate = Date.parse(trimmed);
  if (!Number.isNaN(asDate)) {
    const diffSec = Math.ceil((asDate - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : undefined;
  }
  return undefined;
}

export function extractProviderErrorMessage(rawBody?: string): string {
  if (!rawBody) return '';
  try {
    const parsed = JSON.parse(rawBody);
    if (typeof parsed?.error === 'string') return parsed.error;
    if (typeof parsed?.error?.message === 'string') return parsed.error.message;
    if (typeof parsed?.message === 'string') return parsed.message;
    if (Array.isArray(parsed?.errors) && parsed.errors[0]?.message) {
      return String(parsed.errors[0].message);
    }
    return rawBody.slice(0, 300);
  } catch {
    return rawBody.slice(0, 300);
  }
}

export function classifyAppError(input: ClassifyErrorInput): AppErrorDetails {
  const {
    error,
    statusCode,
    responseBody,
    retryAfterHeader,
    providerId,
    providerName,
    modelId,
    baseUrl,
    latencyMs,
    isOffline,
    wasStreaming,
  } = input;

  const errObj = error instanceof Error ? error : undefined;
  const bodyMsg = extractProviderErrorMessage(responseBody);
  const rawMessage = bodyMsg || errObj?.message || (typeof error === 'string' ? error : 'Unknown error');
  const lowerMsg = rawMessage.toLowerCase();

  let kind: AppErrorKind = 'unknown';

  if (isOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    kind = 'offline';
  } else if (errObj?.name === 'AbortError' || lowerMsg.includes('timeout') || lowerMsg.includes('timed out')) {
    kind = wasStreaming ? 'stream_interrupted' : 'timeout';
  } else if (statusCode === 401 || statusCode === 403) {
    kind = 'invalid_key';
  } else if (
    statusCode === 402 ||
    lowerMsg.includes('insufficient_quota') ||
    lowerMsg.includes('insufficient balance') ||
    lowerMsg.includes('billing') ||
    lowerMsg.includes('credit balance') ||
    lowerMsg.includes('quota exceeded')
  ) {
    kind = 'quota';
  } else if (statusCode === 429 || lowerMsg.includes('rate limit') || lowerMsg.includes('too many requests')) {
    kind = 'rate_limit';
  } else if (
    statusCode === 404 ||
    lowerMsg.includes('model not found') ||
    lowerMsg.includes('does not exist')
  ) {
    kind = 'not_found';
  } else if (
    statusCode === 413 ||
    lowerMsg.includes('context_length') ||
    lowerMsg.includes('context length') ||
    lowerMsg.includes('maximum context') ||
    lowerMsg.includes('payload too large') ||
    lowerMsg.includes('too many tokens')
  ) {
    kind = 'payload_too_large';
  } else if (statusCode !== undefined && statusCode >= 500 && statusCode <= 599) {
    kind = 'server_outage';
  } else if (
    !statusCode &&
    (errObj instanceof TypeError ||
      lowerMsg.includes('failed to fetch') ||
      lowerMsg.includes('networkerror') ||
      lowerMsg.includes('load failed') ||
      lowerMsg.includes('cors'))
  ) {
    kind = wasStreaming ? 'stream_interrupted' : 'cors';
  } else if (wasStreaming) {
    kind = 'stream_interrupted';
  }

  return {
    kind,
    statusCode,
    providerId,
    providerName,
    modelId,
    baseUrl,
    latencyMs,
    retryAfterSeconds: parseRetryAfter(retryAfterHeader),
    rawMessage,
    rawJson: responseBody,
  };
}

export interface ErrorPresentation {
  title: string;
  description: string;
  tone: 'danger' | 'warning' | 'neutral';
  codeLabel: string;
}

export function getErrorPresentation(err: AppErrorDetails, lang: Language): ErrorPresentation {
  const isFa = lang === 'fa';
  const statusSuffix = err.statusCode ? `HTTP ${err.statusCode}` : '';

  switch (err.kind) {
    case 'offline':
      return {
        tone: 'warning',
        codeLabel: isFa ? 'آفلاین' : 'OFFLINE',
        title: isFa ? 'اتصال اینترنت قطع شده است' : 'You are offline',
        description: isFa
          ? 'تاریخچه گفتگوهای مطالعه شما به‌صورت محلی در دسترس است. پس از برقراری مجدد اینترنت می‌توانید پیام ارسال کنید.'
          : 'Your local study history remains readable. Reconnect to the internet to send new questions.',
      };
    case 'cors':
      return {
        tone: 'warning',
        codeLabel: 'CORS / NETWORK',
        title: isFa ? 'درخواست توسط CORS مرورگر مسدود شد' : 'Request blocked by browser CORS policy',
        description: isFa
          ? 'این ارائه‌دهنده اجازه درخواست مستقیم از مرورگر را نمی‌دهد یا آدرس پایه در دسترس نیست. می‌توانید پروکسی CORS را فعال کنید یا برای Ollama متغیر OLLAMA_ORIGINS را تنظیم نمایید.'
          : 'This API endpoint does not allow direct browser cross-origin calls or could not be reached. Enable the CORS Proxy for this provider or configure OLLAMA_ORIGINS for local Ollama.',
      };
    case 'invalid_key':
      return {
        tone: 'danger',
        codeLabel: statusSuffix || 'HTTP 401',
        title: isFa ? 'کلید API نامعتبر یا بدون دسترسی است' : 'Invalid or unauthorized API key',
        description: isFa
          ? `کلید API ثبت‌شده برای ${err.providerName ?? 'ارائه‌دهنده'} رد شد. لطفاً کلید خود را بررسی یا جایگزین کنید.`
          : `The API key configured for ${err.providerName ?? 'this provider'} was rejected. Check your key permissions or update it in Provider Settings.`,
      };
    case 'quota':
      return {
        tone: 'warning',
        codeLabel: statusSuffix || 'QUOTA',
        title: isFa ? 'اعتبار یا سهمیه حساب تمام شده است' : 'Quota or billing balance exhausted',
        description: isFa
          ? `حساب ${err.providerName ?? 'ارائه‌دهنده'} اعتبار کافی ندارد. می‌توانید مدل دیگری انتخاب کنید یا از Fallback Combo استفاده نمایید.`
          : `${err.providerName ?? 'This provider'} reported insufficient credit or quota. Switch to another enabled model or activate a Fallback Combo.`,
      };
    case 'rate_limit':
      return {
        tone: 'warning',
        codeLabel: statusSuffix || 'HTTP 429',
        title: isFa ? 'محدودیت نرخ درخواست (Rate Limit)' : 'Rate limit exceeded',
        description: isFa
          ? 'تعداد درخواست‌های اخیر از سقف مجاز ارائه‌دهنده عبور کرده است. چند لحظه صبر کنید یا با یک Combo به مدل پشتیبان سوئیچ کنید.'
          : 'You hit the provider’s request rate limit. Wait for the cooldown timer, retry now, or route through a Fallback Combo.',
      };
    case 'not_found':
      return {
        tone: 'danger',
        codeLabel: statusSuffix || 'HTTP 404',
        title: isFa ? 'مدل یا آدرس API پیدا نشد' : 'Model or endpoint not found',
        description: isFa
          ? `شناسه مدل «${err.modelId ?? 'نامشخص'}» در آدرس ${err.baseUrl ?? ''} یافت نشد. لیست مدل‌ها را دوباره ایمپورت یا تست کنید.`
          : `Model "${err.modelId ?? 'unknown'}" could not be found at ${err.baseUrl ?? 'the configured Base URL'}. Verify the model ID or run a provider test.`,
      };
    case 'payload_too_large':
      return {
        tone: 'warning',
        codeLabel: statusSuffix || 'HTTP 413',
        title: isFa ? 'حجم پیام یا طول کانتکست بیش از حد مجاز است' : 'Payload or context length too large',
        description: isFa
          ? 'پیوست‌ها یا تاریخچه این گفتگو از سقف مجاز مدل فراتر رفته است. گفتگوی جدیدی باز کنید، فایل بزرگ را حذف کنید یا فشرده‌سازی تصویر را روشن نگه دارید.'
          : 'Your attachments or conversation history exceed this model’s limit. Start a new chat, remove large attachments, or keep image compression enabled.',
      };
    case 'server_outage':
      return {
        tone: 'danger',
        codeLabel: statusSuffix || 'HTTP 5XX',
        title: isFa ? 'اختلال موقت در سرور ارائه‌دهنده' : 'Upstream provider server outage',
        description: isFa
          ? `سرور ${err.providerName ?? 'ارائه‌دهنده'} با خطای داخلی پاسخ داد. دوباره تلاش کنید یا موقتاً مدل دیگری انتخاب نمایید.`
          : `${err.providerName ?? 'The provider'} returned an upstream server error. Retry shortly or switch to a backup model.`,
      };
    case 'timeout':
      return {
        tone: 'warning',
        codeLabel: 'TIMEOUT',
        title: isFa ? 'زمان انتظار پاسخ به پایان رسید' : 'Request timed out',
        description: isFa
          ? 'ارائه‌دهنده در زمان مقرر پاسخی ارسال نکرد. اتصال شبکه یا مدل انتخابی را بررسی کنید و دوباره تلاش نمایید.'
          : 'The provider did not respond within the timeout window. Check your connection or try a faster model.',
      };
    case 'stream_interrupted':
      return {
        tone: 'warning',
        codeLabel: 'STREAM',
        title: isFa ? 'جریان پاسخ ناتمام متوقف شد' : 'Response stream interrupted',
        description: isFa
          ? 'بخش دریافت‌شده پاسخ حفظ شده است. می‌توانید ادامه تولید را درخواست کنید یا دوباره تلاش نمایید.'
          : 'The partial response has been preserved above. You can continue or retry the request.',
      };
    case 'no_model_selected':
      return {
        tone: 'neutral',
        codeLabel: isFa ? 'پیکربندی' : 'SETUP',
        title: isFa ? 'مدل فعالی برای این پاسخ انتخاب نشده است' : 'No active model selected for this reply',
        description: isFa
          ? 'از بالای چت یک مدل فعال انتخاب کن. اگر تیم روشن است، انتخاب مدل جمع‌بندی را هم بررسی کن. PIMXSTUDY خودکار مدل دیگری جایگزین نمی‌کند.'
          : 'Select an enabled model at the top of the chat. If the team is on, also check its synthesis model. PIMXSTUDY will not silently choose a different model.',
      };
    case 'file_error':
    case 'storage_error':
      return {
        tone: 'warning',
        codeLabel: err.kind === 'file_error' ? 'FILE' : 'STORAGE',
        title:
          err.kind === 'file_error'
            ? isFa
              ? 'خطا در پردازش فایل پیوست'
              : 'Attachment could not be processed'
            : isFa
              ? 'خطای حافظه محلی مرورگر'
              : 'Local storage limit reached',
        description: isFa && err.rawMessage.startsWith('Selected model does not accept images')
          ? 'این مدل برای تصویر تنظیم نشده است. یک مدل تصویری انتخاب کن، یا اگر سرویس واقعاً تصویر می‌پذیرد گزینهٔ «تصویر» را در تنظیمات همان مدل روشن کن.'
          : isFa && err.rawMessage.startsWith('Selected model cannot read this PDF')
            ? 'این PDF متن قابل استخراج ندارد. مدل پشتیبان PDF انتخاب کن یا عکس صفحه را بفرست.'
            : err.rawMessage,
      };
    default:
      return {
        tone: 'danger',
        codeLabel: statusSuffix || 'ERROR',
        title: isFa ? 'خطا در ارتباط با مدل هوش مصنوعی' : 'Model request failed',
        description: err.rawMessage,
      };
  }
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<{ success: boolean; meta: { changes?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<Array<{ results?: T[]; success: boolean }>>;
}

export interface Env {
  DB: D1Database;
  SITE_URL?: string;
  DARSAI_ADMIN_EMAIL?: string;
  DARSAI_ACCOUNT_KEY?: string;
  DARSAI_SMTP_USER?: string;
  DARSAI_SMTP_APP_PASSWORD?: string;
  DARSAI_SMTP_HOST?: string;
  DARSAI_SMTP_PORT?: string;
  DARSAI_SMTP_FROM_NAME?: string;
  DARSAI_SMTP_FROM_EMAIL?: string;
  DARSAI_REPLY_TO?: string;
  SMTP_USER?: string;
  SMTP_APP_PASSWORD?: string;
  SMTP_PASS?: string;
  SMTP_PASSWORD?: string;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
  MAIL_USER?: string;
  MAIL_PASS?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  CONTACT_EMAIL?: string;
  PROXY_ALLOWED_HOSTS?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
  [key: string]: unknown;
}

export interface EventContext<E = Env, P extends string = string, Data = Record<string, unknown>> {
  request: Request;
  env: E;
  params: Record<P, string>;
  data: Data;
  next(input?: Request | string, init?: RequestInit): Promise<Response>;
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export type PagesFunction<E = Env, P extends string = string, Data = Record<string, unknown>> = (
  context: EventContext<E, P, Data>
) => Response | Promise<Response>;

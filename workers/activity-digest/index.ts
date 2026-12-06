/// <reference path="../../functions/_lib/sockets.d.ts" />
import { isSmtpConfigured, sendAccountMailCF } from '../../functions/_lib/mail';

interface WorkerScheduleController { scheduledTime: number }
interface WorkerExecutionContext { waitUntil(promise: Promise<unknown>): void }

interface DigestEnv {
  DB: {
    prepare(query: string): {
      bind(...values: unknown[]): {
        all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
        first<T = Record<string, unknown>>(): Promise<T | null>;
        run(): Promise<{ meta?: { changes?: number } }>;
      };
    };
  };
  SITE_URL?: string;
  DARSAI_SMTP_USER?: string;
  DARSAI_SMTP_APP_PASSWORD?: string;
  DARSAI_SMTP_HOST?: string;
  DARSAI_SMTP_PORT?: string;
  DARSAI_SMTP_FROM_NAME?: string;
  DARSAI_REPLY_TO?: string;
  CONTACT_EMAIL?: string;
}

type DigestRow = {
  id: string;
  email: string;
  username: string;
  language: 'fa' | 'en' | null;
  active_seconds: number;
  tokens: number;
  unmeasured_requests: number;
  requests: number;
};

function mondayUtc(date: Date): Date {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const offset = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - offset);
  return day;
}

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function sendWeeklyDigests(env: DigestEnv, scheduledAt: number): Promise<void> {
  if (!isSmtpConfigured(env as never)) throw new Error('SMTP secrets are missing on activity-digest Worker');
  const currentWeek = mondayUtc(new Date(scheduledAt));
  const start = new Date(currentWeek);
  start.setUTCDate(start.getUTCDate() - 7);
  const startKey = dayKey(start);
  const endKey = dayKey(currentWeek);
  const endInclusive = new Date(currentWeek);
  endInclusive.setUTCDate(endInclusive.getUTCDate() - 1);
  const periodLabel = `${startKey} – ${dayKey(endInclusive)} UTC`;

  const users = await env.DB.prepare(`SELECT u.id,u.email,u.username,p.language,
      SUM(d.active_seconds) AS active_seconds,SUM(d.tokens) AS tokens,
      SUM(d.unmeasured_requests) AS unmeasured_requests,SUM(d.requests) AS requests
    FROM users u JOIN activity_daily d ON d.uid=u.id
    LEFT JOIN activity_email_preferences p ON p.uid=u.id
    LEFT JOIN activity_weekly_sends s ON s.uid=u.id AND s.week_start=?
    WHERE d.day>=? AND d.day<? AND u.blocked=0 AND IFNULL(p.enabled,1)=1 AND s.uid IS NULL
    GROUP BY u.id,u.email,u.username,p.language`)
    .bind(startKey, startKey, endKey).all<DigestRow>();

  for (const user of users.results) {
    if (!user.requests && !user.active_seconds) continue;
    await sendAccountMailCF(env as never, user.email, 'weekly_digest', undefined, {
      language: user.language === 'en' ? 'en' : 'fa',
      username: user.username,
      siteUrl: env.SITE_URL,
      summary: {
        activeSeconds: Number(user.active_seconds || 0),
        tokens: Number(user.tokens || 0),
        unmeasuredRequests: Number(user.unmeasured_requests || 0),
        requests: Number(user.requests || 0),
        periodLabel,
      },
    });
    await env.DB.prepare('INSERT OR IGNORE INTO activity_weekly_sends(uid,week_start,sent_at) VALUES(?,?,?)')
      .bind(user.id, startKey, Date.now()).run();
  }
}

const activityDigestWorker = {
  async scheduled(controller: WorkerScheduleController, env: DigestEnv, ctx: WorkerExecutionContext): Promise<void> {
    ctx.waitUntil(sendWeeklyDigests(env, controller.scheduledTime));
  },
};

export default activityDigestWorker;

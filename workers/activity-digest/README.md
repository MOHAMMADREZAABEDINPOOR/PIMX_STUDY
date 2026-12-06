# Weekly activity digest Worker

This separate Cloudflare Worker runs every Monday at 08:00 UTC. It summarizes the previous complete Monday–Sunday UTC period, uses only data collected after the activity migration is live, respects `activity_email_preferences`, and records successful sends by user/week to avoid normal Cron retries sending the same digest twice.

## Setup

1. Apply `db/migrations/0002_activity_emails.sql` to the same D1 database bound in `wrangler.jsonc`.
2. Configure the same SMTP credentials currently used by the Pages Functions as Worker secrets; Pages secrets are **not** inherited by a separate Worker. From the repository root, run `npx wrangler secret put DARSAI_SMTP_USER --config workers/activity-digest/wrangler.jsonc`, then repeat for `DARSAI_SMTP_APP_PASSWORD`. For non-default mail setup, also provide `DARSAI_SMTP_HOST`, `DARSAI_SMTP_PORT`, `DARSAI_SMTP_FROM_NAME`, `DARSAI_REPLY_TO`, and/or `CONTACT_EMAIL` as secrets/vars as appropriate. Enter the credential only into Wrangler's interactive prompt; do not commit it or put it in JSONC.
3. Deploy with `npx wrangler deploy --config workers/activity-digest/wrangler.jsonc` after verifying the account and D1 database. Cron executes on UTC.

The scheduled report is based on complete UTC weeks and has no historical backfill. A send failure leaves that recipient unmarked so a later scheduled run can retry; SMTP's acceptance followed by a database write failure can still cause an occasional duplicate, as SMTP delivery cannot be made exactly-once transactionally.

# Daily PWA reminders

Production: bibledaily-api.woody40814.workers.dev. Worker scheduled trigger: every minute. The client requires HTTPS (localhost allowed for development), iOS 16.4+ Home Screen PWA or Android Chrome with notification permission.

Existing databases: apply only migrations/0001_web_push.sql with Wrangler D1. It is additive and idempotent. Fresh databases can use schema.sql.

From the repository root, run node scripts/setup-web-push.mjs. This preserves an existing WEB_PUSH_KEYS secret. For a new installation it generates a P-256 key and pipes it directly to Wrangler secret storage, never to a file or log. Keep the key stable across deployments. No LINE account is needed for a device reminder subscription.

Deploy the API from repository root with npx --no-install wrangler deploy --config backend/wrangler.toml. Build and deploy the PWA separately with npm run build:web and Wrangler Pages. Do not use backend npm predeploy just to deploy this API; that hook builds the separate landing project.

Endpoints: GET /push/config exposes the public VAPID key only. PUT/DELETE /push/subscription and POST /push/test require an allowed browser Origin plus an independent per-install 256-bit bearer capability, stored only as SHA-256 in the database. Subscription endpoints are allowlisted public push services. Bodies are bounded. Requested test notifications are rate-limited.

Cron claims due rows with a lease, schedules in the saved IANA time zone, retries temporary delivery errors with backoff, removes 404/410 endpoints, skips already completed/notified dates and reminders over an hour late. Standard aes128gcm + VAPID works with Apple and FCM. Push service acceptance is not a device delivery receipt. Device cache also suppresses duplicates, offline completion and disabled reminders. OS network / focus policies may delay delivery.

Speech uses device Chinese synthesis, prefers local Chinese voices, announces each chapter and reads short utterances. It saves a Unicode-aware scripture anchor, pauses on backgrounding, and does not promise lockscreen playback. First-time voice downloads depend on the phone settings.

Push transport uses redirect: manual. Cloudflare Workers rejects redirect: error before sending any request; all 3xx provider responses remain failures and must never forward the encrypted body or VAPID authorization to another destination. Transport logs contain only provider hostname, status code or error type, never subscription URLs, device capabilities or private keys. Test-send transport failures return a recoverable 502 and retain the subscription.

Tests: node --experimental-strip-types --test scripts/daily-access.test.mjs scripts/push-backend.test.mjs scripts/push-workers-runtime.test.mjs (from repository root). SQLite fixtures are local in memory. The workerd suite runs the actual API in Miniflare with all outbound traffic intercepted locally; it covers encrypted Apple/FCM sends, forbidden redirects, provider failures and expired subscriptions. Fake provider endpoints are never registered in production. Physical phone permission and lockscreen delivery require a real-device acceptance check.

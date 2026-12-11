# Bible Reading Plan — notes

- A tool, not a study: all 1,189 chapters in canonical order, split evenly over 90, 180 or 365 days (`src/plan.cjs`, same logic as the reading-bible repo, plus `mergeState`).
- Style: Premium dark by default (site rule), aqua→sky→blue gradient on the progress ring, Egyptian Arabic.
- Progress is saved on the device (localStorage `reading-plan-v1`).
- **Sync (Google sign-in):** switches on when the Vercel project has these env vars:
  - `PUBLIC_GOOGLE_CLIENT_ID`: OAuth web client ID. Injected into the page at build time by `tools/build.mjs` (only `PUBLIC_*` names are injected).
  - `KV_REST_API_URL` + `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`): Upstash Redis from the Vercel Marketplace.
  - API: `api/reading-plan.js` (GET/PUT/DELETE), checks the Google ID token's audience and keys data by the Google account id (`sub`). Stores only `{days, start, done}`.
- Signing in merges this device with the cloud: same plan → union of days read; different plan → the cloud copy wins.

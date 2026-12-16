# Deploying FrameQuote to a shop

## Option A: one shop computer or VPS (Docker)
1. Install Docker.
2. Create `.env` in the repo root:
   ```
   QUOTE_TOKEN_SECRET=<long random text>
   ADMIN_EMAIL=<shop admin email>
   ADMIN_KEY=<shop admin password>
   SITE_URL=http://<server-ip>:3000
   API_URL=http://<server-ip>:4000
   ```
3. Run `docker compose up -d --build`.
4. Open `SITE_URL`. Admin is at `/admin`. Orders are kept in the `orders` volume.

## Option B: cloud (Supabase + Render + Vercel)
Do this after the code is merged to `main`.

1. **Database on Supabase:** create a project. In the SQL Editor, run the files in `supabase/migrations`
   in order (by the number at the start), then `supabase/seed.sql`.
2. **API on Render:** New > Blueprint > this repo. It reads `render.yaml`.
   - Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Supabase > Project Settings > API).
     The service role key can read everything: never put it in the web app or on GitHub.
   - Set `ADMIN_EMAIL` to the admin's email and `ADMIN_KEY` to a long password. Never leave it empty.
   - Set `WEB_ORIGIN` to `http://localhost:3000` for now.
   - Check: `https://<render-url>/api/v1/health` shows `{"status":"ok"}`.
3. **Web on Vercel:** Import the repo and choose root directory `apps/web`. Set:
   - `NEXT_PUBLIC_API_URL` = the Render URL
   - `NEXT_PUBLIC_SITE_URL` = the Vercel URL
4. **Connect them:** on Render, change `WEB_ORIGIN` to the Vercel URL, with no `/` at the end.
   Without this the browser blocks prices, checkout and tracking.
5. **Check the tracking limit:** enter a wrong phone 5 times on `/track`. The 6th try is blocked.
   Then track from another network (for example mobile data). It must still work. If it is blocked too,
   change `TRUST_PROXY` on Render.
6. Run the acceptance tests on the live site and write the results in `docs/TEST_RESULTS.md`.

**Cost:** this setup uses the free plan on Render. Orders are safe in Supabase when the API restarts.
A free Render service goes to sleep when nobody uses it, so the first visit can be slow.

## Option C: cloud without Render (Supabase + Vercel)
This is what our live site uses: two Vercel projects from this one repo.

| Vercel project | Root directory | Environment variables |
|---|---|---|
| `framequote-api` | `apps/api` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `QUOTE_TOKEN_SECRET`, `ADMIN_EMAIL`, `ADMIN_KEY`, `WEB_ORIGIN` (the web URL, no `/` at the end), `TRUST_PROXY=1` |
| `framequote-web` | `apps/web` | `NEXT_PUBLIC_API_URL` (the API URL), `NEXT_PUBLIC_SITE_URL` (the web URL) |

1. Set up the database as in step 1 of option B.
2. Deploy the API first, then the web app, because the web app needs the API URL when it is built.
3. For the AI frame advice (optional), add these to the API project. Groq has a free plan that needs no card.
   - `AI_GATEWAY_URL` = `https://api.groq.com/openai/v1`
   - `AI_GATEWAY_MODEL` = `qwen/qwen3.8-27b`
   - `AI_GATEWAY_API_KEY` = a key from https://console.groq.com/keys. Keep it secret.
   Without the key the studio shows advice from our colour rules.
4. After a new file in `supabase/migrations`, run it on the database before you deploy the API.
5. After you change an environment variable, deploy that project again. Old deployments keep the old value.

The tracking limit counts wrong tries in memory. Vercel can run several copies of the API, and each copy
counts on its own, so the limit is less strict there than on one Render server.

## Every new shop
Change `ADMIN_EMAIL`, `ADMIN_KEY`, the shop WhatsApp number and the catalog seed in `apps/api/src/catalog`.

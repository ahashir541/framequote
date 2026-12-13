# Deploying FrameQuote to a shop

## Option A: one shop computer or VPS (Docker)
1. Install Docker.
2. Create `.env` in the repo root:
   ```
   QUOTE_TOKEN_SECRET=<long random text>
   ADMIN_KEY=<shop admin password>
   SITE_URL=http://<server-ip>:3000
   API_URL=http://<server-ip>:4000
   ```
3. Run `docker compose up -d --build`.
4. Open `SITE_URL`. Admin is at `/admin`. Orders are kept in the `orders` volume.

## Option B: cloud (Render + Vercel)
Do this after the code is merged to `main`.

1. **API on Render:** New > Blueprint > this repo. It reads `render.yaml`.
   - Set `ADMIN_KEY` to a long password. Never leave it empty.
   - Set `WEB_ORIGIN` to `http://localhost:3000` for now.
   - Check: `https://<render-url>/api/v1/health` shows `{"status":"ok"}`.
2. **Web on Vercel:** Import the repo and choose root directory `apps/web`. Set:
   - `NEXT_PUBLIC_API_URL` = the Render URL
   - `NEXT_PUBLIC_SITE_URL` = the Vercel URL
3. **Connect them:** on Render, change `WEB_ORIGIN` to the Vercel URL, with no `/` at the end.
   Without this the browser blocks prices, checkout and tracking.
4. **Check the tracking limit:** enter a wrong phone 5 times on `/track`. The 6th try is blocked.
   Then track from another network (for example mobile data). It must still work. If it is blocked too,
   change `TRUST_PROXY` on Render.
5. Run the acceptance tests on the live site and write the results in `docs/TEST_RESULTS.md`.

**Cost:** `render.yaml` uses the `starter` plan with a disk, which Render charges for. The free plan has
no disk, so every order is lost when the API restarts. Saving orders in Supabase removes the need for a disk.

## Every new shop
Change `ADMIN_KEY`, the shop WhatsApp number and the catalog seed in `apps/api/src/catalog`.

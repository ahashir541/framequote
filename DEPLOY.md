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

## Option B: cloud (free tiers)
- **API on Render:** New > Blueprint > this repo (uses `render.yaml`). Set `ADMIN_KEY` and `WEB_ORIGIN` (the Vercel URL).
- **Web on Vercel:** Import repo, root directory `apps/web`. Env: `NEXT_PUBLIC_API_URL` (Render URL), `NEXT_PUBLIC_SITE_URL` (Vercel URL).

## Every new shop
Change `ADMIN_KEY`, the shop WhatsApp number and the catalog seed in `apps/api/src/catalog`.

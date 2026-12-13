# FrameQuote: remaining work (handoff prompt)

Copy everything below the line into Claude Code at the repo root.

---

You are finishing **FrameQuote**. It is a monorepo:
- `apps/web`: Next.js 15
- `apps/api`: Express 5 and Zod
- `packages/pricing`
- `packages/types`
- `supabase/`

Read `README.md`, `DEPLOY.md`, `apps/web/src/lib/artworks.ts` and `apps/api/src/orders/` first. Do **not** start `docs/MASTER_PROMPT.md`; that is a separate v2 task.

## Current state
- PR #19 (pricing, studio, orders, admin, gift QR, quiz) and PR #20 (saved orders, admin stats, SEO/PWA, deploy files, art picker) are open. PR #20 is based on PR #19.
- Lint, typecheck and the tests pass: 44 API, 10 web, 45 pricing, 1 types.
- Run locally with `npm run dev`. The web app is on :3000 and the API on :4000. `apps/api/.env` needs `QUOTE_TOKEN_SECRET`, `ADMIN_KEY` and `ORDERS_FILE=./data/orders.json`.

## Tasks, in order. Each one gets an Issue, a branch, small commits and a PR.

1. **Painting images.** `scripts/fetch-art.ps1` fails because artic.edu shows a Cloudflare check.
   - Open each link from `artworks.ts` in a normal browser: `https://www.artic.edu/iiif/2/<id>/full/843,/0/default.jpg`.
   - Save each image as `apps/web/public/art/<id>.jpg`. You can also use Wikimedia Commons copies of the same public-domain works, under the same file names.
   - Check that the studio, `/frames` and the home page show the paintings. Then commit the images.
2. **Quiz page.** Test `/quiz` end to end in the browser, which has never been done, and fix any bugs.
3. **Docker.** Run `docker compose up -d --build` with a root `.env` as described in `DEPLOY.md`. Fix any build errors. Then check that an order survives `docker compose restart api`.
4. **Deploy.**
   - API on Render using `render.yaml`. Set `ADMIN_KEY`, and set `WEB_ORIGIN` to the Vercel URL.
   - Web on Vercel with root `apps/web`. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL`.
   - Test the whole live flow: studio → cart → COD order (with gift) → gift QR page → admin stage change → WhatsApp link → tracking.
5. **Shop details.** Put the shop's real WhatsApp number in `apps/api/src/orders/whatsapp.ts` and the real frame prices in `apps/api/src/catalog`.
6. **Merge.** Get the PRs approved: #19 first, then #20, then your own. Make sure CI is green on each.
7. **README.** Add screenshots, the live URLs, and the admin login steps.

After every task, run `npm run lint && npm run typecheck && npm test && npm run build -w apps/web`.

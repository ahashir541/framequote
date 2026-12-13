# FrameQuote v2 Master Prompt (multi-shop SaaS + WhatsApp order cycle)

Copy everything below the line into Claude Code at the repo root.

---

You are working on **FrameQuote**, a monorepo (npm workspaces):
- `apps/web`: Next.js 15, React 19, Tailwind 4. Light theme, everything rounded, hover animations.
- `apps/api`: Express 5, Zod 4, ESM, vitest and supertest.
- `packages/pricing`: pure pricing engine. Money is integer paisa, sizes are in mm.
- `packages/types`
- `supabase/migrations`: Postgres with RLS on every table.

The rules already in the code stay. Prices are calculated only on the server, and the quote token is HMAC signed. Order stages are confirmed → printing → assembly → qc_packing → shipped → delivered, plus on_hold and cancelled. A move that is not allowed returns 409.

## Goal
Turn FrameQuote into a **multi-tenant platform that 50+ frame shops can run on at once**. Each shop gets its own storefront, catalog, prices, admin, and WhatsApp number. Also build the **full WhatsApp order cycle**: the customer orders on WhatsApp, confirms there, and the order lands in the shop's admin automatically.

## Build these 5 features, in order. Each one gets its own branch, Issue and PR.

### 1. Multi-tenant shops
- Add a `shops` table: id, slug, name, logo_url, brand_colour, whatsapp_number, city, plan, created_at.
- Add a `shop_id` column, with a foreign key, to every business table: products, materials, pricing_rules, orders, customers.
- RLS: a user can only see rows where `shop_id` is one of their own shops, using a `shop_members` table (user_id, shop_id, role owner|staff).
- Routing: `{slug}.framequote.pk` or `/s/{slug}`. Next.js middleware resolves the shop, and the API reads it from the `x-shop` header.
- A super-admin page at `/platform` to create, suspend or delete shops and to see usage per shop.
- Move orders from the JSON file to Postgres (`orders`, `order_items`, `status_history`), with order codes numbered separately for each shop (`{SHOPCODE}-1001`).

### 2. WhatsApp order cycle (WhatsApp Cloud API)
- Webhook `POST /api/v1/whatsapp/webhook`, plus the `GET` verify route. Check the `X-Hub-Signature-256` signature using `WHATSAPP_APP_SECRET`. The incoming phone number tells us which shop the message is for.
- A conversation state machine, saved in a `wa_sessions` table, with the steps: greet → pick frame (list message from the catalog) → send size → choose mat/glass (buttons) → **server quote** → customer taps **"Confirm order"** → name and address → order is created with `source = 'whatsapp'`.
- When the order is created, send a confirmation message using a WhatsApp template, and send the tracking link.
- When the admin changes the order stage, send the matching template automatically, one per stage. This replaces the manual wa.me button and keeps the wa.me link as a fallback.
- The customer can send a photo for framing. Store it in Supabase Storage and attach it to the order.
- Every message, in and out, is logged to `wa_messages` for the admin inbox.

### 3. Automations engine
- A `automations` table: shop_id, trigger, conditions (JSON), action, params, enabled.
- Triggers: order_created, stage_changed, order_stale (no stage change for X hours), cart_abandoned, delivered_plus_days.
- Actions: send_whatsapp_template, send_email, add_note, assign_staff, webhook_post.
- The worker is a job queue (pg-boss on Postgres) with retries and an idempotency key, so the same event never sends twice.
- Ready-made automations for every new shop: order confirmation, a 24h "still in printing" nudge to staff, a review request 3 days after delivery, and a cart-abandon reminder.
- An admin UI to switch automations on or off, edit message text, and see the run log.

### 4. Payments + COD verification
- COD stays. Add a WhatsApp "Confirm COD" step for orders over Rs 10,000 to cut fake orders.
- Add JazzCash, Easypaisa and bank transfer through a payment-provider interface. Webhook callbacks must check their signature, and a payment must mark the order paid only once (idempotent).
- Admin can mark bank transfers as paid, and can upload a payment screenshot.

### 5. Shop owner dashboard + analytics
- Revenue, order count, average order value, top frames, and conversion (quotes vs orders), each by day, week or month. The charts are built from SQL views.
- Catalog editor: add or edit frames and materials with an image upload, plus stock count and low-stock alerts sent on WhatsApp.
- Staff accounts with roles, using Supabase Auth instead of the shared ADMIN_KEY.
- CSV export of orders.

## Non-functional requirements (must)
- **Scale for 50 shops:** every query is filtered by shop_id and backed by an index. Rate-limit each shop on the public API and the webhook. No in-memory state; everything is in Postgres so the API can run on several servers.
- **Security:** Zod validation on every request. Every secret lives in env. Webhook signatures are checked. RLS tests run in CI (extend `scripts/check-rls.mjs`) to prove one shop can never read another shop's data.
- **Tests:** unit tests for the WhatsApp state machine and the automations, supertest for every new route, and pricing coverage stays at 95% or more.
- **Ops:** structured logs (pino) that include shop_id; a `/api/v1/health` check that also checks the DB; Docker and render.yaml updated; DEPLOY.md updated with the WhatsApp Cloud API setup steps.
- **Git workflow (graded):** one Issue per feature, branch `feature/<name>`, small commits, a PR that closes the Issue, and a reviewer assigned (Ibadullah27).

## Order of work
1. Write the migrations, then the RLS, then the seed with 3 demo shops.
2. Multi-tenant middleware and the API.
3. WhatsApp webhook and the state machine (test with Meta's test number).
4. Automations worker.
5. Payments.
6. Dashboard and catalog editor.
7. After each step, run lint, typecheck, tests and the build, and check the flow in the browser.

Ask me only for things you cannot decide yourself, such as Meta app credentials or payment merchant keys. Use `.env.example` placeholders for everything else.

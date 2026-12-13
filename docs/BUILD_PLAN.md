# FrameQuote v1.0: 5-day build plan

Two partners, two Claude Pro accounts, ten tasks, ten pull requests.
Each person works **on their own laptop, logged in to their own GitHub account**, so every commit shows the right name.

| Day | Hashir (ahashir541) | Ibadullah (Ibadullah27) |
|-----|---------------------|-------------------------|
| 0 | Create Issues #2 to #11 from this file | Accept invite, review and merge PR #1 |
| 1 | H1: Project setup (Next.js, Express, shared packages, CI) | I1: Design system and site layout (builds on the H1 branch) |
| 2 | H2: Database tables, seed data, RLS | I2: Home page and catalog pages (mock data first) |
| 3 | H3: Pricing engine and quote API | I3: Catalog API, connect catalog pages to it |
| 4 | H4: Custom Frame Studio with live price | I4: Cart, checkout, order ID |
| 5 | H5: Admin login, order list, status update | I5: Order tracking page, deploy, release v1.0.0 |

GitHub Issues (milestone `v1.0`): H1 #2 · I1 #3 · H2 #4 · I2 #5 · H3 #6 · I3 #7 · H4 #8 · I4 #9 · H5 #10 · I5 #11

Rules for every task:

1. **Nobody waits for anybody.** Each partner works through their own tasks at their own pace.
2. Start each task from fresh `main` (`git checkout main && git pull`), make a new branch, build, commit in small steps, push, open a PR.
3. If something your task needs is not merged yet, branch from your partner's pushed branch instead (e.g. `git checkout -b feature/design-system origin/setup/monorepo`), or use a small stub/mock and replace it later. Say so in the PR description.
4. `main` needs **one approval from the other partner** before a PR can merge. Reviews do not block work: review each other's open PRs in batches (e.g. every evening), leave at least one real comment, approve, and merge.
5. If two PRs touch the same file, the later one gets a merge conflict. Fix it yourself, with Claude explaining. This is part of the learning.

---

## How to use this file

1. Open Claude Code in your copy of the repo.
2. Paste the **Master prompt** below once at the start of each session.
3. Then paste your task prompt for the day (H1, I2, ...).
4. Claude writes the code and explains it. **You** run the git commands it gives you, read each one, and ask "why?" whenever unsure.

---

## Master prompt (paste at the start of every session)

```text
You are helping me build FrameQuote, a semester project for Web Technologies (CS-102) at GU-Tech.
Team: Syed Hashir Ali (2622-4CS-026, GitHub ahashir541) and Ibadullah (2622-4CS-028, GitHub Ibadullah27).
Repo: https://github.com/ahashir541/framequote. The instructor grades the full Git life cycle: issues, branches, commits, PRs, reviews.

PRODUCT
FrameQuote is a custom photo-frame store and workshop system for Pakistan. Buyers design a frame (artwork size,
mat, moulding, glazing), see an exact price, order it, and track it through 6 stages. Wholesale traders get tier
prices. The owner manages orders and prices in an admin portal. We are building v1.0 only (the MVP). AI features,
WhatsApp bot and automations are later releases: do NOT build them now.

STACK (fixed with the instructor)
- Monorepo with npm workspaces:
  apps/web      Next.js 14+ (App Router, TypeScript, Tailwind CSS)
  apps/api      Node.js 20 + Express + Zod (TypeScript)
  packages/pricing  shared pure TypeScript pricing function used by web AND api
  packages/types    shared TypeScript types
  supabase/migrations  SQL migrations (PostgreSQL 15 with Row-Level Security)
- Supabase for Postgres, Auth and Storage. Tests: Vitest (unit), Supertest (API).
- Secrets only in .env files (git-ignored). Commit .env.example with empty values. Never put a secret in apps/web.

KEY RULES FROM OUR SRS
- Money is stored as integer paisa (PKR). Lengths are stored in millimetres, shown in inches or cm.
- The API computes every charged price from database values and ignores any price sent by the client.
- Pricing (per unit):
    G_w, G_h = opening size incl. mat borders (mm)
    L_mould  = 2 * (G_w + G_h + 4 * moulding_face_width) * 1.10      (10% waste)
    P = L_mould/304.8 * price_per_ft + mat_layers * (G_w*G_h/92903) * mat_price_per_sqft
        + (G_w*G_h/92903) * glazing_price_per_sqft + labour_by_united_inches + hardware_fee
    P_unit = max(min_price, P) * (1 - discount_for_role_and_quantity);  total = qty * P_unit
- Order stages: confirmed -> printing -> assembly -> qc_packing -> shipped -> delivered
  (plus on_hold and cancelled). Illegal jumps return HTTP 409. Every change is written to status_history.
- Order codes look like FQ-1042. Buyers track an order with order code + phone number (03XX-XXXXXXX).
- Roles: customer, wholesale, workshop, admin. RLS on every table.
- Design: warm off-white #FAF7F2 background, ink #1F1A17, walnut #5B3A29 primary, antique gold #C9A227 accent;
  Inter for UI, Playfair Display for headings; mobile-first (390 px), WCAG 2.2 AA.

HOW TO WORK WITH ME
- I am a first-semester student. Explain what each file does in 2-3 plain sentences. Keep code simple and readable.
- Only touch the files my task names, unless you tell me why another file must change.
- Do NOT run git commit, git push, git merge or gh pr commands yourself. Instead, at each good stopping point,
  tell me the exact git commands to run and what each one does. I will run them.
- Suggest small commits (one logical change each) with clear messages like "Add moulding table migration".
- At the end, give me: a PR title, a PR description (what, why, how to test), and "Closes #<issue>".
- Before saying a task is done, run the tests and the dev server and show me they work.
```

---

## Day 0 (today)

**Ibadullah**
1. Accept the GitHub invite.
2. Clone the repo: `git clone https://github.com/ahashir541/framequote.git`
3. Open PR #1, read the changes, leave a review comment, and click **Merge**.

**Hashir**
1. Create one GitHub Issue per task below (H1 to H5, I1 to I5), assign each to its owner, and add them to a Milestone called `v1.0`.
2. In repo Settings → Branches, protect `main`: require a pull request with 1 approval before merging.

---

## Task prompts

Paste one of these after the master prompt. Replace `#N` with the real Issue number.

### H1 — Project setup (Hashir, Day 1, do this first)

```text
Task H1, Issue #N, branch: setup/monorepo
Replace the placeholder frontend/ and backend/ folders with the monorepo described in the master prompt:
- npm workspaces root package.json; apps/web (create-next-app, TypeScript, Tailwind, App Router, src/ dir);
  apps/api (Express + TypeScript, GET /api/v1/health returns {status:"ok"}); packages/pricing and packages/types
  (empty exports for now, each with a Vitest test that passes).
- Root scripts: dev (runs web on 3000 and api on 4000 together), build, test, lint.
- .env.example files for web and api; update .gitignore.
- GitHub Actions workflow .github/workflows/ci.yml that runs install, lint, test and build on every pull request.
- Update README "Getting started" with the setup steps.
Done when: npm run dev shows the Next.js page and /api/v1/health, npm test passes, CI is green on the PR.
```

### I1 — Design system and layout (Ibadullah, Day 1)

```text
Task I1, Issue #3, branch: feature/design-system (create it from origin/setup/monorepo if H1 is not merged yet)
In apps/web only:
- Tailwind theme with the colour, font and spacing tokens from the master prompt; dark mode support.
- Fonts via next/font: Inter, Playfair Display, Noto Nastaliq Urdu (for later Urdu support).
- Components in apps/web/src/components/ui: Button (primary, secondary, ghost), Card, Input, Badge, Skeleton.
- Site layout: Header (logo "FrameQuote", nav: Frames, Design your frame, Track order), Footer, mobile menu.
- A /style-guide page showing every component, for review.
Done when: layout works from 360 px to 1920 px, keyboard focus is visible, Lighthouse accessibility >= 95.
```

### H2 — Database (Hashir, Day 2)

```text
Task H2, Issue #N, branch: feature/database
Create Supabase SQL migrations in supabase/migrations for: profiles (role enum), wholesale_accounts,
frame_mouldings, matboards, glazing, hardware, ready_made_products, price_rules (versioned), price_tiers,
orders (code like FQ-1042, phone, status, totals in paisa), order_items (snapshot jsonb, unit_price, qty),
status_history (filled by a trigger on status change). Enable RLS on every table with policies:
public read for active catalog rows; users read their own rows; admin/workshop via an is_staff() function.
Add supabase/seed.sql with realistic Pakistani data: 8 mouldings (e.g. Golden Crystal, Walnut, Black Matte),
4 mats, 4 glazing types, 6 ready-made products, price rules and 3 wholesale tiers.
Add a CI check that fails if any table has RLS disabled.
Done when: supabase db reset runs cleanly and seed rows are visible in Supabase Studio.
```

### I2 — Home and catalog pages (Ibadullah, Day 2)

```text
Task I2, Issue #N, branch: feature/catalog-pages
In apps/web only, using a typed mock file apps/web/src/lib/mock-catalog.ts for now (the API comes on Day 3):
- Home page: hero with a framed piece, "Design your frame" button to /studio, best-seller grid (8 cards).
- /frames: grid with filters (style, material, colour, size) and sort (price low/high, newest); filters live in
  the URL query so links can be shared.
- /frames/[slug]: gallery, specs (face width, depth, finish), size picker, quantity price breaks,
  "Customise this frame" link to /studio?moulding=<id>.
Done when: first frame card is visible without scrolling on a 390x844 screen; filters update in under 500 ms.
```

### H3 — Pricing engine and quote API (Hashir, Day 3)

```text
Task H3, Issue #N, branch: feature/pricing-engine
- packages/pricing: a pure function price(config, materials, rules, buyer) -> breakdown in paisa, using the
  formula in the master prompt; include mat borders, minimum price, labour bands, retail and wholesale tiers.
- 30+ Vitest cases including: 30x42 in with a border and glass, quantity 2; zero/negative sizes rejected;
  wholesale below MOQ gets retail price.
- apps/api: POST /api/v1/pricing/quote. Zod schema accepts only material ids, sizes, options and quantity
  (a "price" field returns 400). Loads materials and rules from Supabase, returns the breakdown plus an
  HMAC-signed quote_token valid 30 minutes.
Done when: tests pass with >= 95% coverage of packages/pricing and the endpoint works from curl.
```

### I3 — Catalog API and connection (Ibadullah, Day 3)

```text
Task I3, Issue #N, branch: feature/catalog-api
- apps/api: GET /api/v1/catalog/products (filters + sort + pagination), GET /api/v1/catalog/products/:slug,
  GET /api/v1/studio/materials (mouldings, mats, glazing, hardware). Zod-validated query params.
  Supertest tests for each route.
- apps/web: replace the mock catalog with real API calls (TanStack Query or server components); keep the
  mock only for tests. Wholesale prices must never appear in public HTML.
Note: Hashir's H3 also adds a route to apps/api today. If my PR gets a merge conflict in the router file,
explain the conflict to me and help me resolve it by hand.
Done when: catalog pages show seed data from Supabase and API tests pass.
```

### H4 — Custom Frame Studio (Hashir, Day 4)

```text
Task H4, Issue #N, branch: feature/studio
In apps/web, route /studio (client component, react-konva, Zustand for one FrameConfig object):
- Layers back to front: wall + soft shadow, artwork (gallery image or upload, JPEG/PNG <= 50 MB),
  mat with bevel, moulding drawn as 4 mitred trapezoids, glazing reflection.
- Step tabs: Art, Size (standard sizes or custom 4-60 in, in/cm toggle), Mat (none/single/double, colour,
  width 1-4 in), Frame (moulding swatches), Glass (clear, anti-glare, UV acrylic, none).
- Upload DPI check: >= 150 ok, 100-149 warning, < 100 blocked with the largest safe size suggested.
- Sticky price bar: instant estimate from packages/pricing, replaced by the server quote (debounced 400 ms).
- Read ?moulding= and ?size= from the URL so "Customise this frame" works.
Done when: changing any option re-draws in under 100 ms and the shown price equals the API quote.
```

### I4 — Cart, checkout and orders (Ibadullah, Day 4)

```text
Task I4, Issue #N, branch: feature/checkout
- apps/web: cart (stored in localStorage for guests) with line previews and price breakdown; checkout page
  (name, phone validated as 03XX-XXXXXXX, address, payment: Cash on delivery or Bank transfer for v1.0).
- apps/api: POST /api/v1/orders. Re-prices every line on the server with packages/pricing (shows a changed
  price for the buyer to confirm), stores the order with a snapshot per line and the price rule version,
  generates the next code like FQ-1042, status "confirmed". Returns the order code.
- Confirmation page showing the order code and a "Track this order" link.
Done when: placing an order creates rows in orders and order_items; a tampered cart total is ignored.
```

### H5 — Admin portal (Hashir, Day 5)

```text
Task H5, Issue #N, branch: feature/admin-orders
- Supabase Auth email/password login at /admin/login; only profiles with role admin or workshop can open /admin.
- apps/api middleware: verify the Supabase JWT, load the role, requireRole() guard.
- /admin/orders: newest first, filter by stage, late items highlighted; order detail with line snapshots.
- PATCH /api/v1/admin/orders/:id/status that only allows the next legal stage (else 409); writes status_history.
- Buttons on the order page to move to the next stage, put on hold with a reason, or cancel.
Done when: admin can move an order Confirmed -> Ready to ship and each change appears in status_history.
```

### I5 — Tracking, deploy and release (Ibadullah, Day 5)

```text
Task I5, Issue #N, branch: feature/tracking-and-deploy
- apps/api: POST /api/v1/track with {code, phone}; returns stage timeline only when both match.
  Rate limit: 5 failures per 15 minutes per IP. Never reveal address or price.
- apps/web: /track page with a 6-step timeline, current stage highlighted, dates from status_history.
- Deploy: apps/web to Vercel, apps/api to Render, Supabase cloud project; env vars set in each dashboard.
  Put the live URL in the README.
- Run the acceptance tests below on the live site and record the results in docs/TEST_RESULTS.md.
Done when: the live site passes all acceptance tests. Then tag the release: git tag v1.0.0 and push the tag,
and create a GitHub Release with notes.
```

---

## Acceptance tests (run on Day 5 by both)

| # | Test | Expected |
|---|------|----------|
| 1 | 30 × 42 in, a border and glass, quantity 2, press Calculate | Price matches the formula; zero or negative size shows an error |
| 2 | Submit an order, refresh the admin page | Order appears with the right details after refresh |
| 3 | Admin sets the order to Ready; customer opens tracking | Customer sees the stage; a wrong phone shows nothing |
| 4 | Change a price rule after an order is placed | The old order's total does not change |
| 5 | Send an order with an edited price to the API | Request rejected; server price used |

---

## Git cheat sheet

```text
git checkout main                 # go to the main branch
git pull                          # get everyone's merged work
git checkout -b feature/xyz       # new branch for your task
git status                        # see what changed
git add <file>                    # stage a file for the next commit
git commit -m "Clear message"     # save a snapshot
git push -u origin feature/xyz    # upload the branch (first time)
git push                          # upload new commits after that
```
Then open the PR on GitHub, ask your partner to review, and let them merge.

# FrameQuote: master prompt for the pitch presentation (Google Slides)

Copy everything below the line into Claude (or another AI) that can open the repo and a browser.

---

## Your role
You are a senior pitch-deck designer and a product storyteller. Build a **world-class, 16:9 Google Slides presentation** for **FrameQuote**. It is the first-semester **Web Technologies (CS-102)** project at **GU-Tech**, presented tomorrow to our instructor and class. Hashir will present it live.

## Team (credit each person exactly as listed)
- **Syed Hashir Ali**: roll 2622-4CS-026, GitHub `ahashir541`. Team lead and full-stack.
- **Ibadullah**: roll 2622-4CS-028, GitHub `Ibadullah27`. Catalog, frontend and code review.
- Instructor: UmairKhan13.
- Repo: https://github.com/ahashir541/framequote

## PART A: website work, done BEFORE the deck (separate from the presentation)

### A1. Real art in every picture on the website
Every place that shows a picture inside a frame must show a **real image**, not a CSS gradient or a vector drawing:
- the home hero
- the `/frames` cards
- the product gallery
- the studio preview and its painting picker
- the wall preview
- the quiz results
- the gift page

Use a mix of:
- **real photographs** (family, wedding, nature, Pakistani cities and landscapes)
- **famous paintings**
- **hand-written Arabic/Urdu calligraphy** (real photos or scans of calligraphy, not fonts or vectors)

Rules:
- **Only use images we are allowed to use.** That means public domain / CC0 (Wikimedia Commons, the Art Institute of Chicago, the Met Open Access) or free-licence stock (Unsplash, Pexels, Pixabay). **Do not take random Google Images results.** They are usually copyrighted. Google Images with "Usage rights: Creative Commons" is fine if you check the licence.
- Download into `apps/web/public/art/` and resize to about 1000 px on the long side, WebP or JPG under 250 KB each. **Do not hotlink.**
- Record each image in `apps/web/src/lib/artworks.ts` with its title, artist or photographer, source URL and licence. Add a small "Image credits" page or footer link.
- The painting picker already exists in `artworks.ts`, `FramePreview.tsx`, `FramedArt.tsx` and `Studio.tsx`. Replace the gradient fallbacks with real images, and keep the gradient only as a load-error fallback.
- Use the Next.js `<Image>` component or a CSS background with good `alt` text.
- `scripts/fetch-art.ps1` is blocked by artic.edu's Cloudflare check. Save those files by hand in a browser, or use Wikimedia copies of the same works.

### A2. Full website review: no mistakes allowed
Walk the **whole customer flow and the whole shop-owner flow**, on desktop (1440 px) and phone (360 px and 390 px):

1. Home → frames list (every filter and sort) → product page → "Customise this frame"
2. Studio (every moulding, mat, glazing and hardware choice; sizes 1–60 in; the painting picker; uploading your own photo) → see it on my wall (wall photo upload, A4 calibration, drag) → add to cart
3. Cart (change quantity, remove) → checkout with COD, and with bank transfer → checkout as a gift with a photo → order code and gift QR
4. Scan or open the gift link → reveal page
5. Track with the right phone, and with a wrong phone
6. Admin: log in, check the stats, move the order through every stage, use on hold and resume, cancel, check that illegal moves give an error, check that the WhatsApp update link opens with the correct text
7. Frame Match Quiz from start to result → its link into the studio
8. 404 page, error page, `/sitemap.xml`, `/robots.txt`, the manifest, and the install prompt

For every page, check:
- spelling
- broken links
- console errors
- layout overflow
- that everything is rounded and the theme is light
- hover animations
- keyboard navigation
- alt text
- the price matches the server's price

Also run `npm run lint && npm run typecheck && npm test && npm run build -w apps/web`.

Then:
- Fix everything you find. Each fix gets its own commit on a branch `fix/site-review`, and the branch gets a PR with a before/after table.
- Write `docs/FLOW.md`: a numbered, step-by-step description of the full customer and admin flow, with a screenshot for each step. The deck reuses these screenshots.

Only after Part A is done and merged, start Part B (the deck).

---

## PART B: the presentation

## Step 0: verify before you write (MUST)
1. In the repo, run `npm install`, then `npm run dev`. The web app is at http://localhost:3000 and the API at :4000. `apps/api/.env` needs `QUOTE_TOKEN_SECRET`, `ADMIN_KEY` and `ORDERS_FILE`.
2. Test every feature listed in "Features" below, by hand in the browser.
3. **If a feature fails, fix it or tell Hashir. Never show a feature in the deck that does not work.**
4. Run `npm run lint && npm run typecheck && npm test`. Note the real test counts for the deck (last known: 45 API, 10 web, 45 pricing at 100% coverage, 1 types).
5. Check the details with `git log` and the GitHub Issues, PRs and reviews, so the "who did what" slide and the Git slide are accurate. Use this to cross-check the team split below.

## Screenshots to capture
Use a 1440×900 desktop window and a 390×844 phone window. Light theme. Hide dev overlays.

| # | Page | What should be visible |
|---|------|------------------------|
| S1 | `/` home | Hero line "Your memories deserve more than a drawer." |
| S2 | `/frames` | Catalog grid with filters |
| S3 | `/frames/<slug>` | Product page with gallery |
| S4 | `/studio` | Custom size, moulding, mat and glass, with the **live price** breakdown |
| S5 | `/studio`, "See it on my wall" tab | **Live Wall Preview**: frame on an uploaded wall photo, true to scale (A4 calibration) |
| S6 | `/quiz` | Frame Match Quiz showing its result |
| S7 | `/cart` | Checkout, COD, gift fields |
| S8 | After the order | Order code plus the **Gift QR** |
| S9 | `/gift/<token>` | Gift reveal page |
| S10 | `/track` | Timeline: confirmed → printing → … → delivered |
| S11 | `/admin` | Stats cards, order table, stage buttons, **WhatsApp update** button |
| S12 | Phone | Studio and tracking on mobile, plus the "install app" (PWA) prompt |
| S13 | GitHub | Issues board, PR list with reviews, green CI check |

## Story and slides (about 16 slides, 10–12 minutes)
Each slide has: one bold headline (at most 8 words), at most 3 short bullets or one visual, and **speaker notes** of 60–90 words in simple English. Hashir may speak in Urdu, so keep the notes easy to say.

1. **Title.** "FrameQuote: See it on your wall before you buy it." Team names, course, GU-Tech, date.
2. **The problem, as a story.** A customer wants a custom frame. They must travel to the shop. The salesman works out the price by hand for every inch they change. They take it home, and it doesn't look right on the wall. Then they need transport again to return or exchange it, search again, and buy again.
3. **The pain in numbers.** A long, multi-visit journey; manual pricing errors; returns; lost buyers who give up. Use icons. Label any number as an **estimate**, or cite a real source. Never make up statistics.
4. **Who suffers.** Customers (time, travel, uncertainty) and shop owners (salesman time, mistakes, lost sales, no tracking).
5. **Our solution in one line**, then a 4-step flow graphic: Design at home → See on your wall → Exact price instantly → Order and track.
6. **Live Wall Preview (hero feature).** Take a photo of your wall and see the frame on it, true to scale. Use S5.
7. **Custom Frame Studio and live pricing.** Every inch changes the price instantly. The price is calculated **on the server** and protected by a signed quote. Use S4.
8. **Frame Match Quiz.** Answer a few questions and get the right frame. Use S6.
9. **Gift Mode and QR Surprise.** The customer adds a message and a photo; the receiver scans the QR. Use S8 and S9.
10. **Order tracking and WhatsApp updates.** A stage timeline; the admin sends each update on WhatsApp in one click. Use S10 and S11.
11. **Shop owner admin.** Stats, stage control, and rules that stop illegal moves. Use S11.
12. **AI and automation: what's next (roadmap).** Clearly marked **"Next phase"**:
    - The customer orders and confirms **on WhatsApp**, and the order lands in admin automatically (WhatsApp Cloud API).
    - Automations: auto order confirmation, delay alerts to staff, review requests, abandoned-cart reminders.
    - AI frame recommendation from the customer's photo and wall colour.
    - One platform for **50+ shops**.

    Source: `docs/MASTER_PROMPT.md`. **Do not present these as finished.** Today's live WhatsApp feature is the one-click wa.me status update.
13. **Tech architecture.** A diagram: Next.js 15 web → Express 5 API → pricing engine package → Supabase Postgres with RLS. Also show Zod validation, the HMAC quote token, vitest tests and GitHub Actions CI, and the Docker / Render / Vercel deploy.
14. **Git life cycle (graded).** Issues, then feature branches, then small commits, then PRs with reviews and changes requested, then CI, then merge. Use real numbers from GitHub and S13.
15. **Who did what.** Two columns. Verify against git.
    - **Hashir:** database schema and RLS (H2), pricing engine with 100% test coverage, quote API, Custom Frame Studio, Live Wall Preview, orders and tracking, admin, Gift QR, Frame Match Quiz, light rounded UI redesign, SEO/PWA, deploy setup.
    - **Ibadullah:** catalog API and seed data, frames listing and product pages (PR #16), code review of PR #19 (he found the stale-price bug, an admin security issue and mobile layout problems), and order tracking hardening (I5).
16. **Impact and thank you.** Fewer visits, the exact price instantly, no surprises on the wall, and the shop sells more. Add a QR to the repo or the live link, and take questions.

Add a **backup slide**: "Live demo path": studio → wall preview → cart → gift QR → admin → track. Hashir will demo this live.

## Design system
- **Inspiration:** a bold, energetic keynote in the Tony Robbins style. Big confident words, one idea per slide, an emotional problem-to-transformation arc.
- **Theme:** light. Background warm cream `#FAF6F0`, text deep brown `#2B1D14`, primary walnut `#7A4A2A`, accent gold `#E8C26A`.
- **Fonts:** Playfair Display for headings, Inter for body text, both from Google Fonts.
- **Shapes:** **everything rounded**. Pill buttons, rounded image cards (24 px), circular icons. Screenshots go in rounded device mockups with a soft shadow.
- **Animation:** subtle Google Slides animations only. Fade or zoom on headlines, and slide transitions of 0.3 s or less. No spinning.
- Contrast must meet WCAG AA, body text must be at least 18 pt, and there should be one visual per slide.

## Deliverables
1. Google Slides deck, built with the Slides API / Apps Script or Google Drive connector if available; otherwise a `.pptx` that imports cleanly into Google Slides.
2. Speaker notes on every slide.
3. `presentation/screenshots/` containing S1–S13.
4. A one-page demo checklist, with the order of clicks and backup screenshots in case the internet fails.
5. A short list of anything you could not verify or that is not working.

## Rules
- Never claim a feature is live unless you saw it working.
- No fake numbers, testimonials or logos.
- Spell names correctly: **Hashir** (not Hashim) and **Ibadullah**.
- Keep it simple English that a first-semester class can follow.

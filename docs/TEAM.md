# Team and Git timeline

FrameQuote, Web Technologies (CS-102), GU-Tech.

| Member | Roll no. | GitHub |
|--------|----------|--------|
| Syed Hashir Ali | 2622-4CS-026 | `ahashir541` |
| Ibadullah | 2622-4CS-028 | `Ibadullah27` |

## How we worked
1. Every task started as an **Issue** with a milestone (v1.0) and labels.
2. Each task had its own **feature branch**: `feature/…`, `fix/…` or `docs/…`.
3. Work went in as **small commits**.
4. Each branch was merged through a **pull request**. The PR had a reviewer, and `main` needs 1 approval.
5. **CI** (GitHub Actions) checks every PR: lint, typecheck, tests, and the RLS check.
6. PRs were merged with a **merge commit**, so the full history stays visible.

## Pull requests by member

### Hashir (`ahashir541`)
| PR | Work |
|----|------|
| #1 | Frontend and backend folder structure |
| #12 | 5-day build plan |
| #14 | H1: project setup (Next.js, Express, shared packages, CI) |
| #18 | H2: database tables, seed data and RLS |
| #19 | H3–H5: pricing engine, quote API, Custom Frame Studio, Live Wall Preview, orders, tracking, admin, Gift QR, Frame Match Quiz |
| #20 | Saved orders, admin stats, SEO/PWA, real art picker, Docker/Render deploy setup |
| #29 | CI on Node 22 |

### Ibadullah (`Ibadullah27`)
| PR | Work |
|----|------|
| #15 | I1: design system and site layout |
| #16 | I2: home and catalog pages |
| #17 | I3: catalog API |
| #21 | Catalog discounts and JSON error fixes |
| #22, #23 | I4/I5: orders in Supabase, safe tracking, deploy setup |
| #24 | README |
| #25, #28, #38 | Pictures in frames, eight real paintings, real wood preview |
| #26 | Studio: centimetres, double mat, picture quality check |
| #27 | Page titles |
| #30, #39 | Admin security and email/password login |
| #31, #32 | API on Vercel, live link and test results |
| #34–#37 | Admin edits prices, labour, discounts, materials and items |
| #40 | Many shops, frame advice and WhatsApp order confirmation |

## Code review
Both members reviewed each other's PRs. For example, on #19 Ibadullah requested changes on 11 points, including a stale-price bug, a default admin key and the mobile layout. Hashir fixed all 11 before the PR was merged.

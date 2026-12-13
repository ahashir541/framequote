# Acceptance test results

The 5 tests come from [BUILD_PLAN.md](BUILD_PLAN.md).

## Local run: 13 December 2026

Run on one computer (web and API with `npm run dev`), on branch `feature/tracking-and-deploy`.
Orders were saved to a file (`ORDERS_FILE`), not to Supabase.

| # | Test | What happened | Result |
|---|------|---------------|--------|
| 1 | 30 × 42 in, mat and clear glass, quantity 2 | Rs 11,136 each, Rs 22,272 total. This matches the formula worked out by hand. Width 0 and −3 show "Width and height must be more than 0." | Pass |
| 2 | Place an order, then refresh the admin page | FQ-1002 was listed with the right name, phone, item and total, also after a refresh. An earlier order was still there after the API restarted. | Pass |
| 3 | Admin moves the order to "Quality check and packing" (our "Ready" stage); the customer tracks it | Tracking showed step 4 of 6 highlighted, with a date on each finished step. A wrong phone showed only "No order matches that number and phone." | Pass |
| 4 | Change a price rule after an order is placed | The minimum price was raised to Rs 90,000 per frame. A new order cost Rs 180,000. FQ-1002 stayed at Rs 22,272. | Pass |
| 5 | Send an order with an edited price to the API | Both tries (an edited item price and an edited total) were rejected with 400, and no order was created. | Pass |

Tests 1 to 3 were done on the pages in the browser. Tests 4 and 5 were done with requests to the API,
because the site has no page for changing price rules or sending an edited price.

The same tests also run automatically in `apps/api/test/acceptance.test.ts`.

## Live run

Not done yet. The site is not deployed. Run all 5 tests again on the live URL before tagging `v1.0.0`.

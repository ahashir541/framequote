# FrameQuote

Custom Frame Price Calculator & Order Tracker — Semester Project for **Web Technologies (CS-102)**, GU-Tech (Al Ghazali University).

FrameQuote helps wholesale buyers and shop customers get an instant price for a custom frame and place an order: enter the artwork size, choose a border and glass type, see a calculated estimate, submit the request, and track its status until delivery.

**Live site:** https://framequote-web.vercel.app (the website and API run on Vercel, the database on Supabase). The steps are in [DEPLOY.md](DEPLOY.md).

The prices are sample prices for this project.

## Screenshots

The customers and orders in these pictures are made up.

| Home | Frames |
|------|--------|
| ![Home page](docs/screenshots/home.png) | ![Frames page with filters](docs/screenshots/frames.png) |

| Design your frame | Cart and checkout |
|-------------------|-------------------|
| ![Studio with a live preview](docs/screenshots/studio.png) | ![Cart with a price breakdown](docs/screenshots/cart.png) |

| Track order | Admin |
|-------------|-------|
| ![Order timeline](docs/screenshots/track.png) | ![Admin order list](docs/screenshots/admin.png) |

## Team

| Name | Roll No. | Role |
|------|----------|------|
| Syed Hashir Ali | 2622-4CS-026 | Developer |
| Ibadullah | 2622-4CS-028 | Partner |

## Getting started

Requirements: Node.js 22 or newer, npm, Git.

```bash
git clone https://github.com/ahashir541/framequote.git
cd framequote
npm install
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
```

Open `apps/api/.env` and fill in two values:

- `QUOTE_TOKEN_SECRET`: a long random text. This command makes one:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `ADMIN_EMAIL` and `ADMIN_KEY`: the email and password for the admin page. Change the password from `change-me`.

The API does not start without both of them.

Then start the site:

```bash
npm run dev
```

You do not need a database to try it. Without Supabase, orders are saved in `apps/api/data/orders.json`.

- Web app: http://localhost:3000
- API health check: http://localhost:4000/api/v1/health

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the web app and the API together |
| `npm test` | Runs all tests |
| `npm run lint` | Checks code style |
| `npm run build` | Builds every app and package |

## Admin page

1. Open http://localhost:3000/admin, or press **Admin** in the menu.
2. Type the `ADMIN_EMAIL` and `ADMIN_KEY` (the password) from `apps/api/.env` and press **Log in**.
3. You see every order, newest first, with the customer, the items and the total.
4. Press the next stage to move an order forward. You can also put it on hold or cancel it. An order can't be cancelled after it is shipped.
5. Press **Send WhatsApp update** to open WhatsApp with a message to the customer already typed.

6. Press **Materials and prices** to change prices, and to add frames, borders, glass, pictures and photos.

The browser forgets the login when you log out or close the tab. Never share the password or commit it.

## Project structure

```text
apps/web            Next.js frontend (App Router, Tailwind, TypeScript)
apps/api            Express API (TypeScript, Zod)
packages/pricing    Shared pricing engine used by web and API
packages/types      Shared TypeScript types
supabase/           Database tables, security rules and starting data
docs/               Proposal, build plan, test results and screenshots
```

## Project proposal

See [docs/FrameQuote_Semester_Project_Proposal.pdf](docs/FrameQuote_Semester_Project_Proposal.pdf).

## Features

1. Browse frames and filter them by style, material, colour and size
2. Design a frame: artwork size in inches or centimetres, moulding, single or double mat, glass and hanging, with a live preview
3. Upload a picture and see if it is sharp enough for the chosen size. The shop gets it with the order
4. See the rate of every material, and the price and its breakdown while designing
5. Frame match: a short quiz that suggests a frame
6. Cart and checkout, with a note for the shop, and cash on delivery or bank transfer
7. Send an order as a gift with a QR code
8. Track an order with its number and phone
9. Admin page: orders with everything needed to make them, status updates, materials, prices and bank details
10. AI frame advice: the AI looks at the picture and the wall colour, and suggests up to three frames
11. Many shops on one website, each with its own frames, prices, orders and admin

An order moves through these stages: Order confirmed → Printing → Frame assembly → Quality check and packing → Shipped → Delivered.

## How the price is calculated

```text
one frame = moulding (by length, plus waste) + mat (by area) + glass (by area) + labour (by size) + hanging
total     = one frame, with a minimum price and a quantity discount, × quantity
```

The code is in `packages/pricing`. The API always calculates the price itself, so a price changed in the browser is ignored.

## AI frame advice

In the studio, open **Not sure? Get frame advice** and press **Ask AI**.

1. The website makes the picture smaller and sends it to our API with the wall colour.
2. The API sends them to an AI model, with the list of this shop's frames and mats.
3. The AI picks up to three frames and gives a reason for each.
4. The API removes anything that is not in the shop's list.

The AI never decides a price and never places an order. Our API does not save the picture, but it goes to the AI service, and the page says so. If the AI is off or fails, the page still shows advice from our own colour rules.

It needs `AI_GATEWAY_URL`, `AI_GATEWAY_MODEL` and `AI_GATEWAY_API_KEY` in `apps/api/.env`. See `apps/api/.env.example`. The code is in `apps/api/src/ai`.

## The customer's own picture

1. When the customer adds the frame to the cart, the website asks our API for a place to upload.
2. The browser sends the file straight to a private folder in Supabase Storage (`order-pictures`), in full quality.
3. The order holds only the picture's id. The API checks that the file arrived.
4. The admin presses **Download** in the order list and gets a link that works for 10 minutes.

A file stays in the folder if the customer uploads it but never orders. The code is in `apps/api/src/orders/pictures.ts`.

**Before deploying,** run `supabase/migrations/20261224000011_order_pictures_and_bank_details.sql` on the database. Then write the bank details in **Materials and prices** to offer bank transfer.

## The frame catalogue

1. In **Admin, Materials and prices, Frame samples**, press **Add sample**. Fill in the strip photo, name, code, price, sizes in mm, material, finish, description and size drawing.
2. In the studio, the customer presses **Choose from catalogue**. The samples open next to the preview, with search and filters.
3. Pressing a sample changes the frame and the price at once. The catalogue stays open, so samples can be compared.

Crop the strip photo so that only the wood is left: the preview builds all four sides of the frame from it. A frame without a strip photo is drawn in its colour and says "No photo yet". Only use photos that the shop took itself or may use.

**Before deploying,** run `supabase/migrations/20261224000012_frame_samples.sql` on the database. Without it, the shop's materials do not load.

## Architecture

| Part | Built with | Responsibility |
|------|------------|----------------|
| Frontend | Next.js, React, Tailwind CSS | Pages, studio, cart, tracking, admin page |
| Backend | Express, Zod | Checks the input, calculates prices, saves orders, checks the admin login, asks the AI |
| Database | Supabase (Postgres) | Materials, price rules, orders, status history |

## Git workflow

- `main` is always working code; no direct pushes for features.
- Each feature is built on its own branch (`feature/<name>`) and merged through a pull request reviewed by the partner.
- Small commits with clear messages.
- Secrets live in environment variables (`.env`), never in the repository.

## Many shops

Anyone can open a shop at `/start`. Each shop has its own pages at `/s/<shop>`, its own admin login at `/s/<shop>/admin`, and its own frames, prices and orders.

- **Website:** the pages under `src/app/s/[shop]` are the same pages as the main shop. `ShopLink` and `apiFetch` keep links and API calls inside the shop.
- **API:** `/api/v1/shops/<shop>/...` answers for one shop. Every shop gets its own router and its own stores (`src/shops/shop-router.ts`), so one shop cannot reach another's data.
- **Database:** every material, price rule and order has a `shop_id`. The first shop is `framequote`. Owners' passwords are saved only as a hash.
- **Main admin:** the "Shops" tab at `/admin` lists all shops and can pause one.

`node scripts/sample-shops.mjs <API address> <file for the logins>` opens 3 sample shops with their own data.

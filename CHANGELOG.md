# Changelog

## Unreleased (after v1.0.0)
- Admin can edit prices, labour charges, discounts, materials and items, and upload photos (#34–#37).
- Real wood texture in the frame preview (#38).
- Admin logs in with an email and password (#39).
- Many shops, frame advice and WhatsApp order confirmation (#40).
- AI frame advice in the studio, with a free AI service (#43, #44).
- Customers can leave a note for the shop, and the studio shows material rates (#45).
- Three calligraphy pieces to frame in the studio, under "Pick a masterpiece".
- The header menu no longer breaks on tablets.
- The picture a customer chose or uploaded now reaches the shop with the order. Uploads are private.
- The admin sees the picture, mat, glass, hanging and payment of every order.
- Shops fill in their bank details. Until then, checkout only offers cash on delivery.
- An order on hold can only be resumed at the stage where it was paused.
- Limits on wrong logins for the main admin, on orders and on uploads.
- Frames are real samples: the admin adds a strip photo, code, size drawing and description, and customers choose from a catalogue next to the live preview.

## v1.0.0 (2026-12-13)
- Catalog: home, frames list and product pages, with the catalog API (#15–#17, #21).
- Database: Supabase tables, seed data and RLS on every table (#18).
- Pricing engine with 100% test coverage and a signed quote API (#19).
- Custom Frame Studio with live price, and Live Wall Preview (#19, #26).
- Cart, cash on delivery checkout, Gift Mode with a QR surprise, and the Frame Match Quiz (#19).
- Order tracking and the admin stage flow with WhatsApp updates (#19, #22, #23).
- Saved orders, admin stats, SEO/PWA and the 404 page (#20).
- Real public-domain paintings in the frames (#28).
- Deploy on Vercel and Render, with Node 22 CI (#20, #29, #31, #32).

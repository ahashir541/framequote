-- Sample data for local development. Prices in paisa (Rs 1 = 100 paisa).
-- SKUs and prices match apps/api/src/catalog/seed-data.ts, which the studio shows (a test checks this).

insert into frame_mouldings (sku, name, material, colour, finish, face_width_mm, depth_mm, rebate_depth_mm, price_per_ft_paisa, stock_ft, synonyms, is_active) values
  ('mld-golden-crystal', 'Golden Crystal', 'polystyrene', 'gold', 'Gloss gold leaf effect', 45, 22, 11, 32000, 300, '{golden crystal,sunehri,gold crystal}', true),
  ('mld-walnut-classic', 'Walnut Classic', 'wood', 'walnut', 'Satin walnut stain', 32, 20, 10, 30000, 300, '{walnut,brown wood,akhrot}', true),
  ('mld-black-matte', 'Black Matte', 'wood', 'black', 'Matte black paint', 25, 18, 9, 22000, 300, '{black,kala,matte black}', true),
  ('mld-sheesham-natural', 'Sheesham Natural', 'wood', 'natural', 'Clear lacquer on sheesham', 38, 22, 11, 34000, 300, '{sheesham,natural wood}', true),
  ('mld-silver-line', 'Silver Line', 'aluminium', 'silver', 'Brushed silver anodised', 12, 25, 13, 26000, 300, '{silver,chandi}', true),
  ('mld-ivory-gallery', 'Ivory Gallery', 'wood', 'white', 'Soft ivory paint', 40, 24, 12, 28000, 300, '{white,safaid,ivory}', true),
  ('mld-shalimar-ornate', 'Shalimar Ornate', 'wood', 'gold', 'Antique gold with dark wash', 65, 30, 15, 48000, 300, '{antique gold,ornate,naqshi}', true),
  ('mld-charcoal-slim', 'Charcoal Slim', 'aluminium', 'black', 'Charcoal powder coat', 10, 22, 11, 24000, 300, '{}', true),
  ('mld-ayat-e-karima', 'Ayat-e-Karima Gold', 'polystyrene', 'gold', 'Brushed gold, corner plates', 45, 25, 13, 32000, 300, '{ayat e karima,calligraphy,islamic,sunehri}', true),
  ('mld-mashallah', 'Mashallah Gold', 'polystyrene', 'gold', 'Polished gold, double frame', 45, 25, 13, 32000, 300, '{mashallah,calligraphy,islamic,sunehri}', true),
  ('mld-lauh-e-qurani', 'Lauh-e-Qurani Gold', 'polystyrene', 'gold', 'Satin gold, corner plates', 45, 25, 13, 32000, 300, '{lauh e qurani,calligraphy,islamic,sunehri}', true),
  ('mld-rosewood-heritage', 'Rosewood Heritage', 'wood', 'walnut', 'Rosewood stain with gold lip', 42, 24, 12, 36000, 300, '{}', true),
  ('mld-white-float', 'White Float', 'polystyrene', 'white', 'Smooth white', 20, 35, 18, 20000, 300, '{white,safaid}', true),
  ('mld-champagne-bevel', 'Champagne Bevel', 'aluminium', 'gold', 'Brushed champagne', 15, 20, 10, 27000, 300, '{}', true),
  ('mld-ebony-baroque', 'Ebony Baroque', 'polystyrene', 'black', 'Black with silver rub', 70, 32, 16, 44000, 300, '{}', true),
  ('mld-old-teak', 'Old Teak', 'wood', 'natural', 'Oiled teak', 30, 20, 10, 30000, 300, '{}', false);

insert into matboards (sku, name, colour, price_per_sqft_paisa, is_active) values
  ('mat-ivory', 'Ivory', 'ivory', 18000, true),
  ('mat-white', 'Bright white', 'white', 18000, true),
  ('mat-black', 'Black core', 'black', 22000, true),
  ('mat-sage', 'Sage green', 'sage', 22000, true);

insert into glazing (sku, name, price_per_sqft_paisa, is_active) values
  ('glz-clear', 'Clear glass', 25000, true),
  ('glz-anti-glare', 'Anti-glare glass', 45000, true),
  ('glz-uv-acrylic', 'UV acrylic', 65000, true),
  ('glz-none', 'No glazing', 0, true);

insert into hardware (sku, name, fee_paisa, is_active) values
  ('hw-wall-hook', 'Wall hook and D-rings', 15000, true),
  ('hw-table-stand', 'Table stand (up to 12 × 16 in)', 20000, true),
  ('hw-security', 'Security hangers', 35000, false);

insert into ready_made_products (sku, slug, name, moulding_sku, width_mm, height_mm, price_paisa, stock) values
  ('RM-GCR-1824', 'golden-crystal-18x24', 'Golden Crystal 18 x 24', 'mld-golden-crystal', 457, 610, 650000, 12),
  ('RM-WAL-1216', 'walnut-classic-12x16', 'Walnut Classic 12 x 16', 'mld-walnut-classic', 305, 406, 320000, 20),
  ('RM-BLK-0810', 'black-matte-8x10', 'Black Matte 8 x 10', 'mld-black-matte', 203, 254, 150000, 40),
  ('RM-WHT-1620', 'ivory-gallery-16x20', 'Ivory Gallery 16 x 20', 'mld-ivory-gallery', 406, 508, 280000, 15),
  ('RM-ANT-2436', 'shalimar-ornate-24x36', 'Shalimar Ornate 24 x 36', 'mld-shalimar-ornate', 610, 914, 1450000, 6),
  ('RM-OAK-1114', 'sheesham-natural-11x14', 'Sheesham Natural 11 x 14', 'mld-sheesham-natural', 279, 356, 260000, 18);

insert into price_rules (version, waste_factor, min_price_paisa, labour_bands) values
  (1, 0.10, 100000, '[{"max_ui": 40, "paisa": 30000}, {"max_ui": 60, "paisa": 50000}, {"max_ui": 80, "paisa": 80000}, {"max_ui": 1000, "paisa": 120000}]');

insert into price_tiers (kind, tier, min_qty, discount_pct) values
  ('retail', null, 5, 5),
  ('retail', null, 10, 8),
  ('wholesale', 1, 10, 15),
  ('wholesale', 2, 25, 22),
  ('wholesale', 3, 50, 30);

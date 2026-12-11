-- Sample data for local development. Prices in paisa (Rs 1 = 100 paisa).

insert into frame_mouldings (sku, name, material, colour, finish, face_width_mm, depth_mm, rebate_depth_mm, price_per_ft_paisa, stock_ft, synonyms) values
  ('MLD-GCR-38', 'Golden Crystal', 'polystyrene', 'gold', 'crystal', 38, 25, 12, 18000, 400, '{golden crystal,sunehri,gold crystal}'),
  ('MLD-WAL-25', 'Classic Walnut', 'wood', 'brown', 'satin', 25, 20, 10, 15000, 350, '{walnut,brown wood,akhrot}'),
  ('MLD-BLK-20', 'Black Matte', 'wood', 'black', 'matte', 20, 18, 9, 9000, 600, '{black,kala,matte black}'),
  ('MLD-WHT-20', 'Gallery White', 'wood', 'white', 'matte', 20, 18, 9, 9000, 500, '{white,safaid}'),
  ('MLD-SLV-30', 'Silver Line', 'aluminium', 'silver', 'brushed', 30, 22, 11, 14000, 250, '{silver,chandi}'),
  ('MLD-ANT-50', 'Antique Gold Ornate', 'polystyrene', 'gold', 'antique', 50, 30, 15, 26000, 180, '{antique gold,ornate,naqshi}'),
  ('MLD-OAK-30', 'Natural Oak', 'wood', 'light brown', 'natural', 30, 22, 11, 16000, 300, '{oak,natural wood}'),
  ('MLD-GRN-25', 'Emerald Green', 'polystyrene', 'green', 'gloss', 25, 20, 10, 12000, 200, '{green,hara,emerald}');

insert into matboards (sku, name, colour, price_per_sqft_paisa) values
  ('MAT-OFW', 'Off-White', 'off-white', 6000),
  ('MAT-BLK', 'Black', 'black', 6000),
  ('MAT-CRM', 'Cream', 'cream', 6000),
  ('MAT-GRN', 'Deep Green', 'green', 7000);

insert into glazing (sku, name, price_per_sqft_paisa) values
  ('GLZ-NONE', 'None', 0),
  ('GLZ-CLR', 'Standard Clear', 8000),
  ('GLZ-AG', 'Anti-Glare', 14000),
  ('GLZ-UV', 'UV-Filtering Acrylic', 22000);

insert into hardware (sku, name, fee_paisa) values
  ('HW-DRING', 'D-rings and wire', 15000),
  ('HW-SAW', 'Sawtooth hanger', 5000),
  ('HW-EASEL', 'Easel back', 20000);

insert into ready_made_products (sku, slug, name, moulding_sku, width_mm, height_mm, price_paisa, stock) values
  ('RM-GCR-1824', 'golden-crystal-18x24', 'Golden Crystal 18 x 24', 'MLD-GCR-38', 457, 610, 650000, 12),
  ('RM-WAL-1216', 'classic-walnut-12x16', 'Classic Walnut 12 x 16', 'MLD-WAL-25', 305, 406, 320000, 20),
  ('RM-BLK-0810', 'black-matte-8x10', 'Black Matte 8 x 10', 'MLD-BLK-20', 203, 254, 150000, 40),
  ('RM-WHT-1620', 'gallery-white-16x20', 'Gallery White 16 x 20', 'MLD-WHT-20', 406, 508, 280000, 15),
  ('RM-ANT-2436', 'antique-gold-24x36', 'Antique Gold Ornate 24 x 36', 'MLD-ANT-50', 610, 914, 1450000, 6),
  ('RM-OAK-1114', 'natural-oak-11x14', 'Natural Oak 11 x 14', 'MLD-OAK-30', 279, 356, 260000, 18);

insert into price_rules (version, waste_factor, min_price_paisa, labour_bands) values
  (1, 0.10, 100000, '[{"max_ui": 40, "paisa": 30000}, {"max_ui": 60, "paisa": 50000}, {"max_ui": 80, "paisa": 80000}, {"max_ui": 1000, "paisa": 120000}]');

insert into price_tiers (kind, tier, min_qty, discount_pct) values
  ('retail', null, 5, 5),
  ('retail', null, 10, 8),
  ('wholesale', 1, 10, 15),
  ('wholesale', 2, 25, 22),
  ('wholesale', 3, 50, 30);

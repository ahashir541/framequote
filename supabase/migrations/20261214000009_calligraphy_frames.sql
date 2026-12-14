-- Three gold frames shown with calligraphy, for the first shop. Prices on the live site are read from this table.
-- A new, empty database gets these rows from seed.sql, so nothing is added there.
insert into frame_mouldings (sku, name, material, colour, finish, face_width_mm, depth_mm, rebate_depth_mm, price_per_ft_paisa, stock_ft, synonyms, is_active)
select * from (values
  ('mld-ayat-e-karima', 'Ayat-e-Karima Gold', 'polystyrene', 'gold', 'Brushed gold, corner plates', 45, 25, 13, 32000, 300, '{ayat e karima,calligraphy,islamic,sunehri}'::text[], true),
  ('mld-mashallah', 'Mashallah Gold', 'polystyrene', 'gold', 'Polished gold, double frame', 45, 25, 13, 32000, 300, '{mashallah,calligraphy,islamic,sunehri}'::text[], true),
  ('mld-lauh-e-qurani', 'Lauh-e-Qurani Gold', 'polystyrene', 'gold', 'Satin gold, corner plates', 45, 25, 13, 32000, 300, '{lauh e qurani,calligraphy,islamic,sunehri}'::text[], true)
) as new_frames
where exists (select 1 from frame_mouldings where shop_id = 'framequote');

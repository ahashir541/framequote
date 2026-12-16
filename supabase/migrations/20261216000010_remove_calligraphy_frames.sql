-- The three calligraphy pieces are pictures to frame, not frames. The studio now shows them
-- under "Pick a masterpiece", so they leave the list of frames. No order uses them.
delete from frame_mouldings
where shop_id = 'framequote' and sku in ('mld-ayat-e-karima', 'mld-mashallah', 'mld-lauh-e-qurani');

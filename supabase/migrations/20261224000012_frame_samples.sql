-- What a real sample of a moulding has: the supplier's code, and a drawing of its side with the sizes.
alter table frame_mouldings add column code text not null default '';
alter table frame_mouldings add column drawing_url text;

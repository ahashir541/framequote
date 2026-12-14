-- Many shops on one website. Every material, price and order now belongs to one shop.
-- "framequote" is the first shop. It is the default, so everything saved before this stays with it.

create table shops (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,40}$'), -- the shop's address: /s/<slug>
  name text not null,
  tagline text not null default '',
  city text not null default '',
  whatsapp text, -- 923001234567
  owner_email text,
  password_hash text, -- empty for "framequote": its login is a setting of the server
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
-- No policy at all: only our API can read this table, because it holds the owners' logins.
alter table shops enable row level security;

insert into shops (slug, name) values ('framequote', 'FrameQuote');

alter table frame_mouldings add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
alter table matboards add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
alter table glazing add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
alter table hardware add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
alter table artworks add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
alter table ready_made_products add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
alter table price_rules add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
alter table price_tiers add column shop_id text not null default 'framequote' references shops (slug) on delete cascade;
-- No cascade here: a shop with orders cannot be deleted by mistake.
alter table orders add column shop_id text not null default 'framequote' references shops (slug);
create index orders_shop on orders (shop_id, created_at desc);

-- Two shops may both sell a "Royal Oak", so a SKU is only unique inside one shop.
alter table ready_made_products drop constraint ready_made_products_moulding_sku_fkey;
alter table frame_mouldings drop constraint frame_mouldings_pkey, add primary key (shop_id, sku);
alter table matboards drop constraint matboards_pkey, add primary key (shop_id, sku);
alter table glazing drop constraint glazing_pkey, add primary key (shop_id, sku);
alter table hardware drop constraint hardware_pkey, add primary key (shop_id, sku);
alter table artworks drop constraint artworks_pkey, add primary key (shop_id, sku);
alter table ready_made_products add foreign key (shop_id, moulding_sku) references frame_mouldings (shop_id, sku);
alter table price_rules drop constraint price_rules_version_key, add unique (shop_id, version);

-- Opens a shop with the same charges and discounts as the first shop. The owner can change them.
create function create_shop(p_shop jsonb) returns void
language plpgsql set search_path = public as $$
declare
  new_slug text := p_shop ->> 'slug';
begin
  insert into shops (slug, name, tagline, city, whatsapp, owner_email, password_hash)
  values (new_slug, p_shop ->> 'name', p_shop ->> 'tagline', p_shop ->> 'city', p_shop ->> 'whatsapp',
          p_shop ->> 'ownerEmail', p_shop ->> 'passwordHash');

  insert into price_rules (shop_id, version, waste_factor, min_price_paisa, labour_bands)
  select new_slug, 1, waste_factor, min_price_paisa, labour_bands
  from price_rules where shop_id = 'framequote' order by version desc limit 1;

  insert into price_tiers (shop_id, kind, tier, min_qty, discount_pct)
  select new_slug, kind, tier, min_qty, discount_pct from price_tiers where shop_id = 'framequote';
end;
$$;

-- The order functions again, now for one shop at a time.
drop function place_order(jsonb, jsonb);
drop function find_order(text);
drop function find_gift_order(text);
drop function list_orders();
drop function change_order_status(text, order_stage, order_stage, text);

create function place_order(p_order jsonb, p_items jsonb, p_shop text default 'framequote') returns jsonb
language plpgsql set search_path = public as $$
declare
  o orders;
begin
  insert into orders (shop_id, customer_name, phone, address, city, payment, total_paisa, gift)
  values (
    p_shop, p_order ->> 'customerName', p_order ->> 'phone', p_order ->> 'address', p_order ->> 'city',
    (p_order ->> 'payment')::payment_method, (p_order ->> 'totalPaisa')::bigint,
    nullif(p_order -> 'gift', 'null'::jsonb)
  )
  returning * into o;

  insert into order_items (order_id, line_no, price_rule_id, snapshot, unit_price_paisa, qty)
  select o.id, line.n, (line.item ->> 'priceRuleId')::integer, line.item -> 'snapshot',
         (line.item ->> 'unitPricePaisa')::integer, (line.item ->> 'qty')::integer
  from jsonb_array_elements(p_items) with ordinality as line (item, n);

  return order_json(o);
end;
$$;

create function find_order(p_code text, p_shop text default 'framequote') returns jsonb
language sql stable set search_path = public as $$
  select order_json(o) from orders o where o.code = p_code and o.shop_id = p_shop;
$$;

create function find_gift_order(p_token text, p_shop text default 'framequote') returns jsonb
language sql stable set search_path = public as $$
  select order_json(o) from orders o where o.gift ->> 'token' = p_token and o.shop_id = p_shop;
$$;

-- Newest first. Gift photos are left out because they are large.
create function list_orders(p_shop text default 'framequote') returns jsonb
language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(order_json(o) #- '{gift,photo}' order by o.created_at desc, o.code desc), '[]'::jsonb)
  from orders o where o.shop_id = p_shop;
$$;

-- Moves an order only if it is still at the stage the API checked (p_from). Returns null if it is not.
create function change_order_status(
  p_code text, p_from order_stage, p_to order_stage, p_note text, p_shop text default 'framequote'
) returns jsonb
language plpgsql set search_path = public as $$
declare
  o orders;
begin
  update orders
  set status = p_to, paused_stage = case when p_to = 'on_hold' then p_from end
  where code = p_code and status = p_from and shop_id = p_shop
  returning * into o;

  if not found then
    return null;
  end if;

  update status_history set note = p_note
  where id = (select max(id) from status_history where order_id = o.id);

  return order_json(o);
end;
$$;

-- Only our API (service_role) may call these.
revoke execute on function
  create_shop(jsonb), place_order(jsonb, jsonb, text), find_order(text, text), find_gift_order(text, text),
  list_orders(text), change_order_status(text, order_stage, order_stage, text, text)
from public, anon, authenticated;

grant execute on function
  create_shop(jsonb), place_order(jsonb, jsonb, text), find_order(text, text), find_gift_order(text, text),
  list_orders(text), change_order_status(text, order_stage, order_stage, text, text)
to service_role;

-- Core tables for FrameQuote v1.0.
-- Money is stored in paisa (integer), lengths in millimetres.

create type user_role as enum ('customer', 'wholesale', 'workshop', 'admin');
create type order_stage as enum (
  'confirmed', 'printing', 'assembly', 'qc_packing', 'shipped', 'delivered', 'on_hold', 'cancelled'
);
create type payment_method as enum ('cod', 'bank_transfer');

-- One row per signed-up user, linked to Supabase Auth.
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  role user_role not null default 'customer',
  language text not null default 'en' check (language in ('en', 'ur')),
  created_at timestamptz not null default now()
);

create table wholesale_accounts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profiles (id) on delete cascade,
  business_name text not null,
  ntn text,
  tier smallint not null default 1 check (tier between 1 and 3),
  credit_limit_paisa integer not null default 0 check (credit_limit_paisa >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table frame_mouldings (
  sku text primary key,
  name text not null,
  material text not null,
  colour text not null,
  finish text not null,
  face_width_mm integer not null check (face_width_mm > 0),
  depth_mm integer not null check (depth_mm > 0),
  rebate_depth_mm integer not null check (rebate_depth_mm > 0),
  price_per_ft_paisa integer not null check (price_per_ft_paisa > 0),
  stock_ft integer not null default 0 check (stock_ft >= 0),
  texture_url text,
  synonyms text[] not null default '{}',
  is_active boolean not null default true
);

create table matboards (
  sku text primary key,
  name text not null,
  colour text not null,
  price_per_sqft_paisa integer not null check (price_per_sqft_paisa >= 0),
  is_active boolean not null default true
);

create table glazing (
  sku text primary key,
  name text not null,
  price_per_sqft_paisa integer not null check (price_per_sqft_paisa >= 0),
  is_active boolean not null default true
);

create table hardware (
  sku text primary key,
  name text not null,
  fee_paisa integer not null check (fee_paisa >= 0),
  is_active boolean not null default true
);

create table ready_made_products (
  sku text primary key,
  slug text not null unique,
  name text not null,
  moulding_sku text not null references frame_mouldings (sku),
  width_mm integer not null check (width_mm > 0),
  height_mm integer not null check (height_mm > 0),
  price_paisa integer not null check (price_paisa > 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  is_active boolean not null default true
);

-- Versioned: a change adds a new row, old orders keep their version.
create table price_rules (
  id serial primary key,
  version integer not null unique,
  waste_factor numeric(4, 2) not null default 0.10,
  min_price_paisa integer not null,
  labour_bands jsonb not null,
  valid_from timestamptz not null default now()
);

create table price_tiers (
  id serial primary key,
  kind text not null check (kind in ('retail', 'wholesale')),
  tier smallint,
  min_qty integer not null check (min_qty > 0),
  discount_pct numeric(5, 2) not null check (discount_pct between 0 and 100)
);

create sequence order_code_seq start 1001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('FQ-' || nextval('order_code_seq')),
  buyer_id uuid references profiles (id),
  customer_name text not null,
  phone text not null check (phone ~ '^03[0-9]{9}$'),
  address text not null,
  payment payment_method not null,
  status order_stage not null default 'confirmed',
  total_paisa integer not null check (total_paisa >= 0),
  created_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  price_rule_id integer not null references price_rules (id),
  snapshot jsonb not null,
  unit_price_paisa integer not null check (unit_price_paisa >= 0),
  qty integer not null check (qty > 0)
);

create table status_history (
  id bigserial primary key,
  order_id uuid not null references orders (id) on delete cascade,
  from_status order_stage,
  to_status order_stage not null,
  changed_by uuid references profiles (id),
  note text,
  changed_at timestamptz not null default now()
);

-- Writes a history row whenever an order's status changes.
create function log_order_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into status_history (order_id, from_status, to_status, changed_by)
    values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger orders_status_history
after insert or update of status on orders
for each row execute function log_order_status();

-- Creates a profile automatically for every new auth user.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

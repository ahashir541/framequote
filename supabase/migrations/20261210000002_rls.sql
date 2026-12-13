-- Row-Level Security: every table is locked down, then opened only as needed.

create function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role in ('admin', 'workshop')
  );
$$;

alter table profiles enable row level security;
alter table wholesale_accounts enable row level security;
alter table frame_mouldings enable row level security;
alter table matboards enable row level security;
alter table glazing enable row level security;
alter table hardware enable row level security;
alter table ready_made_products enable row level security;
alter table price_rules enable row level security;
alter table price_tiers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table status_history enable row level security;

-- Users cannot change their own role.
revoke update (role) on profiles from authenticated;

create policy "own profile read" on profiles for select using (id = auth.uid() or is_staff());
create policy "own profile update" on profiles for update using (id = auth.uid());

create policy "own trade account read" on wholesale_accounts for select
  using (profile_id = auth.uid() or is_staff());
create policy "apply for trade account" on wholesale_accounts for insert
  with check (profile_id = auth.uid() and status = 'pending');

-- Active catalog rows are public.
create policy "public mouldings" on frame_mouldings for select using (is_active or is_staff());
create policy "public mats" on matboards for select using (is_active or is_staff());
create policy "public glazing" on glazing for select using (is_active or is_staff());
create policy "public hardware" on hardware for select using (is_active or is_staff());
create policy "public products" on ready_made_products for select using (is_active or is_staff());
create policy "public retail tiers" on price_tiers for select using (kind = 'retail' or is_staff());
create policy "staff price rules" on price_rules for select using (is_staff());

-- Orders: buyers see their own; staff see all. Guests track through the API only.
create policy "own orders" on orders for select using (buyer_id = auth.uid() or is_staff());
create policy "own order items" on order_items for select using (
  is_staff() or exists (select 1 from orders o where o.id = order_id and o.buyer_id = auth.uid())
);
create policy "own order history" on status_history for select using (
  is_staff() or exists (select 1 from orders o where o.id = order_id and o.buyer_id = auth.uid())
);

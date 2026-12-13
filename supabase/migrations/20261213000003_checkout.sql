-- Checkout (I4): the extra columns an order needs, and the functions the API uses to save and read orders.

alter table orders
  add column city text not null default '',
  add column gift jsonb, -- {token, from, to, message, photo}
  add column paused_stage order_stage, -- the stage an "on hold" order goes back to
  alter column total_paisa type bigint; -- a big order can pass the integer limit (about Rs 21 million)

create unique index orders_gift_token on orders ((gift ->> 'token'));

alter table order_items add column line_no integer not null default 1;

-- One order with its items and history, in the shape the API uses.
create function order_json(o orders) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'code', o.code,
    'customerName', o.customer_name,
    'phone', o.phone,
    'address', o.address,
    'city', o.city,
    'payment', o.payment,
    'status', o.status,
    'pausedAt', o.paused_stage,
    'totalPaisa', o.total_paisa,
    'gift', o.gift,
    'createdAt', o.created_at,
    'items', (
      select jsonb_agg(i.snapshot || jsonb_build_object('priceRuleId', i.price_rule_id) order by i.line_no)
      from order_items i where i.order_id = o.id
    ),
    'history', (
      select jsonb_agg(
        jsonb_build_object('from', h.from_status, 'to', h.to_status, 'note', h.note, 'at', h.changed_at) order by h.id
      )
      from status_history h where h.order_id = o.id
    )
  );
$$;

-- Saves an order and its items together: if one line fails, nothing is saved.
create function place_order(p_order jsonb, p_items jsonb) returns jsonb
language plpgsql set search_path = public as $$
declare
  o orders;
begin
  insert into orders (customer_name, phone, address, city, payment, total_paisa, gift)
  values (
    p_order ->> 'customerName', p_order ->> 'phone', p_order ->> 'address', p_order ->> 'city',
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

create function find_order(p_code text) returns jsonb
language sql stable set search_path = public as $$
  select order_json(o) from orders o where o.code = p_code;
$$;

create function find_gift_order(p_token text) returns jsonb
language sql stable set search_path = public as $$
  select order_json(o) from orders o where o.gift ->> 'token' = p_token;
$$;

-- Newest first. Gift photos are left out because they are large.
create function list_orders() returns jsonb
language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(order_json(o) #- '{gift,photo}' order by o.created_at desc, o.code desc), '[]'::jsonb)
  from orders o;
$$;

-- Moves an order only if it is still at the stage the API checked (p_from). Returns null if it is not.
-- The orders_status_history trigger writes the history row; we add the note to it.
create function change_order_status(p_code text, p_from order_stage, p_to order_stage, p_note text) returns jsonb
language plpgsql set search_path = public as $$
declare
  o orders;
begin
  update orders
  set status = p_to, paused_stage = case when p_to = 'on_hold' then p_from end
  where code = p_code and status = p_from
  returning * into o;

  if not found then
    return null;
  end if;

  update status_history set note = p_note
  where id = (select max(id) from status_history where order_id = o.id);

  return order_json(o);
end;
$$;

-- Supabase lets every visitor call functions in "public". Only our API (service_role) may call these.
revoke execute on function
  order_json(orders), place_order(jsonb, jsonb), find_order(text), find_gift_order(text), list_orders(),
  change_order_status(text, order_stage, order_stage, text)
from public, anon, authenticated;

grant execute on function
  order_json(orders), place_order(jsonb, jsonb), find_order(text), find_gift_order(text), list_orders(),
  change_order_status(text, order_stage, order_stage, text)
to service_role;

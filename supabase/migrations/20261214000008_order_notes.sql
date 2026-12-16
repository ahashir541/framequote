-- A customer can write a short note with an order, for example "Please call before delivery".

alter table orders add column notes text not null default '';

-- The same two functions as before, now with the note.
create or replace function order_json(o orders) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'code', o.code,
    'customerName', o.customer_name,
    'phone', o.phone,
    'address', o.address,
    'city', o.city,
    'notes', o.notes,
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

create or replace function place_order(p_order jsonb, p_items jsonb, p_shop text default 'framequote') returns jsonb
language plpgsql set search_path = public as $$
declare
  o orders;
begin
  insert into orders (shop_id, customer_name, phone, address, city, notes, payment, total_paisa, gift)
  values (
    p_shop, p_order ->> 'customerName', p_order ->> 'phone', p_order ->> 'address', p_order ->> 'city',
    coalesce(p_order ->> 'notes', ''),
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

-- What a shop needs to make and be paid for an order: the customer's own picture, and its bank details.

-- Shown to customers who pay by bank transfer. While it is empty, the shop only takes cash on delivery.
alter table shops add column bank_details text not null default '';

-- A private folder: nobody can open a file here without a link from our API that works for a short time.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('order-pictures', 'order-pictures', false, 52428800, '{image/jpeg,image/png}')
    on conflict (id) do nothing;
  end if;
end $$;

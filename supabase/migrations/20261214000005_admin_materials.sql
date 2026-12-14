-- Lets the admin add frames, borders, glass, hanging items and pictures, with photos.

-- What the website shows about a material. Empty for the first ones, which are described in the code.
alter table frame_mouldings
  add column hex text check (hex ~ '^#[0-9a-f]{6}$'),
  add column style text,
  add column description text,
  add column photo_url text,
  add column added_on date not null default current_date;
alter table matboards
  add column hex text check (hex ~ '^#[0-9a-f]{6}$'),
  add column photo_url text;
alter table glazing add column description text;

-- Pictures a customer can put in the frame, next to the paintings that come with the website.
create table artworks (
  sku text primary key,
  name text not null,
  photo_url text not null,
  is_active boolean not null default true
);
alter table artworks enable row level security;
create policy "public artworks" on artworks for select using (is_active or is_staff());

-- A public folder for the photos. Only our API can add files: there is no policy that lets anyone else.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('shop-photos', 'shop-photos', true, 1048576, '{image/jpeg,image/png,image/webp}')
    on conflict (id) do nothing;
  end if;
end $$;

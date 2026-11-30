begin;
-- Ingredient and packaged-product IDs belong to different provider namespaces.
-- Preserve ingredient IDs; package identity is its unique barcode.
alter table public.products alter column spoonacular_id drop not null;
alter table public.products
  add column if not exists barcode text,
  add column if not exists parent_product_id text references public.products(id),
  add column if not exists serving_size text,
  add column if not exists nutrients jsonb,
  add column if not exists nutrition_source text,
  add column if not exists nutrition_source_url text;
create unique index if not exists products_barcode_idx on public.products(barcode);
create index if not exists products_parent_product_idx on public.products(parent_product_id);

create or replace function public.refresh_package_products() returns void
language sql set search_path = public as $sync$
  insert into public.products as existing
    (id, spoonacular_id, name, category, price, image_url, diet, barcode,
     parent_product_id, serving_size, nutrients, nutrition_source, nutrition_source_url)
  select 'barcode-' || n.barcode, null, b.package_name, p.category, n.price,
    p.image_url, '{}'::text[], n.barcode, p.id,
    n.serving_size, n.nutrients, n.source, n.source_url
  from public.product_barcode_nutrition n
  join public.product_barcodes b on b.barcode=n.barcode and b.package_name=n.product_name
  join public.products p on p.id=b.product_id and p.barcode is null
  on conflict (barcode) do update set
    name=excluded.name, category=excluded.category, price=excluded.price,
    image_url=excluded.image_url, parent_product_id=excluded.parent_product_id,
    serving_size=excluded.serving_size, nutrients=excluded.nutrients,
    nutrition_source=excluded.nutrition_source, nutrition_source_url=excluded.nutrition_source_url;
$sync$;
select public.refresh_package_products();

create or replace function public.sync_package_product_details() returns trigger
language plpgsql set search_path = public as $sync$
begin
  perform public.refresh_package_products();
  return null;
end;
$sync$;
create trigger sync_package_product_details
  after insert or update on public.product_barcode_nutrition
  for each statement execute function public.sync_package_product_details();
create trigger sync_package_product_mapping
  after insert or update on public.product_barcodes
  for each statement execute function public.sync_package_product_details();

create or replace function public.sync_shared_product_presentation() returns trigger
language plpgsql set search_path = public as $sync$
begin
  if new.barcode is null then
    update public.products set category=new.category,image_url=new.image_url
      where parent_product_id=new.id
      and (category is distinct from new.category or image_url is distinct from new.image_url);
  end if;
  return new;
end;
$sync$;
create trigger sync_shared_product_presentation
  after update of category,image_url on public.products
  for each row execute function public.sync_shared_product_presentation();
commit;

select count(*) as total_products,
  count(*) filter(where barcode is not null) as brand_products,
  count(*) filter(where barcode is not null and nutrition_source<>'unavailable'
    and serving_size<>'Unknown' and nutrients<>'{}'::jsonb) as with_nutrition,
  (select count(*) from public.products child join public.products parent on parent.id=child.parent_product_id
    where child.category is distinct from parent.category or child.image_url is distinct from parent.image_url) as presentation_mismatches
from public.products;

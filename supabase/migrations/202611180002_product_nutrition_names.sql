begin;

-- Full branded names identify products; barcodes identify package variants.
create table public.product_nutrition (
  product_name text primary key check (length(trim(product_name)) > 0)
);
insert into public.product_nutrition (product_name)
select distinct package_name from public.product_barcodes;

alter table public.product_barcode_nutrition add column product_name text;
update public.product_barcode_nutrition n set product_name = b.package_name
from public.product_barcodes b where b.barcode = n.barcode;
alter table public.product_barcode_nutrition alter column product_name set not null;
alter table public.product_barcode_nutrition add constraint package_nutrition_product_name_fkey
  foreign key (product_name) references public.product_nutrition(product_name) on update cascade;
create index package_nutrition_product_name_idx on public.product_barcode_nutrition(product_name);

alter table public.product_nutrition enable row level security;
grant select on public.product_nutrition to anon, authenticated;
revoke insert, update, delete on public.product_nutrition from anon, authenticated;
grant all on public.product_nutrition to service_role;
create policy "Anyone can read branded nutrition products"
  on public.product_nutrition for select to anon, authenticated using (true);
comment on table public.product_nutrition is
  'Full branded product names are primary keys. Each product has barcode-specific serving nutrition in product_barcode_nutrition.';
commit;

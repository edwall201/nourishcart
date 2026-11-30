-- Keep original package names intact for source matching; only display names gain a mock brand.
alter table public.products add column if not exists brand_name text;
with duplicates as (
  select id, count(*) over(partition by lower(name)) as copies,
    row_number() over(partition by lower(name) order by barcode) as position
  from public.products where barcode is not null
)
update public.products p set brand_name=(array['Hearthvale','Meadowbrook','Oakridge','Willowmere','Cedarfield'])[d.position::int]
from duplicates d where p.id=d.id and d.copies>1 and p.brand_name is null;

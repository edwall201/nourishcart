begin;

-- Package candidates point to an existing generic food, not package nutrition.
create table public.product_barcodes (
  barcode text primary key check (barcode ~ '^([0-9]{8}|[0-9]{12}|[0-9]{13}|[0-9]{14})$'),
  product_id text not null references public.products(id) on delete cascade,
  package_name text not null,
  source_product_id bigint not null,
  source_query text not null,
  match_type text not null default 'related_food' check (match_type = 'related_food'),
  created_at timestamptz not null default now()
);

create index product_barcodes_product_id_idx on public.product_barcodes(product_id);
alter table public.product_barcodes enable row level security;
grant select on public.product_barcodes to anon, authenticated;
revoke insert, update, delete on public.product_barcodes from anon, authenticated;
grant all on public.product_barcodes to service_role;
create policy "Anyone can look up catalog barcodes"
  on public.product_barcodes for select to anon, authenticated using (true);

comment on table public.product_barcodes is
  'Unreviewed package candidates linked to generic catalog foods. Never use generic nutrition as package nutrition.';

commit;

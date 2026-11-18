begin;

-- Package-label facts only; never copy nutrition from the generic ingredient.
create table public.product_barcode_nutrition (
  barcode text primary key references public.product_barcodes(barcode) on delete cascade,
  serving_size text not null check (length(trim(serving_size)) > 0),
  nutrients jsonb not null default '{}'::jsonb check (jsonb_typeof(nutrients) = 'object'),
  source text not null check (length(trim(source)) > 0),
  source_url text,
  fetched_at timestamptz not null default now()
);
comment on column public.product_barcode_nutrition.nutrients is
  'Per labeled serving: caloriesKcal, proteinG, carbsG, sugarsG, fatG, saturatedFatG, fiberG, sodiumMg, cholesterolMg, potassiumMg, calciumMg, ironMg. Missing values are unknown, never zero.';
alter table public.product_barcode_nutrition enable row level security;
grant select on public.product_barcode_nutrition to anon, authenticated;
revoke insert, update, delete on public.product_barcode_nutrition from anon, authenticated;
grant all on public.product_barcode_nutrition to service_role;
create policy "Anyone can read package nutrition"
  on public.product_barcode_nutrition for select to anon, authenticated using (true);
commit;

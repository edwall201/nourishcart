# Brand nutrition comparison

`product_nutrition.product_name` is the primary key: the complete branded name from `product_barcodes.package_name`. The app fetches these names in a single request with nested `product_barcode_nutrition` records.

Some catalog packages share the exact same name. Their barcode-specific serving sizes and nutrition stay in the child table so one package cannot overwrite another. `product_barcode_nutrition.product_name` references the name-keyed parent. Barcode remains a unique package identifier, and the app checks both name and barcode when choosing a nutrition record.

Comparison groups come from the existing catalog `source_query` (e.g. apple), and show the five saved packaged candidates together. Nutrition always belongs to the branded package, never its generic ingredient. The catalog grouping is not a guarantee that preparation or serving sizes are identical.

## Database setup

Apply migrations `202611180001_product_barcode_nutrition.sql` and `202611180002_product_nutrition_names.sql` in order. These were applied through the Supabase website for the current project.

Current import: 147 distinct complete names, 150 catalog packages, and 50 package nutrition records. Further provider requests stopped on HTTP 402. Missing nutrition stays unknown.

## Refresh nutrition

Run `node --import tsx scripts/fetch-package-nutrition.ts --limit=50` with the existing server-side `SPOONACULAR_API_KEY` in `.env`. The script validates the provider barcode, normalizes nutrient units, caches responses, and exports `catalog/package-nutrition.csv`. It never writes to Supabase directly. `--cached-only` regenerates the export without network requests.

Insert any new complete names into `product_nutrition` first. Import the CSV into the child table, matching existing rows on barcode when updating. Do not re-import existing barcodes as new rows. Keep provider keys out of app code and committed data.

Daily scheduled runs are capped at 50 new provider requests, skip existing cache entries, and preserve progress on quota errors. The schedule runs at 20:10 America/New_York, after the midnight UTC quota reset in both standard and daylight saving time.

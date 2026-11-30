# Spoonacular Catalog Import

This is a local development tool, not an Expo API client. It reads the root
`product-list.csv` and writes review data here. It does not change Shop's mock
catalog or require the app to have API credentials.

## Setup

Use Node 20.12+ (or a newer supported Node version), then run `npm ci`.
Put a newly generated `SPOONACULAR_API_KEY` in the ignored root `.env.local`.
Keep `.env.example` blank and never use an `EXPO_PUBLIC_` prefix for a secret.
Rotate any key previously shared in chat, screenshots, or source control.

## Commands

Validate all names without credentials, file output, or API calls:

```sh
npm run catalog:import -- --dry-run
npm run catalog:test
```

Fetch only the first food before spending quota on the whole list:

```sh
npm run catalog:import -- --limit 1 --output catalog/apple-preview.json
```

Inspect the JSON's matched name, preparation state, nutrition, and serving basis.
When satisfied, import the full list to a different file:

```sh
npm run catalog:import
```

The default output is `catalog/imported-products.json`. Each food uses up to two
API calls: ingredient search, then ingredient information for `amount=100&unit=g`.
Requests run sequentially and stop on errors, including quota failures. Completed
items are checkpointed; `complete: false` means the run stopped early. An existing
output is never overwritten unless you explicitly pass `--force` or `--resume`.
A fresh import to another file repeats requests, including previewed foods.

If HTTP 402 stops the run, check your Spoonacular dashboard for quota/plan
limits. Wait for quota to reset or restore plan access before retrying. First
inspect the remaining work without making requests:

```sh
npm run catalog:import -- --resume --dry-run
```

Then continue from the same output file:

```sh
npm run catalog:import -- --resume
```

For a non-default output file, pass the same `--output` when resuming. Saved
records are preserved and skipped. A request that failed partway through a food
may be repeated. Use the original CSV; changed or duplicate checkpoint queries
are rejected. Do not combine `--resume` with `--force`. Saved `needs-match`
records are skipped too, unless you supply an explicit ID override for them.
An override changing an existing match refetches that food.

## Match Review

Only one exact, case-insensitive name match is automatically fetched. Other
foods are saved as `needs-match` with candidate names and IDs. Do not blindly
select the first candidate: raw vs. cooked, meat cuts, and whole vs. ground
products can have different nutrition. Search only returns the first 10
candidates; use the provider documentation/console if the right match is absent.

After reviewing IDs, create a JSON mapping of CSV names to positive ingredient
IDs. For example, an override file for a reviewed apple match could contain:

```json
{ "apple": 9003 }
```

Run it with:

```sh
npm run catalog:import -- --matches catalog/matches.json --output catalog/reviewed-products.json
```

Manual IDs bypass search, but still require reviewing the returned matched name.
Overrides must use the CSV's trimmed, lower-case names.

## Output Contract

Successful records are marked `needs-review`, not production-ready `Product`s:

- Nutrition is explicitly for 100 g, not a suggested serving. Unexpected
  response quantities/units are rejected. Missing, negative, or unsupported
  nutrient values become `null`, never zero.
- Ingredient IDs, returned names, and matching methods are saved for review.
- Image URLs point to Spoonacular ingredient images; no images are downloaded.
- Prices are `null`, categories are `Uncategorized`, dietary tags are empty,
  and ingredients are `null`. Do not infer allergen safety or diet compatibility
  from ingredient names alone.
- API keys, request headers, and raw response bodies are not written to output.

Before wiring this data into Shop, assign reviewed categories and dietary tags,
decide how to handle unknown pricing (the current app requires a numeric price),
support remote images, and confirm the API plan's storage/display/attribution
terms. This tool deliberately does not replace `src/data/products.ts`.

References:

- https://spoonacular.com/food-api/docs#Ingredient-Search
- https://spoonacular.com/food-api/docs#Get-Ingredient-Information
- https://spoonacular.com/food-api/terms
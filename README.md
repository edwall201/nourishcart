# NourishCart

ECE 590 group project — a React Native (Expo) grocery delivery prototype that helps shoppers find products matching their dietary preferences and nutrition goals.

Team: Ryan Huang, Christine Yang, Keying Jia, Edward Huang

## Design

Figma design: [`docs/design/nourishcart.fig`](docs/design/nourishcart.fig) — the latest version of the
design, matching the final app. Open it in Figma with **File → Import** (or drag the file into the
Figma file browser).

## Getting started

Requirements: Node 22 LTS or newer and the **Expo Go** app on your phone (iOS App Store / Google Play).
For a simulator instead of a phone, install Xcode (iOS) or Android Studio (Android).

### 1. Install dependencies

```bash
git clone <this repo> nourishcart
cd nourishcart
npm ci          # install exact versions from package-lock.json
```

### 2. Configure the backend (required)

The product catalog and barcode lookup are served from the team's hosted **Supabase** project. The
app will not start without its URL and publishable (anon) key.

```bash
cp .env.example .env.local
```

Then fill in `.env.local`:

| Variable | Required | Value |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Provided with the project submission |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Yes | Provided with the project submission (`sb_publishable_…`) |
| `EXPO_PUBLIC_GEOAPIFY_API_KEY` | No | Enables checkout address autocomplete and "Use my location". Without it, checkout accepts a manually typed address. See [Delivery address and location](#delivery-address-and-location-edward--yh475). |
| `SUPABASE_SECRET_KEY`, `SPOONACULAR_API_KEY` | No | Only for the maintainer scripts in `scripts/` (catalog import, barcode upload). Not needed to run the app. |

Access to the database is controlled by Supabase Row Level Security, so the publishable key only
allows reading the catalog. Use the hosted project rather than a new one: `supabase/migrations/`
holds incremental changes to the existing schema and does not create the base `products` table.

If the keys are missing, the app stops on launch with
`Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.local`. Restart Expo
after editing `.env.local`.

### 3. Run the app

```bash
npm start       # start the Expo dev server, then scan the QR code with Expo Go
npm run ios     # or open directly in the iOS simulator (needs Xcode)
npm run android # or open directly in an Android emulator (needs Android Studio)
```

You can also press `i` (iOS simulator) or `a` (Android emulator) in the dev server. The first screen
is the NourishCart welcome page with **Build my dietary profile**.

Add packages with `npx expo install <package>` (not `npm install`) so versions stay compatible with the Expo SDK.

Before opening a merge request:

```bash
npm run lint
npm run typecheck
```

## Project structure

```
src/
  app/                  # Expo Router — every file is a screen
    _layout.tsx         # root stack (headers, modal, CartProvider)
    index.tsx           # 01 Welcome
    onboarding.tsx      # 02 Dietary onboarding
    (tabs)/             # bottom tabs
      _layout.tsx       #   Shop / Scan / Orders / Profile
      shop.tsx          #   03 Shop, 05 Filtered results, 15 Empty results
      scan.tsx          #   07 Scan product, 17 Camera denied
      orders.tsx        #   13 Orders and tracking
      profile.tsx       #   14 Profile and preferences
    filters.tsx         # 04 Filters and sorting (modal)
    product/[id].tsx    # 06 Product details
    compare/[id].tsx    # 20 Compare alternatives
    lookup/             # barcode lookup flow
      review.tsx        #   08 Barcode photo review
      result.tsx        #   09 Scan result
      not-found.tsx     #   18 Unknown barcode
      manual.tsx        #   19 Manual barcode entry
    cart.tsx            # 10 Cart
    checkout.tsx        # 11 Checkout
    order-confirmation.tsx  # 12 Order confirmation
    order/[id].tsx      # Order receipt, purchased items, and delivery progress
  components/           # shared UI (Button, Screen, NutritionOverview, ...)
  data/                 # nutrient definitions and default dietary profile
  hooks/                # shared hooks (screen orientation)
  lib/                  # Supabase catalog, search, barcode lookup, Geoapify, pricing
  state/                # app state providers: products, cart, filters, orders, profile
  theme.ts              # colors, spacing, radius, font sizes from Figma
  types.ts              # Product, DietaryProfile, CartItem, Order, ...
```

Keep non-screen code (components, hooks, utils) outside `src/app/`.

## Ownership

| Member             | Screens                                               | Supporting functionality                              |
| ------------------ | ----------------------------------------------------- | ----------------------------------------------------- |
| Keying             | Shop, search, filter modal                            | Product search, filtering, sorting                    |
| Christine          | Onboarding, dietary profile, product details, compare | Saved preferences, match explanations, alternatives   |
| Ryan               | Scanner, photo selection, lookup results              | Camera scanning, image decoding, manual barcode entry |
| Edward (`yh475`) | Cart, checkout, order confirmation, orders            | Geoapify, location, simulated orders                  |

## Dietary onboarding, profile, product details, and compare (Christine — `sy349`)

Onboarding and the Profile tab let shoppers build a dietary profile that shapes what they see across the app.

**Dietary preference** selects Vegan, Vegetarian, or No preference. Vegan and Vegetarian product pages show a colored badge; product detail pages show a green "Fits your dietary preferences" banner when the product matches or an amber warning when it does not.

**Nutrition preferences** offers presets (shortcuts) to quickly select a group of nutrients, followed by an individual chip list to customize exactly which nutrients appear on product pages. Daily targets in the section below are scoped to this same set: only selected nutrients are offered as targets, and the first two selected nutrients are pre-expanded by default. Changing the selection updates the daily targets section immediately.

**Daily targets** are optional per-nutrient goals or upper limits entered in the matching unit. Calories and other limits are labelled accordingly. Remove clears the entered amount and hides that field. Adding a target does not change the nutrient highlights. Only the nutrients chosen in "Nutrients to show" are available as targets.

**Ingredients to avoid** is a comma-separated list matched case-insensitively against product ingredient lists. Saving preferences also pushes this list into the shop filter state, so the shop immediately respects the same exclusions without opening the Filters modal.

Preferences are held in session memory and reset when the app restarts; no backend or device persistence is connected.

**Product details** shows full per-serving nutrition for the nutrients in the profile, marks missing values as Unknown, and shows a dietary-fit banner when a preference or avoidance list is active. The **Compare alternatives** button opens a comparison view.

**Compare alternatives** loads all barcode-matched catalog variants for the selected product. When more than one alternative exists, a horizontal chip row lets the shopper select which one to compare. The table shows the current product alongside the selected alternative. A **✓ Recommended** badge appears on one product using this priority: (1) exactly one product matches the active dietary profile; (2) the cheaper product when both prices are available; (3) the product with more protein. No badge is shown when the two products are tied on all criteria or when no alternative exists.

The shop list shows only generic catalog items. Branded barcode variants are excluded from browsing and appear only in the compare view, reached through a product's **Compare alternatives** button.

Run `npm run typecheck` and `npm run lint` for checks.

## Filters and sorting (Keying)

The Shop screen supports filtering and sorting products through a modal opened from the **Filters** button. Filters stay applied while you move between screens but reset when the app restarts.

Shop filters are separate from the dietary preferences saved in Profile: choosing Vegan in Profile does not filter the Shop automatically, and changing Shop filters does not update the Profile.

**Category**: At the top, slide to browse by product type: **All foods** (default), **Fruits**, **Meat & Poultry**, **Vegetables**, and **Seafood**. Category is session-only and resets when the app restarts. Products are tagged with their category in the Supabase `products` table.

**Filters**: Tap the **Filters** button to refine the product list. All filter settings persist within the current app session and are managed independently from dietary preferences saved in the Profile.

Dietary preference: Choose **Any diet** (default), **Vegan**, or **Vegetarian**.

- Vegan shows only products tagged `vegan`
- Vegetarian shows products tagged`vegetarian` (which includes vegan items)
- Tags come from the `diet` column in the Supabase `products` table
- Products with missing diet tags won't appear under that filter
- Tags can be fixed in the Supabase Table Editor without code changes

Nutrition per serving: Minimum protein (g) and maximum carbs (g) filter products by their per-serving nutrition values from the Supabase `products` table. These limits apply to individual products and are independent of daily targets in Profile. Leave a field empty for no limit. Negative or non-numeric entries show an inline error and block **Apply filters**.

Ingredients to avoid: A comma-separated list. Entries are trimmed, matched case-insensitively, and deduplicated. A product is hidden if any of its ingredients contains an avoided term. Because the current catalog contains single-ingredient foods, each product's ingredient list is just its own name (e.g., avoiding "chicken" hides chicken breast, chicken wings, whole chicken, and ground chicken).

Sort by: Choose from **Recommended** (default), **Price: low to high**, **Price: high to low**, or **Name: A to Z**. Sorting is applied after filtering. Recommended order reflects the original catalog order. Sort order persists until reset or changed.

Tap **Apply filters** to see results, or **Reset** to clear all filters to defaults without applying. Closing the modal without tapping Apply preserves the previous filter state.

### Testing and verification

Manual workflow on a device or simulator:

1. Open Shop and tap **Filters**.
2. Select a dietary preference and confirm the product list updates.
3. Enter a minimum protein value (e.g., 10 g) and apply; verify only high-protein products display.
4. Add an ingredient to avoid (e.g., "chicken") and confirm matching products are hidden.
5. Apply a price sort (high to low) and confirm order changes.
6. Close the filter modal; reopen Filters and confirm all previous values persist.
7. Tap **Reset** without applying; reopen Filters and confirm defaults are shown.
8. Apply new filters; confirm the product list updates and product cards remain scrollable.

Run `npm run lint`, `npm run typecheck`, and `npm run state:test` for linting, type safety, and filter state serialization checks.

## Delivery address and location (Edward — `yh475`)

Checkout supports manual addresses, Geoapify address autocomplete, and foreground
device location with Geoapify reverse geocoding. To enable lookup:

1. Create a project/key in [Geoapify MyProjects](https://myprojects.geoapify.com/).
2. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_GEOAPIFY_API_KEY`.
3. Restart Expo (`npm run ios` for the iOS simulator).

The key is bundled into the client app by Expo; use a dedicated client key and
configure restrictions appropriate to the target platform in Geoapify. Never
commit `.env.local`. Without a key, checkout explains that lookup is unavailable
and accepts a manually entered address.

Typing at least three characters searches after 400 ms and shows up to five
suggestions. Selecting a suggestion fills the address and saves its coordinates
on the simulated order. Editing the address clears those coordinates. Manual
entry remains available and does not require a suggestion or location permission.
Suggestions are not proof that an address is deliverable; review the full street
number and add the apartment/unit before placing an order.

“Use my location” requests only foreground permission, gets one position, stops
location updates, and sends the coordinates to Geoapify to fill an address. It can
be cancelled; editing the address also cancels pending work. Permission denial,
disabled location services, no results, network errors, rate limits, and timeouts
leave the existing address intact and allow manual entry. Blocked permission
provides an Open settings action. No background tracking is enabled. A custom
native build must be rebuilt for permission configuration changes; Expo Go uses
its own permission text.

For an iOS simulator demo, choose a simulated location in Simulator → Features →
Location before using location lookup. Test allow/deny permission, address
selection, editing after selection, offline lookup, and manual checkout. Orders,
including their coordinates, are saved on the device and survive app restarts.

Run `npm run test:delivery`, `npm run typecheck`, and `npm run lint` for checks.

In Your orders, tap an order's **View items & details** card to open its receipt.
The receipt shows purchased items, quantities, per-unit prices, line totals,
subtotal, delivery fee, total, address, delivery instructions, and simulated
delivery progress. It uses the product snapshots saved when placing the order,
so catalog changes do not alter past receipts. **Track order** on the confirmation
screen opens that specific order's receipt. Receipts remain available after an
app reload; an unknown order ID shows a link back to Your orders.

Cart and checkout estimate the North Carolina qualifying-food tax at 2% on the
grocery subtotal plus the retailer's delivery fee, rounded once to cents. The
current catalog is treated as qualifying groceries; this estimate is not a
general tax engine for prepared meals, soft drinks, supplements, or other states.
Checkout requires a recipient name and valid US phone number (10 digits or +1).
The receipt saves the recipient and tax breakdown with the order. Older orders
still load with their original totals and show when contact/tax details were not
recorded. These demo details remain in device-local storage.

Pricing references: [NCDOR qualifying food](https://www.ncdor.gov/taxes-forms/sales-and-use-tax/taxable-items/food-non-qualifying-food-and-prepaid-meal-plans)
and [NCDOR Sales and Use Tax Bulletins, SUTB 22](https://www.ncdor.gov/sutb-2026pdf/open).
Run `npm run test:checkout` and `npm run state:test` for pricing, contact validation,
and saved-order compatibility checks.

API references: [Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/),
[Geoapify autocomplete](https://apidocs.geoapify.com/docs/geocoding/address-autocomplete/),
[reverse geocoding](https://apidocs.geoapify.com/docs/geocoding/reverse-geocoding/).

## Barcode scanning, photo decoding, and lookup (Ryan — `yh478`)

Built the **Scan** tab and barcode lookup flow. Shoppers can scan a
product with their camera, choose a photo and confirm the barcode decoded on
their device, or enter the number manually. I added check digit validation,
a flashlight for low light, and retry options for camera or lookup errors.

Connected all three methods to Supabase and built tools to collect, validate,
and sync barcode mappings. I narrowed the list to
[150 barcode candidates](catalog/barcode-candidates-filtered.csv), five for each
of 30 catalog ingredients. The results show the package name and a related
catalog food. The nutrition, dietary tags, and demo prices describe that
generic food.

Added automated tests for barcode validation, database lookup and sync,
and photo decoding, including rotated images and photos with multiple codes.
Run `npm run barcodes:test` to check them.

## Android verification

Tested on 2026-11-10 using the Pixel 10 emulator, Android 17 (API 37.2),
and Expo Go 58.0.5. Start an Android emulator in Android Studio, then run
`npm run android` with the project's environment variables configured.

Verified on Android:

- Supabase catalog loading, adding products, and changing cart quantities.
- Checkout recipient fields and invalid-phone validation.
- Live Geoapify address suggestions and selecting a delivery address.
- Denying location permission preserves the address and allows checkout.
- Placing a simulated order, opening its purchased items, and Android Back navigation.
- Simulated delivery progress and saved orders surviving a process restart.
- Receipt arithmetic: two apples ($0.98) and one banana ($0.39), plus $2.99
  delivery and $0.09 tax, total $4.45.

[Android order receipt](docs/android-test-evidence/order-receipt.png)
records the tested order. Android bundle export also passed with
`npx expo export --platform android`.

Camera testing is excluded from this verification. Successful GPS lookup,
software-keyboard layout, physical-device testing, and a standalone Android
build remain unverified. The emulator run uses Expo Go.

## Workflow

1. `git pull` on `main`, then create a branch: `git checkout -b <netid>/<feature>`
2. Commit, then `git push -u origin <netid>/<feature>`
3. Open a merge request into `main`

Use your own NetID as the branch prefix. Edward's NetID is `yh475`; for example,
`git checkout -b yh475/checkout-update` and `git push -u origin yh475/checkout-update`.

## Nutrition fields and Spoonacular integration

The UI supports calories (kcal), protein, carbohydrates, total sugars, total fat,
saturated fat, fiber (g), sodium, cholesterol, potassium, calcium, and iron (mg).
Onboarding lets users choose highlights and optionally enter daily targets. Profile
shows the same selections. Full per-serving nutrition remains available on product
pages even when no highlights are chosen.

Official reference: https://spoonacular.com/food-api/docs#Get-Product-Information
and https://spoonacular.com/food-api/docs#Nutrition

`GET /food/products/{id}` supplies per-serving `nutrition.nutrients` and serving
metadata. `src/lib/spoonacularNutrition.ts` normalizes supported nutrient names and
g/mg units. Spoonacular's product example labels Calories as `cal`; the adapter
maps that food-calorie label to kcal. Missing or invalid values stay null (Unknown),
not zero. The broader API supports these fields, but individual grocery products
can contain only a subset. Grocery search supports calorie/protein/carbohydrate/fat
bounds; sugar, sodium, and other comparisons require inspecting detailed results.

The UI uses user-entered daily targets, not API `percentOfDailyNeeds`, which must
not be presented as a personalized target. Total sugars are not added sugars.
There is no automatic disease-based prescription or live API connection in this
frontend prototype. New sample-catalog fields without verified values show Unknown.


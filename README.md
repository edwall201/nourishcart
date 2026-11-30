# NourishCart

ECE 590 group project — a React Native (Expo) grocery delivery prototype that helps shoppers find products matching their dietary preferences and nutrition goals.

Team: Ryan Huang, Christine Yang, Keying Jia, Edward Huang

## Getting started

Requirements: Node 20+ and the **Expo Go** app on your phone (iOS App Store / Google Play).

```bash
npm ci          # install exact versions from package-lock.json
npm start       # start the Expo dev server, then scan the QR code with Expo Go
```

You can also press `i` (iOS simulator, needs Xcode) or `a` (Android emulator, needs Android Studio) in the dev server.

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
  components/           # shared UI (Button, Placeholder, ...)
  data/products.ts      # sample catalog (tofu, seitan) until Spoonacular is wired up
  state/cart.tsx        # cart state: useCart() → addToCart, setQuantity, ...
  theme.ts              # colors, spacing, radius, font sizes from Figma
  types.ts              # Product, DietaryProfile, CartItem, Order, ...
```

Keep non-screen code (components, hooks, utils) outside `src/app/`.

## Ownership

| Member | Screens | Supporting functionality |
|---|---|---|
| Keying | Shop, search, filter modal | Product search, filtering, sorting |
| Christine | Onboarding, dietary profile, product details, compare | Saved preferences, match explanations, alternatives |
| Ryan | Scanner, photo selection, lookup results | Camera scanning, image decoding, manual barcode entry |
| Edward | Cart, checkout, order confirmation, orders | Geoapify, location, simulated orders |

Some routes still render a `Placeholder` showing their Figma frame and owner.

### Christine's work

Dietary onboarding collects the user's preference (vegan / vegetarian / none), optional nutrient highlights, and per-nutrient daily targets. Product details shows full per-serving nutrition, scales values to a chosen portion (0.5–10 servings), and displays a contribution bar when a personal target exists. The Compare alternatives modal loads barcode-matched variants from the catalog, shows the current product alongside one selectable alternative, and badges the recommended product using the active dietary profile (falling back to price, then protein, when no preference is set). Shop search is filtered to generic catalog items; branded barcode variants appear only in the comparison view.

## Workflow

1. `git pull` on `main`, then create a branch: `git checkout -b <netid>/<feature>`
2. Commit, then `git push -u origin <netid>/<feature>`
3. Open a merge request into `main`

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


# Ten-food App Catalog

Shop now uses ten saved Spoonacular ingredient records from
`catalog/imported-products.json`. No ingredient API requests happen at app runtime.
Remote images still require an internet connection; failed images use demo artwork.

`src/data/products.ts` explicitly selects apple, carrot, chicken breast, salmon,
banana, broccoli, orange, cauliflower, chicken wings, and tilapia. Each selection
checks the saved ingredient ID, returned name, and 100 g nutrition basis. The
remaining checkpoint records are not displayed. Do not delete the imported JSON:
it is an app build input and must accompany the code when sharing the branch.

Categories, single-ingredient assumptions, vegan/vegetarian tags for plain produce,
and demonstration prices per 100 g are local app metadata, not API certifications
or market prices. Preparation and package allergens must still be checked.
One cart unit represents the displayed 100 g amount. Source nutrition is preserved,
including unknown values; 100 g is a comparison basis, not a recommended serving.

The original mock catalog has been removed. `getProduct` searches only the ten
imported foods; old mock IDs now use the existing product-not-found state.
These generic ingredients have no UPCs, so barcode lookup cannot match them
until verified barcode data is added.

The importer still writes review data rather than automatically publishing foods.
If a future import changes a selected match, review and update the explicit app
selection before building. Confirm Spoonacular's applicable storage, image,
attribution, and display terms before distributing a production build.
# Client-only Storage

Product and package nutrition are loaded from Supabase. AsyncStorage saves
cart, orders and applied filters; dietary preferences are session-only.

Versioned device-local keys:

| Key | Contents |
| --- | --- |
| `@nourishcart/filters/v1` | Applied shopping filters and sorting |
| `@nourishcart/cart/v1` | Cart product snapshots and quantities |
| `@nourishcart/orders/v1` | Simulated orders, including addresses and timestamps |

Persistent providers wait for stored state before mounting consumers. Writes are serialized
per provider. Invalid JSON or invalid records reset that state area to defaults.
A read failure permits an in-memory session without overwriting unread storage;
a write failure logs a generic warning and later changes can try saving again.
Writes are asynchronous: wait briefly after making a change before force-closing.
Cart and orders use separate keys; checkout is not a transactional database write.

Data is local to the app/device and is not synced between teammates or phones.
AsyncStorage is not encrypted. Use demonstration addresses; do not store secrets,
payment credentials, or API keys. Uninstalling or clearing app data removes it.
On web, storage belongs to the origin, so changing localhost ports changes storage.

To test on iPhone, restart Metro after installing the dependency, open the current
QR code in Expo Go, then:

1. Change and save dietary preferences.
2. Apply filters and a sort order.
3. Add two food units to the cart.
4. Reload the app: dietary preferences and targets reset to defaults (No preference);
   filters and cart are restored.
5. Place a demo order, wait briefly, reload, and confirm the cart remains empty,
   the order is visible, and the next order receives a different number.
6. Confirm Reset followed by Apply remains reset after reload.

Shop's query text and category selection are session-only. Filter state is
independent from session dietary preferences. Legacy `@nourishcart/profile/v1`
data is no longer read or written. Order tracking remains simulated and
uses elapsed time since the original placement timestamp.

Offline validation: `npm run state:test`, `npm run typecheck`, `npm run lint`.
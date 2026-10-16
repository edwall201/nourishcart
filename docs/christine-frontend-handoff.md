# Christine 前端變更與整合說明

Branch：`sy349/onboarding`。本文件整理這條 branch 相對目前本機 `main`（HEAD）的全部未提交變更，包含前幾次頁面實作及這次目標選擇器。尚未 commit、push 或 merge。

## 這次做了哪些主題

| 主題 | 完成內容 |
| --- | --- |
| Welcome | 沿用既有頁面，調整標題與商品插圖位置，支援較窄螢幕；導向 onboarding。 |
| Dietary onboarding | Vegan / Vegetarian / 無偏好、避開食材、營養關注快捷選項、12 項營養素自由加選。文字明確提示：選完 preference 還是可以額外勾選其他營養素。 |
| 每日目標 | 欄位跟隨上方已關注的營養素即時顯示；按「+ Add daily target」從已關注但已移除目標欄位的項目多選恢復。全部 12 項都可設目標，沒有自動推薦數值。 |
| Product details | 商品資訊、成分、未知資料、飲食匹配說明、關注營養素、食用份量試算、個人每日目標貢獻進度條、完整每份營養資訊、加入既有購物車。 |
| Profile | 顯示目前飲食偏好、關注營養素、每日目標及避開食材；可以回 onboarding 編輯。 |
| 共用狀態與 API 資料準備 | 新增 ProfileProvider / useProfile、營養素定義、Spoonacular 營養欄位轉換器；尚未發出即時 API 請求。 |

## 三個不同概念，整合時請分清楚

1. `preference`：Vegan / Vegetarian / none，和食材匹配有關。
2. `watchedNutrients`：商品頁優先顯示哪些營養素。快捷選項只改這份清單，不設定數值，也不宣稱商品符合某個營養門檻。
3. `dailyTargets`：使用者自己輸入的每日目標或上限，用來算單一商品食用份量的貢獻，不能直接拿來當「每份商品」篩選條件。

每日目標欄位預設沒有數值；空白不儲存，零、負數與非有效數字不能儲存。
新增目標欄位只能選已關注的營養素，不會改變關注清單，數值仍留空。
取消勾選營養素會隱藏其目標欄位，但保留已填的有效數值；Remove 清除數值並隱藏欄位，可透過加號恢復。改選快捷選項同樣保留已填的有效每日目標。
編輯時依已儲存的關注營養素顯示欄位並恢復數值；未關注項目的有效目標仍保留，重新勾選即可編輯。空白不儲存為目標數值。

商品頁的份數是「預計食用量」（0.5–10 份），不等於買幾包。進度條表示這個份量占自訂每日目標多少，並不是今天已吃多少。達到 goal 與超過 upper limit 使用不同文字；未知數據不計算百分比。新增每日目標不代表必須把全部商品營養素都設定一遍。

## 資料介面

從 `src/state/profile.tsx` 使用：

```tsx
const { profile, saveProfile } = useProfile()
```

Root layout 已包住 `ProfileProvider`。目前只有 onboarding、product details、profile 讀寫這個狀態，狀態只保留於本次 App 執行，重新啟動會重設，尚無 AsyncStorage / 後端。

`DietaryProfile` 新增以下 optional 欄位，舊的 profile 物件仍可編譯：

```ts
watchedNutrients?: NutrientId[]
dailyTargets?: Partial<Record<NutrientId, number>>
```

`Nutrition` 保留原本 `proteinG`、`carbsG`、`sugarsG`，新增其餘 9 個 optional 欄位。原有示範商品無須補假資料，缺欄位或 null 都顯示 Unknown；已知的 0 會正常顯示 0。

| 顯示名稱 | 程式 key | 單位 | 目前目標類型 |
| --- | --- | --- | --- |
| Calories | caloriesKcal | kcal | goal |
| Protein | proteinG | g | goal |
| Carbohydrates | carbsG | g | upper limit |
| Total sugars | sugarsG | g | upper limit |
| Total fat | fatG | g | upper limit |
| Saturated fat | saturatedFatG | g | upper limit |
| Fiber | fiberG | g | goal |
| Sodium | sodiumMg | mg | upper limit |
| Cholesterol | cholesterolMg | mg | upper limit |
| Potassium | potassiumMg | mg | goal |
| Calcium | calciumMg | mg | goal |
| Iron | ironMg | mg | goal |

目標類型是目前 UI 的顯示方式，所有數值由使用者提供，沒有依疾病或體重計算。
原有 `minProteinG` / `maxCarbsG` 仍保留為 legacy「每份篩選值」，這版 onboarding 儲存時設為 null；不把每日目標塞進這兩個欄位。`src/lib/match.ts` 舊有函式與簽章沒有更動。

## 其他頁面會不會受影響

| 區域 | 現況與整合事項 |
| --- | --- |
| Shop / search / filters | 沒有修改這些頁面或 ProductCard。Shop 目前仍把「Vegan preference applied」寫死，尚未讀 useProfile；搜尋只有文字與分類條件，Filter modal 仍是 placeholder。後續請串接真實偏好，避免顯示已套用但實際未篩選的訊息。不要用 watchedNutrients 或 dailyTargets 自動排除商品。 |
| Cart | 商品頁直接使用既有 `addToCart(product)`，沒有修改 cart state、數量或價格介面。但 Cart 的飲食匹配提示仍讀 `src/data/profile.ts` 的 demoProfile，可能與商品頁不一致；後續需改讀 useProfile。這是現有串接缺口，本 branch 沒有改隊友的 Cart 頁。 |
| Checkout / Orders | 沒有改訂單、金額、地址或配送邏輯。 |
| Scan / lookup | 沒有改掃描、相機權限或 lookup 頁。可沿用 `/product/[id]` 路由；目前 details 只找本機 sample catalog，API 新 id 尚不能直接顯示，需把取得的 product 接進商品資料來源。 |
| Compare | 已實作 `/compare/[id]`，並在 root stack 設為 modal。商品頁底部按鈕開啟比較表，呈現示範商品的價格、每份大小及關注營養素；關閉回原商品。沿用既有路由，無即時 API alternatives。 |
| 共用 Screen | 加入 bottom safe area，以及鍵盤拖動收起／點擊處理。使用 Screen 的頁面和所有透過 Placeholder 使用它的頁面會受影響；已自行處理底部間距的頁面請確認是否出現額外留白。 |
| Root layout / types | 新增 Provider 包裝與 optional 型別欄位；隊友若也改這兩個檔案，merge 時需一起保留既有 CartProvider、OrdersProvider 與新的 ProfileProvider。 |

## Spoonacular 串接事項

官方參考：<https://spoonacular.com/food-api/docs#Get-Product-Information>、<https://spoonacular.com/food-api/docs#Nutrition>。

- API 串接者可呼叫 `normalizeSpoonacularNutrition(servingLabel, response.nutrition.nutrients)`。呼叫方需先處理缺失的 nutrition / nutrients，並從 response.servings 組出清楚的每份單位；未知份量不要猜成每 100 g。
- 商品營養是每份數據，不能混用每 100 g 或整包數據。g / mg 依欄位轉換；缺失、負值、非有限數值或未知單位保留 null。
- API `Sugar` 對應 Total sugars，不是 Added sugars；不可把兩者當同一個欄位。
- `percentOfDailyNeeds` 沒有直接作為使用者的個人目標比例；本版用自訂 dailyTargets 計算。
- API 支援某欄位，不保證每個 grocery product 都有資料。商品搜尋只提供部分宏量營養素的界限參數，其餘需要拿詳細營養資料比較。
- 目前無 API key、無即時請求、無後端；不要把 sample catalog 當成真實完整食品標示。

## 檔案與合併範圍

主要頁面：`src/app/index.tsx`、`src/app/onboarding.tsx`、`src/app/product/[id].tsx`、`src/app/(tabs)/profile.tsx`、`src/app/compare/[id].tsx`。

共用修改：`src/app/_layout.tsx`、`src/components/Screen.tsx`、`src/types.ts`、`README.md`。

新增：`src/components/DietaryUI.tsx`、`src/components/DailyTargetsEditor.tsx`、`src/components/NutritionOverview.tsx`、`src/components/SwipeToShop.tsx`、`src/lib/swipe.ts`、`src/state/profile.tsx`、`src/data/nutrients.ts`、`src/lib/profileExplanation.ts`、`src/lib/spoonacularNutrition.ts`、本文件。

沒有新增 npm dependency，也沒有修改 package.json / package-lock.json。

## 驗證與手機檢查

已完成 TypeScript、lint、營養欄位／單位轉換與目標百分比的邏輯檢查。本次新增目標選擇器後，iOS 與 Android JavaScript bundle export 也都通過。Bundle export 不等於手機實際操作測試。

手機建議走一次：選 preference → 額外勾選營養素 → + 選兩個 daily targets → 輸入數值 → 取消勾選一個營養素 → 儲存 → Profile → 商品頁調份數 → 回來編輯確認保存。另確認 Cancel 不新增、同項不重複、全 12 項加入後不能繼續新增，以及鍵盤和選擇器在小螢幕上能正常捲動。

## 商品編輯返回、手勢與比較 modal 更新

- 商品頁傳 `edit=true` 與 `returnProductId` 進入 onboarding。儲存時驗證商品 id，使用 `router.dismissTo` 回原商品，保留原畫面的食用份數狀態。從 Profile 進入仍回 Profile；初次 onboarding 仍進 Shop。
- `NutritionOverview` 新增必填的 `onEdit` callback，目前只有商品頁使用它。若其他頁之後重用此元件，請提供編輯動作。
- 商品頁使用 `SwipeToShop` 捕捉明顯右滑；緩慢短距離、往左或垂直滑動不觸發返回。返回明確指向 Shop，不依賴上一頁可能是 Cart 或其他商品。頂部 Shop 按鈕使用相同返回動作。
- Root stack 將商品頁的原生返回手勢關閉，避免和自訂「右滑回 Shop」競爭；Compare 設為 modal。其他頁的手勢設定沒有更動。手機上的手勢與 modal 關閉體驗仍需實際操作確認。
- Compare 表格是每個商品的標示每份數據，明確列出 serving size；它不是整餐總量、不保證替代品符合所有偏好，也不把 Unknown 當 0。

## 商品頁與比較購物操作微調

- 商品頁始終顯示 View cart，包含購物車為 0 件時；導向既有 Cart 路由。商品頁與 Compare 各商品可用 − / + 選擇購買數量（1–99），沿用 addToCart(product, quantity)。
- 營養卡片縮小字級、內距和間距，每日目標與上限說明使用深色字，份量調整按鈕保留 44pt 觸控區。
- Compare modal 可直接將原商品或選中的替代商品加入既有 CartProvider，依各商品選擇的購買數量加購並顯示回饋，不自動關閉比較；可選擇 View cart 或 Close comparison。
- 以上未修改 cart reducer、價格計算或訂單資料介面。

Compare 加購按鈕目前為比較表欄位商品名稱旁的小型「Add to cart」按鈕，已移除下方重複的大型加購卡片；加入成功回饋及 View cart 保留。

## Daily targets 欄位跟隨關注營養素（最新行為）

Daily targets 現在直接依 watchedNutrients 顯示，快捷選項和逐項勾選會即時更新欄位。取消關注會隱藏欄位但保留已填的有效目標；Remove 清除數值並隱藏欄位，可透過加號恢復。加號只列出已關注但移除過目標欄位的營養素，不會新增關注項目。未選中的無效輸入不阻擋儲存，也不會儲存為數值。Profile 與商品頁沿用既有狀態和資料介面。

Compare modal 已移除 Choose an alternative 標題與選項，開啟即直接比較原商品與目前示範 catalog 中第一個其他商品；表頭的 Add to cart 按鈕保留。

Planned portion 已縮小成單行文字與小型份量調整器；它仍只影響營養試算，購買數量另行控制，商品頁加購按鈕會顯示所選數量與該批商品總價。

Cart 導覽更新：左上角 Shop、空購物車 Browse groceries 以及右滑手勢都使用 returnToShop，直接返回 Shop；root stack 關閉 Cart 原生返回手勢，避免回到上一個 Product。只改 Cart 導覽，購物車數量與金額邏輯不變。商品頁移除右滑提示文字，手勢保留。

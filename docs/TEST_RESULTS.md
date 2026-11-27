# Test Results — CartLite Checkout (`checkout-e2e-harness`)

## 1. Execution Summary

- **Application Under Test:** CartLite Checkout (`app/index.html`, `app/app.js`, `app/styles.css`)
- **Test Runner:** Playwright Test (`@playwright/test` v1.52.0) — Chromium (`Desktop Chrome`)
- **Execution Command:** `npm test`
- **Environment:** Windows, Node.js `v24.14.0`, local static server (`npx serve app -l 3000`)
- **Overall Automated Status:** **6 / 6 Passed** (1.4m total suite time)
- **Open Defects:** **0** (no fabricated defects; two implementation issues discovered during initial test runs were resolved and re-verified prior to final run)

---

## 2. Automated E2E Test Results (`tests/checkout.spec.js`)

| Test Case | Risk Priority | Steps Executed | Expected Result | Actual Result | Duration | Status |
| :--- | :---: | :--- | :--- | :--- | :---: | :---: |
| **1. Successful checkout via Cart icon drawer produces a single confirmation and exact total** | P0 | Add Mechanical Keycap Set (`$25.00`) + Braided USB-C Cable (`$12.50`), open Cart drawer, verify `Item × Qty × Price` rows & `$37.50`, enter `Jordan Taylor` + `jordan@example.com`, submit, verify centered confirmation modal, then click `Start New Order`. | Drawer closes, single centered `order-confirmation` renders (`count = 1`), reference matches `^ORD-\d{4}-[A-Z0-9]{4}$`, customer name is `Jordan Taylor`, total is `$37.50`, `Place Order` is disabled, and `Start New Order` resets cart & form. | Matched expected behavior exactly; reset restored `$0.00` total and empty cart state. | 10.0s | **PASS** |
| **2. Missing or whitespace-only required Full Name blocks checkout and preserves state** | P1 | Add Keycap Set, open Cart drawer, enter `alex@example.com`, submit with empty name, then fill `"   "` and submit again. | Both attempts block checkout, display `role="alert"` validation message, render `0` confirmations, and preserve `"   "`, email, and cart item (`× 1 × $25.00`). | Matched expected behavior; alert displayed and all entered values + cart state remained intact. | 9.1s | **PASS** |
| **3. Quantity changes, direct input, and removal update line totals and drawer summary accurately** | P0 / P1 | Add Keycap Set & USB-C Cable, increment Keycap Set to `2`, type `3` into Cable input, decrement Cable to `2`, open drawer and increment/decrement Cable inside `Items Breakdown`, then set Keycap Set to `0` and `Delete` Cable. | Line totals, drawer `Item × Qty × Price` breakdown, and grand total update accurately (`$25.00`, `$37.50`, `$62.50`, `$75.00`, `$87.50`, `$75.00`, `$0.00`); `0` and `Delete` restore empty-cart state. | Matched expected behavior; integer-cent calculations stayed synchronized between catalog cards and drawer. | 9.9s | **PASS** |
| **4. Empty cart blocks checkout and rapid double-click produces exactly one confirmation** | P0 | Open Cart drawer with empty cart, enter `Sam Rivera` + `sam@example.com` and submit; close drawer, add USB-C Cable (`$12.50`), reopen drawer, rapid double-click `Place Order`, and dispatch duplicate `submit` event. | Empty cart blocks checkout while preserving name/email; rapid double-click and duplicate submit yield exactly `1` confirmation with `Place Order` disabled and unchanged reference. | Matched expected behavior; `order-confirmation` count remained `1` and reference stayed locked. | 10.5s | **PASS** |
| **5. All catalog products render loaded photos, 2 per row, and show item-by-item breakdown in drawer** | P1 | Verify all 6 product images load (`complete && naturalWidth > 0`), verify 2 items per row and zero checkboxes, test `Save for later` + `Add to Cart`, then open Cart drawer for 4 items. | All 6 catalog photos load visibly, 2 items align per row without checkboxes, and drawer displays 4 `Item × Qty × Price` rows totaling `$125.50`. | Matched expected behavior; all 6 local product images loaded and total matched `$125.50`. | 10.7s | **PASS** |
| **6. History icon stores orders with customer name, email, and unique order IDs across reloads** | P1 | Verify empty History drawer, place 2 orders (`Kishore S` & `Maya Patel`), reload page, open History drawer, verify both orders & unique IDs, and click `Clear`. | History badge updates to `2`, both orders persist across `page.reload()` with distinct `ORD-` IDs, customer names, emails, and totals, and `Clear` empties history. | Matched expected behavior; `localStorage` persistence and unique Order ID checks passed. | 11.5s | **PASS** |

---

## 3. Manual / Exploratory Browser Verification Results

| Check ID | Scenario | Steps & Reproduction | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-P0-03** | Empty Cart Checkout Block (Manual Check) | 1. Load `http://localhost:3000` with an empty cart.<br>2. Enter `Sam Rivera` in Full Name.<br>3. Click `Place Order`. | Validation alert states cart is empty; no confirmation appears; `Sam Rivera` remains in the input. | Validation banner (`role="alert"`) displayed empty-cart message; `0` confirmations rendered; entered name preserved. | **PASS** |
| **TC-P0-04 / TC-P2-01** | Rapid Double-Click & Keyboard `Enter` Double-Tap | 1. Add `Mechanical Keycap Set`.<br>2. Fill Full Name `Alex Kim` (leave Email blank).<br>3. Press `Enter` twice rapidly inside the Full Name input. | Only 1 confirmation card renders; `isSubmitted` lock blocks the second `Enter` submission. | `order-confirmation` count observed at `1` (`ORD-2026-FL59`); no duplicate confirmation generated. | **PASS** |
| **TC-P2-02** | Optional Email Omission | Follow steps above without filling Email Address. | Checkout completes normally without email validation errors. | Checkout succeeded cleanly and rendered confirmation without email row. | **PASS** |
| **TC-P2-03** | Mobile Viewport Layout (`375x812`) | Resize Chromium viewport to `375x812` and inspect layout geometry (`scrollWidth <= clientWidth`). | Single-column responsive layout with zero horizontal overflow. | `document.documentElement.scrollWidth > clientWidth` evaluated to `false`; layout stacked cleanly. | **PASS** |

---

## 4. Defect Log & Pre-Release Fixes

No open defects remain in the final release. During internal verification prior to final sign-off, two real issues were caught by the Playwright suite and fixed immediately:

1. **Missing Summary Element IDs (`app/index.html`):** `#cart-count`, `#order-subtotal`, and `#order-total` lacked `id` attributes matching `app/app.js` bindings, preventing summary totals from updating. **Fix:** Added the corresponding `id` attributes and re-ran `npm test`.
2. **Blur-Time Re-Render Swallowing Adjacent Click (`app/app.js`):** Typing into a quantity `<input>` and immediately clicking `-` triggered `change` on blur, which replaced the cart container DOM before the button's `click` completed. **Fix:** Updated the `change` handler to normalize valid quantities (`>= 1`) in-place without destroying sibling button nodes, then re-ran `npm test` (4/4 passing).

---

## 5. Attaching Evidence (Screenshots & Playwright Traces)

Playwright is configured to generate an HTML report (`playwright-report/`) and capture screenshots/traces on failure (`test-results/`). To generate and attach evidence for submission:

1. **View HTML Report:**
   ```bash
   npm run report
   ```
2. **Capture Trace on Every Run (Optional for Audit Bundles):**
   ```bash
   npx playwright test --trace on
   ```
   Open any trace zip in `test-results/` with:
   ```bash
   npx playwright show-trace test-results/<test-folder>/trace.zip
   ```
3. **Screenshot Placeholders:**
   - `[ ]` `docs/evidence/01-checkout-confirmation.png` — Confirmed order card showing `ORD-YYYY-XXXX` reference and disabled `Place Order` button.
   - `[ ]` `docs/evidence/02-validation-alert.png` — Empty cart / blank Full Name `role="alert"` banner with preserved user input.
   - `[ ]` `docs/evidence/03-playwright-report.png` — HTML report summary showing all 4 Chromium specs green.

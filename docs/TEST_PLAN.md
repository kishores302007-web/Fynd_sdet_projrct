# Test Plan — CartLite Checkout (`checkout-e2e-harness`)

## 1. Scope & Objectives

This test plan covers the **CartLite Checkout** single-page application (`app/`) and its browser automation suite (`tests/`). The objective is to verify that customers can manage items accurately, receive clear validation feedback on common mistakes, and never trigger duplicate order confirmations.

**Out of Scope:** Backend persistence, payment gateway integration, authentication, and multi-currency conversion (the app is a client-side static checkout).

---

## 2. Risk-Based Test Matrix

### P0 — Critical Risks (Must Pass Before Release)

| ID | Risk Area | Scenario | Execution Mode | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- |
| **TC-P0-01** | Happy-Path Order Completion | Add one or more products, enter valid Full Name, submit via "Place Order". | Automated (`checkout.spec.js` #1) | Exactly 1 confirmation card renders with `ORD-YYYY-XXXX` reference, customer name, item breakdown, and exact total; "Place Order" becomes disabled. |
| **TC-P0-02** | Currency & Total Accuracy | Add both products (`$25.00` + `$12.50`), increment/decrement, set direct quantity, remove item. | Automated (`checkout.spec.js` #3) | Integer-cent math produces exact line totals and grand total (`$37.50`, `$62.50`, `$87.50`, `$75.00`, `$25.00`, `$0.00`) with zero rounding drift. |
| **TC-P0-03** | Empty Cart Checkout Block | Leave cart empty, enter valid name, click "Place Order". | Automated (`checkout.spec.js` #4) + Manual | Checkout is blocked; `role="alert"` validation message appears; no confirmation renders; entered customer name/email remain preserved. |
| **TC-P0-04** | Double-Submit / Idempotency Guard | Add item, enter valid name, rapidly double-click "Place Order" or dispatch duplicate submit. | Automated (`checkout.spec.js` #4) + Manual | Only 1 confirmation card exists (`toHaveCount(1)`), button is immediately disabled, and `isSubmitted` lock prevents duplicate references. |

### P1 — High Risks (Core Validation & Input Integrity)

| ID | Risk Area | Scenario | Execution Mode | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- |
| **TC-P1-01** | Blank Required Field | Add item, leave Full Name blank, click "Place Order". | Automated (`checkout.spec.js` #2) | Checkout is blocked; `role="alert"` error prompts for Full Name; optional email and cart items remain intact. |
| **TC-P1-02** | Whitespace-Only Name | Add item, enter `"   "` (spaces only) in Full Name, submit. | Automated (`checkout.spec.js` #2) + Manual | Trimmed check rejects input; validation alert displays; existing input text (`"   "`) and cart state are preserved. |
| **TC-P1-03** | Zero Quantity & Item Removal | Type `0` in quantity input or click "Remove" on active cart item. | Automated (`checkout.spec.js` #3) | Item is cleanly removed from the cart DOM; removing the last item restores the empty-cart state and resets total to `$0.00`. |
| **TC-P1-04** | Order Reset ("Start New Order") | After a confirmed order, click "Start New Order". | Automated (`checkout.spec.js` #1) | Confirmation disappears, cart empties, inputs clear, `isSubmitted` resets, and "Place Order" is re-enabled. |

### P2 — Edge Cases & Exploratory Usability

| ID | Risk Area | Scenario | Execution Mode | Expected Outcome |
| :--- | :--- | :--- | :--- | :--- |
| **TC-P2-01** | Keyboard `Enter` Double-Tap | Focus Full Name field with items in cart and press `Enter` twice rapidly. | Manual Exploratory | First `Enter` submits and locks the form; second `Enter` produces no duplicate confirmation. |
| **TC-P2-02** | Optional Email Omission | Add item, fill Full Name only, leave Email blank, submit. | Manual Exploratory | Checkout succeeds cleanly without requiring Email. |
| **TC-P2-03** | Responsive Mobile Layout | Resize viewport to mobile width (`375x812`). | Manual Exploratory | Two-column layout collapses cleanly to single column without horizontal overflow or overlapping controls. |

---

## 3. Automation Principles

- **Clean State Isolation:** Every Playwright test resets via `test.beforeEach` navigating to `/` (`http://localhost:3000`).
- **No Fixed Sleeps:** Zero `page.waitForTimeout()` calls; all synchronization uses Playwright web-first assertions (`toBeVisible`, `toHaveText`, `toHaveCount`, `toBeDisabled`, `toHaveValue`).
- **Page Object Model:** All selectors (`getByTestId`, `getByRole`) and user workflows live in `tests/pages/CheckoutPage.js`.

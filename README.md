# CartLite Checkout (`checkout-e2e-harness`)

A zero-dependency single-page checkout application (**CartLite Checkout**) paired with a Playwright end-to-end browser test suite and risk-based QA documentation.

---

## Project Structure

```text
checkout-e2e-harness/
├── app/
│   ├── assets/                # Local studio product photos (6 hardware items)
│   ├── index.html             # Semantic HTML5 checkout UI with data-testid hooks
│   ├── styles.css             # Frosted glassmorphism UI with tabular numerals
│   └── app.js                 # Integer-cents math, drawers, order history & idempotency lock
├── tests/
│   ├── pages/
│   │   └── CheckoutPage.js    # Page Object Model (getByTestId & getByRole locators)
│   └── checkout.spec.js       # 6 Playwright E2E checks (checkout, validation, totals, history, guard)
├── docs/
│   ├── TEST_PLAN.md           # Risk-based test plan (P0 / P1 / P2)
│   └── TEST_RESULTS.md        # Automated & manual exploratory test results
├── playwright.config.js       # Playwright Test config with managed static webServer
├── package.json               # Scripts & devDependencies (@playwright/test, serve)
└── README.md
```

---

## Architectural Highlights

- **Integer-Cents Currency Math:** Product prices (e.g., `2500` cents = `$25.00`, `1250` cents = `$12.50`) and all subtotals/grand totals are computed strictly in integer cents and formatted to `$XX.XX` only at render time, preventing IEEE-754 floating-point drift.
- **Cart Drawer, Centered Confirmation & Persistent History:** Clicking the header **Cart** icon opens an `Item × Quantity × Amount` breakdown drawer with inline `+`/`-` steppers and customer details; valid checkout closes the drawer and pops an animated centered confirmation modal while persisting unique `ORD-YYYY-XXXX` order records (with name and email) to `localStorage` under **History**.
- **Deterministic Idempotency Guard:** On valid checkout, `state.isSubmitted` locks synchronously before DOM updates and the `Place Order` button (plus cart/form inputs) is disabled immediately—preventing duplicate confirmations from rapid double-clicks or repeated `Enter` submissions.
- **Accessible Mistake Handling:** Uses `<form novalidate>` with custom validation (`role="alert"`) to block empty carts and blank/whitespace-only names while preserving all entered customer text and cart state.
- **SDET Testability Hooks:** Every interactive element, line total, order total, alert, history card, and confirmation field exposes stable `data-testid` attributes alongside semantic ARIA roles.
- **Page Object Model (POM) & Web-First Assertions:** `tests/pages/CheckoutPage.js` encapsulates locators and actions; `tests/checkout.spec.js` runs isolated tests from a clean state with zero `waitForTimeout` calls.

---

## Prerequisites

- **Node.js** `v18+` (includes `npm` and `npx`)
- Chromium browser installed for Playwright (one-time setup below)

---

## Quick Start

### 1. Install Dependencies & Browser

```bash
npm install
npx playwright install chromium
```

### 2. Run the App Locally (Manual Browser Exploration)

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Run the Automated Playwright Test Suite

Playwright automatically starts and stops `npx serve app -l 3000` via its `webServer` configuration—no separate server terminal is needed:

```bash
npm test
```

Optional modes:

```bash
npm run test:headed   # Watch tests execute in a visible Chromium window
npm run report        # Open the Playwright HTML test report
```

const { test, expect } = require('@playwright/test');
const { CheckoutPage } = require('./pages/CheckoutPage');

const KEYCAP_ID = 'keycap-set';
const CABLE_ID = 'usbc-cable';

test.describe('CartLite Checkout E2E Suite', () => {
  /** @type {CheckoutPage} */
  let checkout;

  test.beforeEach(async ({ page }) => {
    checkout = new CheckoutPage(page);
    await checkout.goto();
    await expect(page).toHaveTitle('CartLite Checkout');
    await expect(checkout.emptyCartMessage).toBeVisible();
    await expect(checkout.cartCount).toHaveText('0');
    await expect(checkout.checkoutDrawer).toBeHidden();
  });

  test('1. Successful checkout via Cart icon drawer produces a single confirmation and exact total', async () => {
    await checkout.addProduct(KEYCAP_ID);
    await checkout.addProduct(CABLE_ID);
    await expect(checkout.cartCount).toHaveText('2');

    // Open Order Summary drawer from Cart icon
    await checkout.openCartDrawer();
    await expect(checkout.checkoutDrawer).toBeVisible();
    await expect(checkout.drawerItem(KEYCAP_ID)).toContainText('Mechanical Keycap Set');
    await expect(checkout.drawerItem(KEYCAP_ID)).toContainText('× 1 × $25.00');
    await expect(checkout.drawerItem(CABLE_ID)).toContainText('Braided USB-C Cable');
    await expect(checkout.drawerItem(CABLE_ID)).toContainText('× 1 × $12.50');
    await expect(checkout.orderTotal).toHaveText('$37.50');

    await checkout.fillCustomerDetails('Jordan Taylor', 'jordan@example.com');
    await checkout.placeOrder();

    // Drawer closes and confirmation pops up in the center of the page
    await expect(checkout.checkoutDrawer).toBeHidden();
    await expect(checkout.orderConfirmation).toHaveCount(1);
    await expect(checkout.orderConfirmation).toBeVisible();
    await expect(checkout.orderReference).toHaveText(/^ORD-\d{4}-[A-Z0-9]{4}$/);
    await expect(checkout.confirmationCustomerName).toHaveText('Jordan Taylor');
    await expect(checkout.confirmationTotal).toHaveText('$37.50');
    await expect(checkout.placeOrderButton).toBeDisabled();
    await expect(checkout.validationError).toBeHidden();

    // Verify Start New Order resets the checkout cleanly
    await checkout.startNewOrder();
    await expect(checkout.orderConfirmation).toHaveCount(0);
    await expect(checkout.emptyCartMessage).toBeVisible();
    await expect(checkout.cartCount).toHaveText('0');

    await checkout.openCartDrawer();
    await expect(checkout.orderTotal).toHaveText('$0.00');
    await expect(checkout.customerNameInput).toHaveValue('');
    await expect(checkout.placeOrderButton).toBeEnabled();
  });

  test('2. Missing or whitespace-only required Full Name blocks checkout and preserves state', async () => {
    await checkout.addProduct(KEYCAP_ID);
    await checkout.openCartDrawer();
    await checkout.customerEmailInput.fill('alex@example.com');

    // Attempt submit with empty Full Name
    await checkout.placeOrder();
    await expect(checkout.validationError).toBeVisible();
    await expect(checkout.validationError).toContainText('full name');
    await expect(checkout.orderConfirmation).toHaveCount(0);
    await expect(checkout.customerEmailInput).toHaveValue('alex@example.com');
    await expect(checkout.orderTotal).toHaveText('$25.00');

    // Attempt submit with whitespace-only Full Name
    await checkout.customerNameInput.fill('   ');
    await checkout.placeOrder();
    await expect(checkout.validationError).toBeVisible();
    await expect(checkout.orderConfirmation).toHaveCount(0);
    await expect(checkout.customerNameInput).toHaveValue('   ');
    await expect(checkout.customerEmailInput).toHaveValue('alex@example.com');
    await expect(checkout.drawerItem(KEYCAP_ID)).toContainText('× 1 × $25.00');
  });

  test('3. Quantity changes, direct input, and removal update line totals and drawer summary accurately', async () => {
    await checkout.addProduct(KEYCAP_ID);
    await expect(checkout.lineTotal(KEYCAP_ID)).toHaveText('$25.00');

    await checkout.addProduct(CABLE_ID);
    await expect(checkout.lineTotal(CABLE_ID)).toHaveText('$12.50');
    await expect(checkout.cartCount).toHaveText('2');

    // Increment keycaps to 2 ($50.00) and cable to 3 ($37.50) via + and direct input
    await checkout.incrementProduct(KEYCAP_ID);
    await expect(checkout.qtyInput(KEYCAP_ID)).toHaveValue('2');
    await expect(checkout.lineTotal(KEYCAP_ID)).toHaveText('$50.00');

    await checkout.setQuantity(CABLE_ID, 3);
    await expect(checkout.lineTotal(CABLE_ID)).toHaveText('$37.50');
    await expect(checkout.cartCount).toHaveText('5');

    // Decrement cable back to 2 ($25.00)
    await checkout.decrementProduct(CABLE_ID);
    await expect(checkout.qtyInput(CABLE_ID)).toHaveValue('2');
    await expect(checkout.lineTotal(CABLE_ID)).toHaveText('$25.00');

    // Open drawer and verify item x qty x amount breakdown + grand total ($75.00)
    await checkout.openCartDrawer();
    await expect(checkout.drawerItem(KEYCAP_ID)).toContainText('× 2 × $25.00');
    await expect(checkout.drawerItem(KEYCAP_ID)).toContainText('$50.00');
    await expect(checkout.drawerItem(CABLE_ID)).toContainText('× 2 × $12.50');
    await expect(checkout.drawerItem(CABLE_ID)).toContainText('$25.00');
    await expect(checkout.orderTotal).toHaveText('$75.00');

    // Increase and decrease quantity directly inside the drawer
    await checkout.drawerIncButton(CABLE_ID).click();
    await expect(checkout.drawerQtyValue(CABLE_ID)).toHaveText('3');
    await expect(checkout.drawerItem(CABLE_ID)).toContainText('× 3 × $12.50');
    await expect(checkout.orderTotal).toHaveText('$87.50');

    await checkout.drawerDecButton(CABLE_ID).click();
    await expect(checkout.drawerQtyValue(CABLE_ID)).toHaveText('2');
    await expect(checkout.orderTotal).toHaveText('$75.00');
    await checkout.closeCartDrawer();

    // Setting quantity to 0 deletes the line item cleanly
    await checkout.setQuantity(KEYCAP_ID, 0);
    await expect(checkout.cartItem(KEYCAP_ID)).toHaveCount(0);
    await expect(checkout.cartCount).toHaveText('2');

    // Removing the remaining item restores empty-cart state
    await checkout.removeProduct(CABLE_ID);
    await expect(checkout.cartItem(CABLE_ID)).toHaveCount(0);
    await expect(checkout.emptyCartMessage).toBeVisible();
    await expect(checkout.cartCount).toHaveText('0');

    await checkout.openCartDrawer();
    await expect(checkout.orderTotal).toHaveText('$0.00');
  });

  test('4. Empty cart blocks checkout and rapid double-click produces exactly one confirmation', async ({ page }) => {
    // Empty cart check with valid customer name entered inside drawer
    await checkout.openCartDrawer();
    await checkout.fillCustomerDetails('Sam Rivera', 'sam@example.com');
    await checkout.placeOrder();

    await expect(checkout.validationError).toBeVisible();
    await expect(checkout.validationError).toContainText('cart is empty');
    await expect(checkout.orderConfirmation).toHaveCount(0);
    await expect(checkout.customerNameInput).toHaveValue('Sam Rivera');
    await expect(checkout.customerEmailInput).toHaveValue('sam@example.com');

    // Close drawer, add an item, reopen drawer, and rapid double-click Place Order
    await checkout.closeCartDrawer();
    await checkout.addProduct(CABLE_ID);
    await checkout.openCartDrawer();
    await expect(checkout.orderTotal).toHaveText('$12.50');

    await checkout.doubleClickPlaceOrder();

    await expect(checkout.orderConfirmation).toHaveCount(1);
    await expect(checkout.orderConfirmation).toBeVisible();
    await expect(checkout.placeOrderButton).toBeDisabled();
    await expect(checkout.confirmationTotal).toHaveText('$12.50');

    // Dispatching duplicate submit event while locked still yields only 1 confirmation
    const referenceBefore = await checkout.orderReference.textContent();
    await page.evaluate(() => {
      const form = document.getElementById('checkout-form');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await expect(checkout.orderConfirmation).toHaveCount(1);
    await expect(checkout.orderReference).toHaveText(referenceBefore);
  });

  test('5. All catalog products render loaded photos, 2 per row, and show item-by-item breakdown in drawer', async ({ page }) => {
    const productIds = [
      'keycap-set',
      'usbc-cable',
      'desk-mat',
      'wrist-rest',
      'switch-puller',
      'laptop-stand',
    ];

    for (const id of productIds) {
      const img = page.getByTestId(`product-image-${id}`);
      await expect(img).toBeVisible();
      await expect
        .poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0))
        .toBe(true);
    }

    await checkout.addProduct('desk-mat');
    await checkout.addProduct('wrist-rest');
    await checkout.addProduct('switch-puller');
    await checkout.addProduct('laptop-stand');

    // $34.00 + $29.50 + $14.00 + $48.00 = $125.50
    await expect(checkout.cartCount).toHaveText('4');

    // Unified layout has no separate "Your Cart" heading, no checkboxes, and 2 items per row
    await expect(page.getByRole('heading', { name: 'Your Cart' })).toHaveCount(0);
    await expect(page.locator('#catalog-list input[type="checkbox"]')).toHaveCount(0);

    const twoPerRow = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('#catalog-list .cart-style-item'));
      return cards.length >= 2 && cards[0].getBoundingClientRect().top === cards[1].getBoundingClientRect().top;
    });
    expect(twoPerRow).toBe(true);

    // Save for later removes item from cart; Add to Cart restores it
    await checkout.saveButton('desk-mat').click();
    await expect(checkout.savedTag('desk-mat')).toBeVisible();
    await expect(checkout.cartCount).toHaveText('3');

    await checkout.addProduct('desk-mat');
    await expect(checkout.qtyInput('desk-mat')).toHaveValue('1');
    await expect(checkout.cartCount).toHaveText('4');

    // Open Cart drawer and verify all 4 items are listed one by one
    await checkout.openCartDrawer();
    await expect(checkout.drawerItemsList.locator('.drawer-breakdown-row')).toHaveCount(4);
    await expect(checkout.orderTotal).toHaveText('$125.50');
  });

  test('6. History icon stores orders with customer name, email, and unique order IDs across reloads', async ({ page }) => {
    await expect(checkout.historyCount).toHaveText('0');
    await checkout.openHistoryDrawer();
    await expect(checkout.historyDrawer).toBeVisible();
    await expect(checkout.historyEmpty).toBeVisible();
    await checkout.closeHistoryDrawer();

    // Place Order 1
    await checkout.addProduct(KEYCAP_ID);
    await checkout.openCartDrawer();
    await checkout.fillCustomerDetails('Kishore S', 'kishore@example.com');
    await checkout.placeOrder();
    const ref1 = (await checkout.orderReference.textContent()).trim();
    await checkout.startNewOrder();

    // Place Order 2
    await checkout.addProduct(CABLE_ID);
    await checkout.openCartDrawer();
    await checkout.fillCustomerDetails('Maya Patel', 'maya@example.com');
    await checkout.placeOrder();
    const ref2 = (await checkout.orderReference.textContent()).trim();
    await checkout.startNewOrder();

    expect(ref1).not.toBe(ref2);
    await expect(checkout.historyCount).toHaveText('2');

    // Reload page to confirm localStorage persistence
    await page.reload();
    await expect(checkout.historyCount).toHaveText('2');

    await checkout.openHistoryDrawer();
    await expect(checkout.historyOrder(ref1)).toContainText('Kishore S');
    await expect(checkout.historyOrder(ref1)).toContainText('kishore@example.com');
    await expect(checkout.historyOrder(ref1)).toContainText('$25.00');

    await expect(checkout.historyOrder(ref2)).toContainText('Maya Patel');
    await expect(checkout.historyOrder(ref2)).toContainText('maya@example.com');
    await expect(checkout.historyOrder(ref2)).toContainText('$12.50');

    // Clear history resets cleanly
    await checkout.clearHistoryButton.click();
    await expect(checkout.historyCount).toHaveText('0');
    await expect(checkout.historyEmpty).toBeVisible();
  });

  test('7. Top search bar filters catalog items while preserving cart selections', async ({ page }) => {
    await expect(checkout.searchResultsCount).toHaveText('6 items');

    // Filter by product name
    await checkout.searchInput.fill('Walnut');
    await expect(checkout.searchResultsCount).toHaveText('1 of 6 items');
    await expect(page.getByTestId('product-wrist-rest')).toBeVisible();
    await expect(page.getByTestId('product-keycap-set')).toHaveCount(0);

    // Add filtered item to cart
    await checkout.addProduct('wrist-rest');
    await expect(checkout.cartCount).toHaveText('1');

    // Multi-word and punctuation-insensitive matching ("usb cable" / "usbc" -> Braided USB-C Cable)
    await checkout.searchInput.fill('usb cable');
    await expect(checkout.searchResultsCount).toHaveText('1 of 6 items');
    await expect(page.getByTestId('product-usbc-cable')).toBeVisible();

    await checkout.searchInput.fill('usbc');
    await expect(checkout.searchResultsCount).toHaveText('1 of 6 items');
    await expect(page.getByTestId('product-usbc-cable')).toBeVisible();

    // Price search ("$25" -> Mechanical Keycap Set)
    await checkout.searchInput.fill('$25');
    await expect(checkout.searchResultsCount).toHaveText('1 of 6 items');
    await expect(page.getByTestId('product-keycap-set')).toBeVisible();

    // Non-matching query displays empty-search state
    await checkout.searchInput.fill('nonexistent-xyz');
    await expect(checkout.searchResultsCount).toHaveText('0 of 6 items');
    await expect(checkout.searchEmptyMessage).toBeVisible();

    // Clearing search restores all 6 items and preserves cart selection
    await checkout.clearSearchButton.click();
    await expect(checkout.searchInput).toHaveValue('');
    await expect(checkout.searchResultsCount).toHaveText('6 items');
    await expect(page.getByTestId('product-keycap-set')).toBeVisible();
    await expect(checkout.cartCount).toHaveText('1');
    await expect(checkout.qtyInput('wrist-rest')).toHaveValue('1');
  });
});

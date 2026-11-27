class CheckoutPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.cartCount = page.getByTestId('cart-count');
    this.searchInput = page.getByTestId('search-input');
    this.clearSearchButton = page.getByTestId('clear-search-btn');
    this.searchResultsCount = page.getByTestId('search-results-count');
    this.searchEmptyMessage = page.getByTestId('search-empty-message');
    this.historyCount = page.getByTestId('history-count');
    this.openHistoryButton = page.getByTestId('open-history-btn');
    this.closeHistoryButton = page.getByTestId('close-history-btn');
    this.clearHistoryButton = page.getByTestId('clear-history-btn');
    this.historyDrawer = page.getByTestId('history-drawer');
    this.historyEmpty = page.getByTestId('history-empty');
    this.historyList = page.getByTestId('history-list');
    this.openCartButton = page.getByTestId('open-cart-btn');
    this.closeCartButton = page.getByTestId('close-cart-btn');
    this.checkoutDrawer = page.getByTestId('checkout-drawer');
    this.drawerItemsList = page.getByTestId('drawer-items-list');
    this.emptyCartMessage = page.getByTestId('empty-cart-message');
    this.orderSubtotal = page.getByTestId('order-subtotal');
    this.orderTotal = page.getByTestId('order-total');
    this.customerNameInput = page.getByTestId('customer-name-input');
    this.customerEmailInput = page.getByTestId('customer-email-input');
    this.validationError = page.getByRole('alert');
    this.placeOrderButton = page.getByTestId('place-order-btn');
    this.orderConfirmation = page.getByTestId('order-confirmation');
    this.orderReference = page.getByTestId('order-reference');
    this.confirmationCustomerName = page.getByTestId('confirmation-customer-name');
    this.confirmationTotal = page.getByTestId('confirmation-total');
    this.newOrderButton = page.getByRole('button', { name: 'Start New Order' });
  }

  async goto() {
    await this.page.goto('/');
  }

  async openHistoryDrawer() {
    await this.openHistoryButton.click();
  }

  async closeHistoryDrawer() {
    await this.closeHistoryButton.click();
  }

  historyOrder(reference) {
    return this.page.getByTestId(`history-order-${reference}`);
  }

  async openCartDrawer() {
    await this.openCartButton.click();
  }

  async closeCartDrawer() {
    await this.closeCartButton.click();
  }

  drawerItem(productId) {
    return this.page.getByTestId(`drawer-item-${productId}`);
  }

  drawerIncButton(productId) {
    return this.page.getByTestId(`drawer-inc-${productId}`);
  }

  drawerDecButton(productId) {
    return this.page.getByTestId(`drawer-dec-${productId}`);
  }

  drawerQtyValue(productId) {
    return this.page.getByTestId(`drawer-qty-${productId}`);
  }

  addButton(productId) {
    return this.page.getByTestId(`add-${productId}`);
  }

  cartItem(productId) {
    return this.page.getByTestId(`cart-item-${productId}`);
  }

  qtyInput(productId) {
    return this.page.getByTestId(`qty-${productId}`);
  }

  incButton(productId) {
    return this.page.getByTestId(`inc-${productId}`);
  }

  decButton(productId) {
    return this.page.getByTestId(`dec-${productId}`);
  }

  removeButton(productId) {
    return this.page.getByTestId(`remove-${productId}`);
  }

  lineTotal(productId) {
    return this.page.getByTestId(`line-total-${productId}`);
  }

  saveButton(productId) {
    return this.page.getByTestId(`save-${productId}`);
  }

  savedTag(productId) {
    return this.page.getByTestId(`saved-tag-${productId}`);
  }

  async addProduct(productId) {
    await this.addButton(productId).click();
  }

  async incrementProduct(productId) {
    await this.incButton(productId).click();
  }

  async decrementProduct(productId) {
    await this.decButton(productId).click();
  }

  async setQuantity(productId, quantity) {
    const input = this.qtyInput(productId);
    await input.fill(String(quantity));
  }

  async removeProduct(productId) {
    await this.removeButton(productId).click();
  }

  async fillCustomerDetails(name, email = '') {
    await this.customerNameInput.fill(name);
    if (email !== undefined) {
      await this.customerEmailInput.fill(email);
    }
  }

  async placeOrder() {
    await this.placeOrderButton.click();
  }

  async doubleClickPlaceOrder() {
    await this.placeOrderButton.dblclick();
  }

  async startNewOrder() {
    await this.newOrderButton.click();
  }
}

module.exports = { CheckoutPage };

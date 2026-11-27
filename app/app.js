(function () {
  'use strict';

  /**
   * Fixed product catalog using integer cents to avoid floating-point drift.
   */
  const PRODUCTS = [
    {
      id: 'keycap-set',
      name: 'Mechanical Keycap Set',
      description: 'PBT double-shot Cherry profile keycaps, 108-key ANSI layout.',
      category: 'Keyboards',
      variant: 'Standard ANSI (Pack of 1)',
      badge: '#1 Best Seller',
      priceCents: 2500,
      image: './assets/keycap-set.jpg',
    },
    {
      id: 'usbc-cable',
      name: 'Braided USB-C Cable',
      description: '1.8m double-sleeved paracord cable with aluminum connectors.',
      category: 'Cables',
      variant: '1.8m Charcoal (Pack of 1)',
      badge: 'Top Rated',
      priceCents: 1250,
      image: './assets/usbc-cable.jpg',
    },
    {
      id: 'desk-mat',
      name: 'Wool Felt Desk Mat',
      description: '900x400mm charcoal merino felt desk pad with stitched edges.',
      category: 'Desk Pads',
      variant: '900 x 400 mm (Pack of 1)',
      badge: '',
      priceCents: 3400,
      image: './assets/desk-mat.jpg',
    },
    {
      id: 'wrist-rest',
      name: 'Walnut Wrist Rest',
      description: 'Hand-finished American walnut palm support with chamfered front.',
      category: 'Ergonomics',
      variant: 'Solid Walnut 75% (Pack of 1)',
      badge: '',
      priceCents: 2950,
      image: './assets/wrist-rest.jpg',
    },
    {
      id: 'switch-puller',
      name: 'Titanium Switch Puller',
      description: 'Precision chamfered prongs for safe hot-swap switch removal.',
      category: 'Tools',
      variant: 'Matte Titanium (Pack of 1)',
      badge: '',
      priceCents: 1400,
      image: './assets/switch-puller.jpg',
    },
    {
      id: 'laptop-stand',
      name: 'Anodized Laptop Stand',
      description: 'CNC-milled slate aluminum riser with non-slip silicone pads.',
      category: 'Stands',
      variant: 'Space Slate (Pack of 1)',
      badge: 'Popular Pick',
      priceCents: 4800,
      image: './assets/laptop-stand.jpg',
    },
  ];

  const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map((product) => [product.id, product]));

  const TRASH_ICON_SVG = `
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
      <path d="M10 11v6"></path>
      <path d="M14 11v6"></path>
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
    </svg>
  `;

  const HISTORY_STORAGE_KEY = 'cartlite_order_history_v1';

  function loadOrderHistory() {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveOrderHistory(history) {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota / private-mode errors gracefully.
    }
  }

  const state = {
    cart: {}, // { [productId]: number }
    savedForLater: {}, // { [productId]: boolean }
    searchQuery: '',
    isSubmitted: false,
    validationMessage: '',
    lastOrder: null,
    orderHistory: loadOrderHistory(),
  };

  const dom = {
    catalogList: document.getElementById('catalog-list'),
    searchInput: document.getElementById('catalog-search'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    searchResultsCount: document.getElementById('search-results-count'),
    emptyCartBanner: document.getElementById('empty-cart-banner'),
    cartCount: document.getElementById('cart-count'),
    historyCount: document.getElementById('history-count'),
    openHistoryBtn: document.getElementById('open-history-btn'),
    closeHistoryBtn: document.getElementById('close-history-btn'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),
    historyDrawer: document.getElementById('history-drawer'),
    historyList: document.getElementById('history-list'),
    openCartBtn: document.getElementById('open-cart-btn'),
    closeCartBtn: document.getElementById('close-cart-btn'),
    checkoutDrawer: document.getElementById('checkout-drawer'),
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    drawerItemsList: document.getElementById('drawer-items-list'),
    orderSubtotal: document.getElementById('order-subtotal'),
    orderTotal: document.getElementById('order-total'),
    checkoutForm: document.getElementById('checkout-form'),
    customerNameInput: document.getElementById('customer-name'),
    customerEmailInput: document.getElementById('customer-email'),
    validationError: document.getElementById('validation-error'),
    placeOrderBtn: document.getElementById('place-order-btn'),
    confirmationRoot: document.getElementById('confirmation-root'),
  };

  function formatCents(cents) {
    return `$${(cents / 100).toFixed(2)}`;
  }

  function formatPriceParts(cents) {
    const dollars = Math.floor(cents / 100);
    const remainder = String(cents % 100).padStart(2, '0');
    return { dollars, remainder };
  }

  function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = String(value);
    return div.innerHTML;
  }

  function generateOrderReference() {
    const year = new Date().getFullYear();
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const existingRefs = new Set(state.orderHistory.map((order) => order.reference));
    let reference = '';

    do {
      let suffix = '';
      if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        const bytes = new Uint32Array(4);
        window.crypto.getRandomValues(bytes);
        for (let i = 0; i < 4; i += 1) {
          suffix += alphabet[bytes[i] % alphabet.length];
        }
      } else {
        for (let i = 0; i < 4; i += 1) {
          suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
        }
      }
      reference = `ORD-${year}-${suffix}`;
    } while (existingRefs.has(reference));

    return reference;
  }

  function getCartItems() {
    return PRODUCTS.filter((product) => (state.cart[product.id] || 0) > 0).map((product) => {
      const quantity = state.cart[product.id];
      return {
        ...product,
        quantity,
        lineTotalCents: product.priceCents * quantity,
      };
    });
  }

  function calculateTotals() {
    const items = getCartItems();
    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
    return { items, totalQuantity, totalCents };
  }

  function clearValidation() {
    state.validationMessage = '';
    dom.validationError.textContent = '';
    dom.validationError.hidden = true;
    dom.customerNameInput.classList.remove('input-invalid');
  }

  function showValidation(message, markNameInvalid) {
    state.validationMessage = message;
    dom.validationError.textContent = message;
    dom.validationError.hidden = false;
    dom.customerNameInput.classList.toggle('input-invalid', Boolean(markNameInvalid));
  }

  function renderDecButtonContent(quantity) {
    return quantity <= 1 ? TRASH_ICON_SVG : '&minus;';
  }

  function normalizeSearchText(value) {
    return String(value).toLowerCase().replace(/[^a-z0-9.]+/g, '');
  }

  function getFilteredProducts() {
    const query = state.searchQuery.trim().toLowerCase();
    if (!query) {
      return PRODUCTS;
    }

    const tokens = query.split(/\s+/).filter(Boolean);
    return PRODUCTS.filter((product) => {
      const priceText = formatCents(product.priceCents);
      const rawHaystack = [
        product.name,
        product.description,
        product.category,
        product.variant,
        product.badge,
        priceText,
      ]
        .join(' ')
        .toLowerCase();
      const compactHaystack = normalizeSearchText(rawHaystack);

      return tokens.every((token) => {
        const compactToken = normalizeSearchText(token);
        return (
          rawHaystack.includes(token) ||
          (compactToken.length > 0 && compactHaystack.includes(compactToken))
        );
      });
    });
  }

  function renderCatalog() {
    const disabledAttr = state.isSubmitted ? 'disabled' : '';
    const filteredProducts = getFilteredProducts();
    const hasQuery = state.searchQuery.trim().length > 0;

    dom.clearSearchBtn.hidden = !hasQuery;
    dom.searchResultsCount.textContent = hasQuery
      ? `${filteredProducts.length} of ${PRODUCTS.length} items`
      : `${PRODUCTS.length} items`;

    if (filteredProducts.length === 0) {
      dom.catalogList.innerHTML = `
        <div class="search-empty-state" data-testid="search-empty-message">
          <p>No items match "<strong>${escapeHtml(state.searchQuery.trim())}</strong>".</p>
          <button
            type="button"
            class="btn btn-secondary"
            data-action="clear-search"
            data-testid="search-reset-btn"
          >
            Clear search
          </button>
        </div>
      `;
      return;
    }

    dom.catalogList.innerHTML = filteredProducts.map((product) => {
      const qty = state.cart[product.id] || 0;
      const isSelected = qty > 0;
      const isSaved = Boolean(state.savedForLater[product.id]);
      const lineTotalCents = product.priceCents * qty;
      const { dollars, remainder } = formatPriceParts(product.priceCents);

      const badgeHtml = product.badge
        ? `
          <div class="item-badge-row">
            <span class="bestseller-badge">${escapeHtml(product.badge)}</span>
            <span class="category-label">in ${escapeHtml(product.category)}</span>
          </div>
        `
        : '';

      const controlsHtml = isSelected
        ? `
          <div class="item-actions-row" data-testid="cart-item-${product.id}">
            <div class="pill-stepper">
              <button
                type="button"
                class="pill-step-btn"
                data-action="dec"
                data-product-id="${product.id}"
                data-testid="dec-${product.id}"
                aria-label="Decrease quantity of ${escapeHtml(product.name)}"
                ${disabledAttr}
              >${renderDecButtonContent(qty)}</button>
              <input
                type="number"
                min="0"
                step="1"
                class="pill-qty-input tabular-nums"
                value="${qty}"
                data-action="qty-input"
                data-product-id="${product.id}"
                data-testid="qty-${product.id}"
                aria-label="Quantity for ${escapeHtml(product.name)}"
                ${disabledAttr}
              />
              <button
                type="button"
                class="pill-step-btn"
                data-action="inc"
                data-product-id="${product.id}"
                data-testid="inc-${product.id}"
                aria-label="Increase quantity of ${escapeHtml(product.name)}"
                ${disabledAttr}
              >+</button>
            </div>

            <button
              type="button"
              class="pill-action-btn"
              data-action="remove"
              data-product-id="${product.id}"
              data-testid="remove-${product.id}"
              aria-label="Remove ${escapeHtml(product.name)} from cart"
              ${disabledAttr}
            >Delete</button>

            <button
              type="button"
              class="pill-action-btn"
              data-action="save-later"
              data-product-id="${product.id}"
              data-testid="save-${product.id}"
              ${disabledAttr}
            >Save for later</button>
          </div>
        `
        : `
          <div class="item-actions-row">
            <button
              type="button"
              class="btn btn-primary pill-add-btn"
              data-action="add"
              data-product-id="${product.id}"
              data-testid="add-${product.id}"
              ${disabledAttr}
            >Add to Cart</button>
            ${
              isSaved
                ? '<span class="saved-tag" data-testid="saved-tag-' + product.id + '">Saved for later</span>'
                : ''
            }
          </div>
        `;

      const lineTotalHtml = isSelected
        ? `
          <div class="item-line-total">
            Line total:
            <strong class="tabular-nums" data-testid="line-total-${product.id}">
              ${formatCents(lineTotalCents)}
            </strong>
          </div>
        `
        : '';

      return `
        <article
          class="cart-style-item ${isSelected ? 'is-selected' : ''}"
          data-testid="product-${product.id}"
        >
          <div class="item-main-row">
            <div class="item-photo-box">
              <img
                src="${escapeHtml(product.image)}"
                alt="${escapeHtml(product.name)}"
                class="item-photo"
                data-testid="product-image-${product.id}"
              />
            </div>

            <div class="item-details">
              <h3 class="item-title">${escapeHtml(product.name)}</h3>
              <p class="item-desc">${escapeHtml(product.description)}</p>
              ${badgeHtml}

              <div class="item-price-row">
                <span class="item-price tabular-nums" aria-label="${formatCents(product.priceCents)}">
                  <span class="price-currency">$</span><span class="price-whole">${dollars}</span><sup class="price-cents">${remainder}</sup>
                </span>
                <span class="dispatch-badge">
                  <span class="dispatch-check" aria-hidden="true">&#10003;</span>express
                </span>
              </div>

              <p class="item-stock">In stock</p>
              <p class="item-variant"><strong>Variant:</strong> ${escapeHtml(product.variant)}</p>
              ${lineTotalHtml}
            </div>
          </div>

          ${controlsHtml}
        </article>
      `;
    }).join('');
  }

  function renderSummary() {
    const { items, totalQuantity, totalCents } = calculateTotals();
    const formatted = formatCents(totalCents);
    dom.emptyCartBanner.hidden = totalQuantity > 0;
    dom.cartCount.textContent = String(totalQuantity);
    dom.orderSubtotal.textContent = formatted;
    dom.orderTotal.textContent = formatted;

    if (items.length === 0) {
      dom.drawerItemsList.innerHTML =
        '<p class="drawer-empty-note" data-testid="drawer-empty-note">Your cart is empty.</p>';
      return;
    }

    const disabledAttr = state.isSubmitted ? 'disabled' : '';

    dom.drawerItemsList.innerHTML = `
      <ul class="drawer-breakdown-list">
        ${items
          .map(
            (item) => `
              <li class="drawer-breakdown-row" data-testid="drawer-item-${item.id}">
                <div class="drawer-item-top">
                  <span class="drawer-item-expr tabular-nums">
                    <strong>${escapeHtml(item.name)}</strong>
                    &times; ${item.quantity}
                    &times; ${formatCents(item.priceCents)}
                  </span>
                  <strong class="drawer-item-amount tabular-nums" data-testid="drawer-line-total-${item.id}">
                    ${formatCents(item.lineTotalCents)}
                  </strong>
                </div>
                <div class="drawer-item-controls">
                  <div class="drawer-qty-stepper">
                    <button
                      type="button"
                      class="drawer-qty-btn"
                      data-action="dec"
                      data-product-id="${item.id}"
                      data-testid="drawer-dec-${item.id}"
                      aria-label="Decrease quantity of ${escapeHtml(item.name)} in summary"
                      ${disabledAttr}
                    >${renderDecButtonContent(item.quantity)}</button>
                    <span class="drawer-qty-value tabular-nums" data-testid="drawer-qty-${item.id}">${item.quantity}</span>
                    <button
                      type="button"
                      class="drawer-qty-btn"
                      data-action="inc"
                      data-product-id="${item.id}"
                      data-testid="drawer-inc-${item.id}"
                      aria-label="Increase quantity of ${escapeHtml(item.name)} in summary"
                      ${disabledAttr}
                    >+</button>
                  </div>
                </div>
              </li>
            `
          )
          .join('')}
      </ul>
    `;
  }

  function renderFormLockState() {
    dom.placeOrderBtn.disabled = state.isSubmitted;
    dom.customerNameInput.disabled = state.isSubmitted;
    dom.customerEmailInput.disabled = state.isSubmitted;
  }

  function renderConfirmation() {
    if (!state.isSubmitted || !state.lastOrder) {
      dom.confirmationRoot.hidden = true;
      dom.confirmationRoot.innerHTML = '';
      document.body.classList.remove('modal-open');
      return;
    }

    const { reference, customerName, customerEmail, items, totalCents } = state.lastOrder;
    const emailRow = customerEmail
      ? `<p><strong>Email:</strong> ${escapeHtml(customerEmail)}</p>`
      : '';

    dom.confirmationRoot.hidden = false;
    document.body.classList.add('modal-open');
    dom.confirmationRoot.innerHTML = `
      <section
        class="card confirmation-card"
        role="dialog"
        aria-modal="true"
        data-testid="order-confirmation"
        aria-labelledby="confirmation-heading"
      >
        <div class="confirmation-header">
          <span class="confirmation-check-circle" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </span>
          <span class="confirmation-badge">Order Confirmed</span>
        </div>
        <h3 id="confirmation-heading" class="confirmation-title">Thank you for your order!</h3>
        <p class="confirmation-ref">
          Reference: <code data-testid="order-reference">${escapeHtml(reference)}</code>
        </p>
        <div class="confirmation-meta">
          <p>
            <strong>Customer:</strong>
            <span data-testid="confirmation-customer-name">${escapeHtml(customerName)}</span>
          </p>
          ${emailRow}
          <p>
            <strong>Total Paid:</strong>
            <span class="tabular-nums" data-testid="confirmation-total">${formatCents(totalCents)}</span>
          </p>
          <ul class="confirmation-items">
            ${items
              .map(
                (item) => `
                  <li class="tabular-nums">
                    ${item.quantity} &times; ${escapeHtml(item.name)} (${formatCents(item.lineTotalCents)})
                  </li>
                `
              )
              .join('')}
          </ul>
        </div>
        <button
          type="button"
          class="btn btn-secondary btn-block"
          data-action="new-order"
          data-testid="new-order-btn"
        >
          Start New Order
        </button>
      </section>
    `;
  }

  function formatOrderTime(isoString) {
    try {
      return new Date(isoString).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoString;
    }
  }

  function renderHistory() {
    dom.historyCount.textContent = String(state.orderHistory.length);
    dom.clearHistoryBtn.hidden = state.orderHistory.length === 0;

    if (state.orderHistory.length === 0) {
      dom.historyList.innerHTML =
        '<p class="drawer-empty-note" data-testid="history-empty">No orders placed yet. Completed orders will appear here.</p>';
      return;
    }

    dom.historyList.innerHTML = state.orderHistory
      .map((order) => {
        const emailText = order.customerEmail
          ? escapeHtml(order.customerEmail)
          : '<span class="text-muted">Not provided</span>';

        return `
          <article class="history-order-card" data-testid="history-order-${escapeHtml(order.reference)}">
            <div class="history-order-top">
              <code class="history-order-id" data-testid="history-order-id">${escapeHtml(order.reference)}</code>
              <strong class="history-order-total tabular-nums">${formatCents(order.totalCents)}</strong>
            </div>
            <div class="history-order-meta">
              <span><strong>Name:</strong> ${escapeHtml(order.customerName)}</span>
              <span><strong>Email:</strong> ${emailText}</span>
              <span class="history-order-time">${escapeHtml(formatOrderTime(order.createdAt))}</span>
            </div>
            <ul class="history-order-items">
              ${(order.items || [])
                .map(
                  (item) => `
                    <li class="tabular-nums">
                      ${item.quantity} &times; ${escapeHtml(item.name)} (${formatCents(item.lineTotalCents)})
                    </li>
                  `
                )
                .join('')}
            </ul>
          </article>
        `;
      })
      .join('');
  }

  function renderAll() {
    renderCatalog();
    renderSummary();
    renderFormLockState();
    renderConfirmation();
    renderHistory();
  }

  function setQuantity(productId, nextQty, options = { reRenderCatalog: true }) {
    if (state.isSubmitted || !PRODUCT_MAP[productId]) {
      return;
    }

    if (nextQty <= 0) {
      delete state.cart[productId];
      renderCatalog();
      renderSummary();
      return;
    }

    state.cart[productId] = nextQty;
    delete state.savedForLater[productId];

    if (options.reRenderCatalog) {
      renderCatalog();
    } else {
      // Update line total & decrement icon in-place while typing so focus stays intact.
      const lineEl = dom.catalogList.querySelector(`[data-testid="line-total-${productId}"]`);
      if (lineEl) {
        lineEl.textContent = formatCents(PRODUCT_MAP[productId].priceCents * nextQty);
      }
      const decBtn = dom.catalogList.querySelector(`[data-testid="dec-${productId}"]`);
      if (decBtn) {
        decBtn.innerHTML = renderDecButtonContent(nextQty);
      }
    }
    renderSummary();

    if (state.validationMessage) {
      clearValidation();
    }
  }

  function addItem(productId) {
    if (state.isSubmitted || !PRODUCT_MAP[productId]) {
      return;
    }
    const current = state.cart[productId] || 0;
    setQuantity(productId, current + 1);
  }

  function saveForLater(productId) {
    if (state.isSubmitted || !PRODUCT_MAP[productId]) {
      return;
    }
    delete state.cart[productId];
    state.savedForLater[productId] = true;
    renderCatalog();
    renderSummary();
  }

  function clearSearch() {
    state.searchQuery = '';
    dom.searchInput.value = '';
    renderCatalog();
  }

  function resetOrder() {
    state.cart = {};
    state.savedForLater = {};
    state.searchQuery = '';
    state.isSubmitted = false;
    state.lastOrder = null;
    dom.searchInput.value = '';
    dom.customerNameInput.value = '';
    dom.customerEmailInput.value = '';
    clearValidation();
    renderAll();
  }

  function handleCheckoutSubmit(event) {
    event.preventDefault();

    if (state.isSubmitted) {
      return;
    }

    const { items, totalCents } = calculateTotals();
    const trimmedName = dom.customerNameInput.value.trim();
    const trimmedEmail = dom.customerEmailInput.value.trim();

    if (items.length === 0) {
      showValidation(
        'Your cart is empty. Please add at least one item before placing an order.',
        false
      );
      return;
    }

    if (trimmedName.length === 0) {
      showValidation('Please enter your full name to complete your order.', true);
      dom.customerNameInput.focus();
      return;
    }

    state.isSubmitted = true;
    clearValidation();
    const orderRecord = {
      reference: generateOrderReference(),
      customerName: trimmedName,
      customerEmail: trimmedEmail,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        priceCents: item.priceCents,
        lineTotalCents: item.lineTotalCents,
      })),
      totalCents,
      createdAt: new Date().toISOString(),
    };
    state.lastOrder = orderRecord;
    state.orderHistory = [orderRecord, ...state.orderHistory];
    saveOrderHistory(state.orderHistory);

    closeDrawer({ restoreFocus: false });
    renderAll();
    const newOrderBtn = dom.confirmationRoot.querySelector('[data-testid="new-order-btn"]');
    if (newOrderBtn) {
      newOrderBtn.focus();
    }
  }

  function handleItemActionClick(event) {
    const btn = event.target.closest('button[data-action]');
    if (!btn) {
      return;
    }
    const { action, productId } = btn.dataset;
    if (action === 'clear-search') {
      clearSearch();
      dom.searchInput.focus();
      return;
    }
    if (state.isSubmitted) {
      return;
    }
    const current = state.cart[productId] || 0;

    if (action === 'add') {
      addItem(productId);
    } else if (action === 'inc') {
      setQuantity(productId, current + 1);
    } else if (action === 'dec') {
      setQuantity(productId, current - 1);
    } else if (action === 'remove') {
      setQuantity(productId, 0);
    } else if (action === 'save-later') {
      saveForLater(productId);
    }
  }

  dom.catalogList.addEventListener('click', handleItemActionClick);
  dom.drawerItemsList.addEventListener('click', handleItemActionClick);

  dom.catalogList.addEventListener('change', (event) => {
    const input = event.target.closest('input[data-action="qty-input"]');
    if (!input || state.isSubmitted) {
      return;
    }

    const productId = input.dataset.productId;
    const raw = input.value.trim();
    const parsed = Number.parseInt(raw, 10);

    if (raw === '' || Number.isNaN(parsed) || parsed <= 0) {
      setQuantity(productId, 0, { reRenderCatalog: true });
    } else {
      input.value = String(parsed);
      setQuantity(productId, parsed, { reRenderCatalog: false });
    }
  });

  dom.catalogList.addEventListener('input', (event) => {
    const input = event.target.closest('input[data-action="qty-input"]');
    if (!input || state.isSubmitted) {
      return;
    }

    const productId = input.dataset.productId;
    const raw = input.value.trim();
    if (raw === '') {
      return;
    }

    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      if (parsed <= 0) {
        setQuantity(productId, 0, { reRenderCatalog: true });
      } else {
        setQuantity(productId, parsed, { reRenderCatalog: false });
      }
    }
  });

  dom.customerNameInput.addEventListener('input', () => {
    if (state.validationMessage && dom.customerNameInput.value.trim().length > 0) {
      clearValidation();
    }
  });

  function openDrawer() {
    closeHistoryDrawer({ restoreFocus: false });
    dom.drawerBackdrop.hidden = false;
    dom.checkoutDrawer.hidden = false;
    dom.openCartBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
    dom.closeCartBtn.focus();
  }

  function closeDrawer(options = {}) {
    dom.checkoutDrawer.hidden = true;
    dom.openCartBtn.setAttribute('aria-expanded', 'false');
    if (dom.historyDrawer.hidden) {
      dom.drawerBackdrop.hidden = true;
      document.body.classList.remove('drawer-open');
    }
    if (options.restoreFocus !== false) {
      dom.openCartBtn.focus();
    }
  }

  function openHistoryDrawer() {
    closeDrawer({ restoreFocus: false });
    dom.drawerBackdrop.hidden = false;
    dom.historyDrawer.hidden = false;
    dom.openHistoryBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
    dom.closeHistoryBtn.focus();
  }

  function closeHistoryDrawer(options = {}) {
    dom.historyDrawer.hidden = true;
    dom.openHistoryBtn.setAttribute('aria-expanded', 'false');
    if (dom.checkoutDrawer.hidden) {
      dom.drawerBackdrop.hidden = true;
      document.body.classList.remove('drawer-open');
    }
    if (options.restoreFocus !== false) {
      dom.openHistoryBtn.focus();
    }
  }

  function closeActiveDrawers() {
    if (!dom.checkoutDrawer.hidden) {
      closeDrawer();
    }
    if (!dom.historyDrawer.hidden) {
      closeHistoryDrawer();
    }
  }

  function clearHistory() {
    state.orderHistory = [];
    saveOrderHistory([]);
    renderHistory();
  }

  function syncSearchFromInput() {
    state.searchQuery = dom.searchInput.value;
    renderCatalog();
  }

  dom.searchInput.addEventListener('input', syncSearchFromInput);
  dom.searchInput.addEventListener('search', syncSearchFromInput);
  dom.searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dom.searchInput.value) {
      event.preventDefault();
      clearSearch();
    }
  });

  dom.clearSearchBtn.addEventListener('click', () => {
    clearSearch();
    dom.searchInput.focus();
  });

  dom.openCartBtn.addEventListener('click', openDrawer);
  dom.closeCartBtn.addEventListener('click', closeDrawer);
  dom.openHistoryBtn.addEventListener('click', openHistoryDrawer);
  dom.closeHistoryBtn.addEventListener('click', closeHistoryDrawer);
  dom.clearHistoryBtn.addEventListener('click', clearHistory);
  dom.drawerBackdrop.addEventListener('click', closeActiveDrawers);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeActiveDrawers();
    }
  });

  dom.checkoutForm.addEventListener('submit', handleCheckoutSubmit);

  dom.confirmationRoot.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-action="new-order"]');
    if (!btn) {
      return;
    }
    resetOrder();
  });

  renderAll();
})();

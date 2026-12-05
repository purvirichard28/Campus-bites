// ============================================================
//  CampusBites — js/admin.js
//  Admin SPA routing, menu management, order queue processing
// ============================================================

const ADMIN_APP = {
  currentRoute: "dashboard",
  activeVendorId: null,
  activeFilter: "pending",
  pollInterval: null,
  chartInstances: {},

  async init() {
    const session = protectRoute("admin");
    if(!session) return;
    
    // Self-healing for legacy or bugged "v1" auto-setup accounts
    if (session.vendorId === "v1") {
      session.vendorId = "vendor_1";
      saveSession(session);
      // Try to back-patch Firestore if online
      if (typeof USE_FIREBASE !== "undefined" && USE_FIREBASE && window.db) {
        db.collection("users").doc(session.userId).update({ vendorId: "vendor_1" }).catch(() => {});
      }
    }
    this.activeVendorId = session.vendorId || "vendor_1";

    const v = await DB.getVendor(this.activeVendorId);
    document.getElementById("sidebar-vendor-name").textContent = v?.name || "Admin";
    
    const emojiCont = document.getElementById("sidebar-vendor-emoji");
    if (v?.logo) {
      emojiCont.innerHTML = `<img src="${v.logo}" alt="Logo" style="width:100%; height:100%; object-fit:contain" />`;
    } else {
      emojiCont.textContent = v?.emoji || "👨‍🍳";
    }

    // Bind navigation
    document.querySelectorAll("[data-route]").forEach(el => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        this.navigate(el.getAttribute("data-route"));
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebar-overlay').classList.remove('active');
      });
    });

    document.getElementById("logout-btn").addEventListener("click", performLogout);

    // Initial load
    await this.navigate("dashboard");

    // Start auto-refresh for orders
    if(!USE_FIREBASE) {
      this.pollInterval = setInterval(() => {
        if(this.currentRoute === "orders" || this.currentRoute === "dashboard") {
          this.silentRefresh();
        }
      }, 10000);
    }
  },

  async navigate(route) {
    this.currentRoute = route;
    
    document.querySelectorAll("[data-route]").forEach(el => {
      if (el.getAttribute("data-route") === route) el.classList.add("active");
      else el.classList.remove("active");
    });

    const vCont = document.getElementById("admin-view");
    vCont.innerHTML = `<div style="text-align:center; padding:100px;"><span class="loader-spinner" style="display:inline-block"></span></div>`;

    let html = "";
    try {
      switch(route) {
        case "dashboard": html = await this.renderDashboard(); break;
        case "orders":    html = await this.renderOrders(); break;
        case "menu":      html = await this.renderMenu(); break;
        case "reviews":   html = await this.renderReviews(); break;
        case "profile":   html = await this.renderProfile(); break;
      }
      vCont.innerHTML = html;
      initScrollReveal();

      // Post-render hooks
      if(route === "dashboard") this.renderCharts();
      if(route === "menu") {
        this.bindMenuSearch();
        this.bindMenuActions();
      }
      if(route === "orders") this.setOrderFilter("pending");

    } catch(e) {
      console.error(e);
      vCont.innerHTML = `<div class="empty-state">Error loading page</div>`;
    }
  },

  async silentRefresh() {
    if(this.currentRoute === "orders") {
      const grid = document.getElementById("admin-orders-grid");
      if(grid) {
        const h = await this.generateOrdersGridHTML(this.activeFilter);
        // Only update if changed (simple length check or content hash usually, we'll just replace for now)
        grid.innerHTML = h;
      }
    }
  },

  // ─── DASHBOARD View ───────────────────────────────────────────
  async renderDashboard() {
    const orders = await DB.getVendorOrders(this.activeVendorId);
    const vendor = await DB.getVendor(this.activeVendorId);
    
    const today = new Date().toDateString();
    const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today && o.status !== "cancelled");
    const revToday = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingCount = orders.filter(o => o.status === "pending").length;

    return `
      <div class="page-header flex justify-between items-center" data-reveal style="flex-wrap:wrap; gap:16px">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">Overview for ${vendor.name}</p>
        </div>
        <div class="flex items-center gap-2">
          <span style="font-size:14px;font-weight:600">Shop Status:</span>
          <button id="shop-toggle-btn" class="btn ${vendor.isOpen ? 'btn-success' : 'btn-outline'}" onclick="ADMIN_APP.toggleShopClosed()">
             ${vendor.isOpen ? '🟢 Open Taking Orders' : '🔴 Closed'}
          </button>
        </div>
      </div>

      <div class="stats-grid mb-8" data-reveal>
        <div class="stat-card">
          <div class="stat-label">Pending Orders</div>
          <div class="stat-value text-error">${pendingCount}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Today's Orders</div>
          <div class="stat-value text-primary">${todayOrders.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Today's Revenue</div>
          <div class="stat-value text-success">₹${revToday}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Avg Rating</div>
          <div class="stat-value text-warning">⭐ ${vendor.rating}</div>
        </div>
      </div>

      <div class="chart-grid" data-reveal>
        <div class="chart-card">
          <h3 class="chart-title">Revenue (Last 7 Days)</h3>
          <div class="chart-container"><canvas id="chart-revenue"></canvas></div>
        </div>
        <div class="chart-card">
          <h3 class="chart-title">Peak Order Times</h3>
          <div class="chart-container"><canvas id="chart-times"></canvas></div>
        </div>
      </div>
      
      <div class="chart-card mb-6" data-reveal>
         <h3 class="chart-title">Smart Insights</h3>
         <div class="insights-grid" id="smart-insights">
           <div class="insight-box">
             <div class="insight-header"><span class="insight-icon">📈</span> Top Selling</div>
             <ul class="insight-list">
               <li><span>Chicken Biryani</span> <span>42 orders</span></li>
               <li><span>Masala Dosa</span> <span>38 orders</span></li>
               <li><span>Cold Coffee</span> <span>25 orders</span></li>
             </ul>
           </div>
           <div class="insight-box">
             <div class="insight-header"><span class="insight-icon">📉</span> Needs Attention</div>
             <ul class="insight-list">
               <li><span>Veg Sandwich</span> <span class="text-error">0 orders</span></li>
               <li><span>Fruit Juice</span> <span class="text-error">1 order</span></li>
             </ul>
           </div>
           <div class="insight-box">
             <div class="insight-header"><span class="insight-icon">⚡</span> AI Suggestions</div>
             <p style="font-size:12px;color:var(--text-muted);line-height:1.5">Consider running a combo offer on Veg Sandwich + Fruit Juice to clear stock. Peak hours are between 1 PM and 2 PM.</p>
           </div>
         </div>
      </div>
    `;
  },

  async renderCharts() {
    if(typeof Chart === 'undefined') {
       try { await loadScript("https://cdn.jsdelivr.net/npm/chart.js"); }
       catch(e) { return console.error("ChartJS failed to load"); }
    }

    const o = await DB.getVendorOrders(this.activeVendorId);
    
    // Cleanup old charts
    if(this.chartInstances.rev) this.chartInstances.rev.destroy();
    if(this.chartInstances.time) this.chartInstances.time.destroy();

    // 1. Revenue Chart
    const ctxR = document.getElementById("chart-revenue");
    if(ctxR) {
      this.chartInstances.rev = new Chart(ctxR, {
        type: 'line',
        data: {
          labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
          datasets: [{
            label: 'Revenue (₹)',
            data: [1200, 1900, 3000, 5000, 2000, 3000, 4500], // Mock for demo visually
            borderColor: '#0B3C6D',
            backgroundColor: 'rgba(11, 60, 109, 0.1)',
            tension: 0.4, fill: true
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }

    // 2. Times Chart
    const ctxT = document.getElementById("chart-times");
    if(ctxT) {
      this.chartInstances.time = new Chart(ctxT, {
        type: 'bar',
        data: {
          labels: ['10am','11am','12pm','1pm','2pm','3pm','4pm'],
          datasets: [{
            label: 'Orders',
            data: [5, 12, 45, 60, 25, 10, 8], // Mock visual data
            backgroundColor: '#D97706', borderRadius: 4
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }
  },

  async toggleShopClosed() {
    const v = await DB.getVendor(this.activeVendorId);
    const newState = !v.isOpen;
    await DB.updateVendor(this.activeVendorId, { isOpen: newState });
    showToast(`Shop is now ${newState ? 'Open' : 'Closed'}`, newState ? 'success' : 'warning');
    this.navigate(this.currentRoute); // re-render nav
  },

  // ─── ORDERS (Kanban/Processing) ─────────────────────────────
  async renderOrders() {
    return `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Order Management</h1>
      </div>

      <div class="order-filter-tabs" id="order-filters" data-reveal>
        <!-- Populated via JS -->
      </div>

      <div class="orders-grid animate-fadeIn" id="admin-orders-grid" data-reveal>
        <div style="text-align:center;width:100%;padding:40px"><span class="loader-spinner"></span></div>
      </div>
    `;
  },

  async setOrderFilter(status) {
    this.activeFilter = status;
    const tabsContainer = document.getElementById("order-filters");
    const grid = document.getElementById("admin-orders-grid");
    if(!tabsContainer || !grid) return;

    // Build tabs
    const all = await DB.getVendorOrders(this.activeVendorId);
    const counts = {
      pending: all.filter(o=>o.status==='pending').length,
      accepted: all.filter(o=>o.status==='accepted').length,
      preparing: all.filter(o=>o.status==='preparing').length,
      ready: all.filter(o=>o.status==='ready').length,
      pickedUp: all.filter(o=>o.status==='pickedUp').length,
      cancelled: all.filter(o=>o.status==='cancelled').length,
    };

    const filters = [
      { id: "pending", label: "New Requests", c: counts.pending },
      { id: "accepted", label: "Accepted", c: counts.accepted },
      { id: "preparing", label: "Preparing", c: counts.preparing },
      { id: "ready", label: "Ready", c: counts.ready },
      { id: "pickedUp", label: "Completed", c: counts.pickedUp },
      { id: "cancelled", label: "Cancelled", c: counts.cancelled },
    ];

    tabsContainer.innerHTML = filters.map(f => `
      <div class="filter-tab ${this.activeFilter === f.id ? 'active' : ''}" onclick="ADMIN_APP.setOrderFilter('${f.id}')">
        ${f.label} <span class="filter-tab-count">${f.c}</span>
      </div>
    `).join("");

    grid.innerHTML = await this.generateOrdersGridHTML(status, all);
  },

  async generateOrdersGridHTML(status, ordersList = null) {
    const all = ordersList || await DB.getVendorOrders(this.activeVendorId);
    const orders = all.filter(o => o.status === status);
    
    // Sort logic
    if(status === 'pickedUp' || status === 'cancelled') {
      orders.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)); // newest completed first
    } else {
      orders.sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt)); // oldest active first
    }

    if(orders.length === 0) return `<div class="empty-state" style="grid-column:1/-1">📋 No orders yet today. Orders will appear here in real time.</div>`;

    return orders.map(o => {
      let actionsHTML = "";
      
      if(o.status === "pending") {
        actionsHTML = `
          <div class="action-grid">
            <button class="btn btn-outline btn-reject" onclick="ADMIN_APP.updateOrderStatus('${o.id}', 'cancelled')">Reject</button>
            <button class="btn btn-primary" onclick="ADMIN_APP.updateOrderStatus('${o.id}', 'accepted')">Accept Order</button>
          </div>`;
      } 
      else if(o.status === "accepted") {
        actionsHTML = `<button class="btn btn-primary btn-full" onclick="ADMIN_APP.updateOrderStatus('${o.id}', 'preparing')">Start Preparing</button>`;
      }
      else if(o.status === "preparing") {
        actionsHTML = `<button class="btn btn-success btn-full" onclick="ADMIN_APP.updateOrderStatus('${o.id}', 'ready')">Mark as Ready</button>`;
      }
      else if(o.status === "ready") {
        actionsHTML = `
          <div class="token-verify-strip">
            <input type="text" id="token-${o.id}" placeholder="Enter 6-Digit Token" maxlength="6" />
            <button class="btn btn-success" onclick="ADMIN_APP.verifyToken('${o.id}')">Verify</button>
          </div>
        `;
      }

      return `
        <div class="admin-order-card">
          <div class="order-card-header">
            <div>
               <div class="order-id-txt">${o.orderId}</div>
               <div style="font-size:12px;color:var(--text-muted)">${formatRelativeTime(o.createdAt)}</div>
            </div>
            <div class="order-time-slot">🎫 Slot: ${o.timeSlot}</div>
          </div>
          <div class="order-card-body">
            <div class="order-items-list">
              ${o.items.map(i => `<div><strong>${i.qty}x</strong> ${i.name}</div>`).join("")}
            </div>
            ${o.paymentMethod === 'coins' ? `<span class="badge badge-warning">Paid via Coins</span>` : `<span class="badge badge-info">UPI / Card</span>`}
          </div>
          <div class="order-card-footer">
            <div class="footer-row">
              <span style="font-size:14px;color:var(--text-muted)">Total</span>
              <span class="order-total-txt">₹${o.totalAmount}</span>
            </div>
            ${actionsHTML}
          </div>
        </div>
      `;
    }).join("");
  },

  async updateOrderStatus(orderId, newStatus) {
    const o = await DB.getOrder(orderId);
    if(!o) return;
    
    // If pending -> cancelled, refund user logic
    if(o.status === "pending" && newStatus === "cancelled") {
      const u = await DB.getUser(o.userId);
      u.coins += o.totalAmount;
      u.coinHistory.unshift({amount: o.totalAmount, desc:`Refund: Vendor rejected ${o.orderId}`, date: new Date().toISOString()});
      await DB.setUser(u.uid, u);
    }

    o.status = newStatus;
    o.statusHistory.push({ status: newStatus, time: new Date().toISOString(), by: "vendor" });
    await DB.updateOrder(orderId, { status: newStatus, statusHistory: o.statusHistory });

    // Notification to student
    let msg = ""; let icon = "🔔";
    if(newStatus === "accepted") { msg = `Order ${o.orderId} accepted! They will start preparing soon.`; icon="✅"; }
    if(newStatus === "preparing"){ msg = `Order ${o.orderId} is now being prepared!`; icon="👨‍🍳"; }
    if(newStatus === "ready")    { msg = `Order ${o.orderId} is READY for pickup! Show your token.`; icon="🛍️"; }
    if(newStatus === "cancelled"){ msg = `Order ${o.orderId} was rejected by the vendor. Fully refunded.`; icon="❌"; }

    if(msg) {
      await DB.addNotification({
        userId: o.userId, type: "info", icon, message: msg, read: false, createdAt: new Date().toISOString()
      });
    }

    this.setOrderFilter(this.activeFilter);
  },

  async verifyToken(orderId) {
    const input = document.getElementById(`token-${orderId}`);
    if(!input) return;
    
    const o = await DB.getOrder(orderId);
    if(input.value.trim() === o.pickupToken) {
       // verified -> mark picked up manually by admin if needed
       // (usually student marks it themselves, but this provides a vendor override)
       await OrderPipeline.markPickedUp(orderId);
       this.setOrderFilter(this.activeFilter);
       showToast("Token Verified! Order completed.", "success");
    } else {
       showToast("Invalid pickup token.", "error");
    }
  },

  // ─── MENU View ──────────────────────────────────────────────
  async renderMenu() {
    const items = await DB.getMenuItems(this.activeVendorId);
    
    return `
      <div class="page-header flex justify-between items-center" data-reveal style="flex-wrap:wrap; gap:16px">
        <h1 class="page-title">Menu Management</h1>
        <div class="flex items-center gap-2">
           <div class="search-bar" style="width:250px">
             <span class="search-icon">🔍</span>
             <input type="text" id="admin-menu-search" placeholder="Search items..." />
           </div>
           <button class="btn btn-accent" onclick="ADMIN_APP.openAddItemModal()">+ Add New Item</button>
        </div>
      </div>

      <div class="menu-table-wrapper" data-reveal>
        <div class="table-responsive">
          <table class="admin-table" id="menu-management-table">
            <thead>
              <tr>
                <th style="text-align:left">Item Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Availability</th>
                <th style="text-align:right">Actions</th>
              </tr>
            </thead>
            <tbody id="admin-menu-tbody">
              ${items.map(i => this.generateMenuRow(i)).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },


  generateMenuRow(item) {
    return `
      <tr data-search-menu-item>
        <td style="text-align:left">
           <div class="item-name-cell">
             <div class="item-emoji-box">${item.emoji}</div>
             <span class="menu-item-name-col font-600">${item.name}</span>
           </div>
        </td>
        <td>${item.category}</td>
        <td class="font-600 text-primary">₹${item.price}</td>
        <td>
           <button class="avail-toggle" data-state="${item.available}" data-action="toggle-avail" data-id="${item.id}" data-current="${item.available}">
             ${item.available ? '● Available' : '○ Out of Stock'}
           </button>
        </td>
        <td style="text-align:right">
           <div class="flex justify-end gap-2">
             <button class="btn-icon-sm" aria-label="Edit" data-action="edit" data-id="${item.id}">✏️</button>
             <button class="btn-icon-sm danger" aria-label="Delete" data-action="delete" data-id="${item.id}">🗑️</button>
           </div>
        </td>
      </tr>
    `;
  },


  async toggleAvail(itemId, newState) {
    // Immediately update UI before the async DB call
    const btn = document.querySelector(`button[data-action="toggle-avail"][data-id="${itemId}"]`);
    if (btn) {
      btn.dataset.current = String(newState);
      btn.dataset.state = String(newState);
      btn.innerHTML = newState ? '● Available' : '○ Out of Stock';
      btn.classList.toggle('active', newState);
      btn.disabled = true; // Prevent double-clicks during save
    }

    try {
      await DB.updateMenuItem(itemId, { available: newState });
      showToast(newState ? 'Item marked as Available ✅' : 'Item marked as Out of Stock', newState ? 'success' : 'warning');
    } catch(e) {
      // Revert UI on failure
      showToast('Failed to update availability. Please try again.', 'error');
      if (btn) {
        btn.dataset.current = String(!newState);
        btn.innerHTML = !newState ? '● Available' : '○ Out of Stock';
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  },


  async deleteMenuItem(itemId) {
    const modalId = "delete-item-modal";
    const bodyHtml = `
      <div style="text-align:center; padding: 20px 0;">
        <div style="font-size: 48px; margin-bottom: 16px;">⚠️</div>
        <p style="margin-bottom: 24px; color: var(--text-body);">Are you sure you want to permanently delete this item? This action cannot be undone.</p>
        <div class="flex gap-3">
          <button class="btn btn-ghost flex-1" onclick="closeModal('${modalId}')">Cancel</button>
          <button class="btn btn-danger flex-1" onclick="ADMIN_APP.confirmDelete('${itemId}', '${modalId}')">Delete Item</button>
        </div>
      </div>
    `;
    const oldModal = document.getElementById(modalId);
    if(oldModal) oldModal.remove();
    document.body.insertAdjacentHTML('beforeend', createModalHTML(modalId, "Confirm Deletion", bodyHtml));
    openModal(modalId);
  },

  async confirmDelete(itemId, modalId) {
    await DB.deleteMenuItem(itemId);
    closeModal(modalId);
    showToast("Menu item permanently removed.", "success");
    await ADMIN_APP.navigate("menu");
  },


  async editMenuItem(itemId) {
    const items = await DB.getMenuItems(ADMIN_APP.activeVendorId);
    const item = items.find(i => i.id === itemId);
    if(!item) return;

    const modalId = "edit-item-modal";
    const bodyHtml = `
      <div class="form-group mb-4">
        <label>New Price for ${item.name} (₹)</label>
        <input type="number" id="edit-item-price" class="form-control" value="${item.price}" />
      </div>
      <div class="flex gap-3">
        <button class="btn btn-ghost flex-1" onclick="closeModal('${modalId}')">Cancel</button>
        <button class="btn btn-primary flex-1" onclick="ADMIN_APP.submitEditPrice('${itemId}', '${modalId}')">Update Price</button>
      </div>
    `;
    const oldModal = document.getElementById(modalId);
    if(oldModal) oldModal.remove();
    document.body.insertAdjacentHTML('beforeend', createModalHTML(modalId, "Edit Price", bodyHtml));
    openModal(modalId);
  },

  async submitEditPrice(itemId, modalId) {
    const priceStr = document.getElementById("edit-item-price").value;
    const price = parseInt(priceStr);
    if(isNaN(price) || price <= 0) return showToast("Please enter a valid price.", "error");

    await DB.updateMenuItem(itemId, { price: price });
    closeModal(modalId);
    showToast(`Price successfully updated to ₹${price}`, "success");
    await ADMIN_APP.navigate("menu");
  },


  async openAddItemModal() {
    const modalId = "add-item-modal";
    const oldModal = document.getElementById(modalId);
    if(oldModal) oldModal.remove();

    const bodyHtml = `
      <div class="form-group mb-4">
        <label>Item Name</label>
        <input type="text" id="add-item-name" class="form-control" placeholder="e.g. Cheese Sandwich" />
      </div>
      <div class="form-group mb-4">
        <label>Category</label>
        <input type="text" id="add-item-cat" class="form-control" placeholder="e.g. Snacks" />
      </div>
      <div class="form-group mb-4">
        <label>Price (₹)</label>
        <input type="number" id="add-item-price" class="form-control" placeholder="e.g. 50" />
      </div>
      <div class="form-group mb-4">
        <label>Emoji Icon</label>
        <input type="text" id="add-item-emoji" class="form-control" placeholder="e.g. 🥪" />
      </div>
      <button class="btn btn-primary btn-full mt-2" onclick="ADMIN_APP.submitNewItem()">Save to Menu</button>
    `;

    document.body.insertAdjacentHTML('beforeend', createModalHTML(modalId, "Add New Menu Item", bodyHtml));
    openModal(modalId);
  },

  async submitNewItem() {
    const name = document.getElementById("add-item-name").value.trim();
    const cat = document.getElementById("add-item-cat").value.trim();
    const priceStr = document.getElementById("add-item-price").value;
    const emoji = document.getElementById("add-item-emoji").value.trim() || "🍽️";

    if(!name || !cat || !priceStr) return showToast("Please fill all required fields.", "error");
    
    const price = parseInt(priceStr);
    if(isNaN(price) || price < 0) return showToast("Invalid price.", "error");

    const newItem = {
       vendorId: this.activeVendorId,
       name: name,
       category: cat,
       price: price,
       available: true,
       emoji: emoji
    };

    await DB.addMenuItem(newItem);
    closeModal("add-item-modal");
    showToast("New item successfully added!", "success");
    await this.navigate("menu");
  },

  bindMenuSearch() {
    const input = document.getElementById("admin-menu-search");
    if(!input) return;
    input.addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase();
      document.querySelectorAll("[data-search-menu-item]").forEach(tr => {
        const name = tr.querySelector(".menu-item-name-col").textContent.toLowerCase();
        tr.style.display = name.includes(q) ? "" : "none";
      });
    });
  },

  bindMenuActions() {
    const table = document.getElementById("menu-management-table");
    if(!table) return;

    table.addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if(!btn) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if(!action || !id) return;

      if(action === "edit") {
        await ADMIN_APP.editMenuItem(id);
      } else if(action === "delete") {
        await ADMIN_APP.deleteMenuItem(id);
      } else if(action === "toggle-avail") {
        const current = btn.dataset.current === "true";
        await ADMIN_APP.toggleAvail(id, !current);
      }
    });
  },

  // ─── REVIEWS View ───────────────────────────────────────────
  async renderReviews() {
    const reviews = await DB.getVendorReviews(this.activeVendorId);
    
    if(reviews.length === 0) {
      return `
        <div class="page-header" data-reveal><h1 class="page-title">Customer Reviews</h1></div>
        <div class="empty-state" data-reveal><p>No reviews received yet.</p></div>
      `;
    }

    return `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Customer Reviews</h1>
      </div>
      
      <div class="grid grid-cols-1 md-grid-cols-2 lg-grid-cols-3 gap-4" data-reveal>
        ${reviews.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(r => `
           <div class="admin-review-card">
              <div class="flex justify-between items-center mb-2">
                 <div class="font-600">${r.userName}</div>
                 <div class="text-xs text-muted">${formatDate(r.createdAt)}</div>
              </div>
              <div class="text-warning text-lg mb-2">
                 ${'★'.repeat(Math.floor(r.rating))}${'☆'.repeat(5-Math.floor(r.rating))} <span class="text-sm font-600 text-dark">(${r.rating})</span>
              </div>
              ${r.comment ? `<div class="bg-surface p-3 rounded-sm text-sm mt-2">"${r.comment}"</div>` : ''}
              <div class="flex gap-4 mt-3 pt-3 border-t border-dashed border-gray-200">
                <div class="text-xs">Food: ${r.metrics.food}</div>
                <div class="text-xs">Speed: ${r.metrics.speed}</div>
                <div class="text-xs">Value: ${r.metrics.value}</div>
              </div>
           </div>
        `).join("")}
      </div>
    `;
  },

  async renderProfile() {
    const session = getSession();
    const vendor = await DB.getVendor(this.activeVendorId);
    
    return `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Vendor Profile</h1>
        <p class="page-subtitle">Manage your outlet status and account</p>
      </div>
 
      <div class="profile-card card mb-6" data-reveal>
        <div class="card-body flex flex-col items-center text-center py-8">
          <div class="user-avatar mb-4" style="width:80px; height:80px; font-size:40px; background:var(--surface); border:2px solid var(--primary); overflow:hidden; display:flex; align-items:center; justify-content:center;">
            ${vendor.logo ? `<img src="${vendor.logo}" alt="Logo" style="width:80%; height:80%; object-fit:contain" />` : (vendor.emoji || "👨‍🍳")}
          </div>
          <h2 class="text-xl font-700">${vendor.name}</h2>
          <p class="text-muted mb-4">${vendor.type}</p>
          
          <div class="flex gap-4 mb-6">
            <div class="text-center">
              <div class="font-700">${vendor.rating} ⭐</div>
              <div class="text-xs text-muted">Rating</div>
            </div>
            <div style="width:1px; background:var(--border)"></div>
            <div class="text-center">
              <div class="font-700">${vendor.reviewCount}</div>
              <div class="text-xs text-muted">Reviews</div>
            </div>
          </div>

          <div class="w-full">
            <button class="btn ${vendor.isOpen ? 'btn-success' : 'btn-outline'} btn-full mb-3" onclick="ADMIN_APP.toggleShopClosed()">
               ${vendor.isOpen ? '🟢 Shop is Open' : '🔴 Shop is Closed'}
            </button>
            <button class="btn btn-danger btn-full" onclick="performLogout()">
              🚪 Logout from Portal
            </button>
          </div>
        </div>
      </div>

      <div class="card" data-reveal>
        <div class="card-header"><h3 class="font-600">Account Details</h3></div>
        <div class="card-body">
          <div class="flex justify-between py-2 border-b border-dashed">
            <span class="text-muted">Staff Email</span>
            <span class="font-500">${session.email}</span>
          </div>
          <div class="flex justify-between py-2 border-b border-dashed">
            <span class="text-muted">Vendor ID</span>
            <span class="font-500">${vendor.vendorId}</span>
          </div>
          <div class="flex justify-between py-2">
            <span class="text-muted">Location</span>
            <span class="font-500">Amity Campus</span>
          </div>
        </div>
      </div>
    `;
  }
};

document.addEventListener("DOMContentLoaded", () => ADMIN_APP.init());

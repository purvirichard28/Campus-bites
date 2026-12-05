// ============================================================
//  CampusBites — js/student.js
//  Student SPA Router and Page Renderers
// ============================================================

const STUDENT_APP = {
  currentRoute: "home",
  viewContainer: null,
  activeVendorId: null, // Used when route=menu

  async init() {
    this.viewContainer = document.getElementById("student-view");
    if (!this.viewContainer) return;

    // Detect role from page name
    const role = window.location.pathname.includes("faculty.html") ? "faculty" : "student";
    const session = protectRoute(role);
    if (!session) return; // Auth guard

    // Setup User Info in Sidebar
    const user = await DB.getUser(session.userId);
    document.getElementById("sidebar-user-name").textContent = user?.name || (role === "faculty" ? "Faculty" : "Student");
    
    const roleLabel = document.querySelector(".user-role");
    if (roleLabel) roleLabel.textContent = role.charAt(0).toUpperCase() + role.slice(1);

    // Setup Navigation bindings
    document.querySelectorAll("[data-route]").forEach(el => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const route = el.getAttribute("data-route");
        this.navigate(route);
        // Mobile sidebar close
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebar-overlay').classList.remove('active');
      });
    });

    // Logout binding
    document.getElementById("logout-btn").addEventListener("click", performLogout);

    // Initial Render
    await this.navigate("home");
  },


  async navigate(route, params = {}) {
    this.currentRoute = route;
    if (params.vendorId) this.activeVendorId = params.vendorId;

    // Update active state on nav links
    document.querySelectorAll("[data-route]").forEach(el => {
      if (el.getAttribute("data-route") === route) el.classList.add("active");
      else el.classList.remove("active");
    });

    // Show Loader
    this.viewContainer.innerHTML = `<div style="text-align:center; padding:100px; opacity:0.5"><span class="loader-spinner" style="display:inline-block"></span></div>`;

    let html = "";
    try {
      switch (route) {
        case "home":    html = await this.renderHome(); break;
        case "menu":    html = await this.renderMenu(); break;
        case "orders":  html = await this.renderOrders(); break;
        case "profile": html = await this.renderProfile(); break;
        default:        html = await this.renderHome(); break;
      }
      this.viewContainer.innerHTML = html;
      initScrollReveal();

      // Post-render bindings
      if (route === "menu") this.bindMenuSearch();
      if (route === "profile") this.bindProfileTabs();

    } catch(e) {
      console.error(e);
      this.viewContainer.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Oops!</h3><p>Could not load the page. Please try again.</p></div>`;
    }
  },

  async renderPage() {
    // Re-render current page
    await this.navigate(this.currentRoute, { vendorId: this.activeVendorId });
  },

  // ─── HOME View ───────────────────────────────────────────────
  async renderHome() {
    const vendors = await DB.getVendors();
    // sort closed to bottom
    vendors.sort((a,b) => {
      if(a.isOpen === b.isOpen) return a.distanceNum - b.distanceNum;
      return a.isOpen ? -1 : 1;
    });

    return `
      <div class="page-header" data-reveal>
        <h1 class="page-title">Campus Vendors</h1>
        <p class="page-subtitle">What are you craving today?</p>
      </div>

      <div class="vendors-grid">
        ${vendors.map(v => {
          const crowd = getCrowdLevel(v.orderCount || 0);
          return `
            <a href="#" onclick="STUDENT_APP.navigate('menu', {vendorId:'${v.vendorId}'}); return false;" class="vendor-card" data-reveal>
              <div class="vendor-card-cover" style="background:${v.coverColor}; color:#fff; display:flex; align-items:center; justify-content:center; overflow:hidden; position:relative;">
                ${v.logo ? 
                  `<img src="${v.logo}" alt="${v.name}" style="width:100%; height:100%; object-fit:contain; padding:10px; position:absolute; z-index:2; background:${v.coverColor}" onerror="this.style.opacity='0';" />`
                  : ''
                }
                <span style="font-size:48px; position:relative; z-index:1">${v.emoji}</span>
                ${!v.isOpen ? `<div class="closed-banner" style="z-index:3">CLOSED</div>` : ""}
              </div>
              <div class="vendor-card-body">
                <h3 class="vendor-card-name">${v.name}</h3>
                <p class="vendor-card-type truncate">${v.type}</p>
                <div class="vendor-meta">
                  <div class="vendor-meta-item">📍 ${v.distance}</div>
                  <div class="vendor-meta-item">⏱ ${v.prepTime}</div>
                </div>
                <div class="flex justify-between items-center mt-4">
                  <div class="vendor-rating">
                    <span class="star">★</span> ${v.rating} <span style="font-weight:400;color:var(--text-light);font-size:12px">(${v.reviewCount})</span>
                  </div>
                  ${v.isOpen ? `<div class="badge" style="background:${crowd.color}; color:${crowd.text}">Crowd: ${crowd.label}</div>` : `<div class="badge badge-error">Closed Now</div>`}
                </div>
              </div>
            </a>
          `;
        }).join("")}
      </div>
    `;
  },

  // ─── MENU View ───────────────────────────────────────────────
  async renderMenu() {
    if (!this.activeVendorId) return this.renderHome();

    const vendor = await DB.getVendor(this.activeVendorId);
    if (!vendor) return this.renderHome();

    const items = await DB.getMenuItems(this.activeVendorId);

    // Group items by category
    const menuMap = {};
    items.forEach(i => {
      if (!menuMap[i.category]) menuMap[i.category] = [];
      menuMap[i.category].push(i);
    });

    const isClosed = !vendor.isOpen;

    let html = `
      <div class="page-header flex justify-between items-start" data-reveal style="flex-wrap:wrap; gap:16px">
        <div>
          <button class="btn btn-ghost btn-sm mb-2" onclick="STUDENT_APP.navigate('home')">← Back to Vendors</button>
          <div style="display:flex;align-items:center;gap:12px">
             <div style="font-size:32px; width:48px; height:48px; display:flex; align-items:center; justify-content:center; background:${vendor.coverColor}; border-radius:8px; overflow:hidden;">
                ${vendor.logo ? `<img src="${vendor.logo}" alt="${vendor.name}" style="width:80%; height:80%; object-fit:contain" />` : vendor.emoji}
             </div>
             <div>
                <h1 class="page-title" style="margin-bottom:0">${vendor.name} ${isClosed ? `<span class="badge badge-error ml-2" style="font-size:12px;vertical-align:middle">CLOSED</span>` : ''}</h1>
                <p class="page-subtitle">${vendor.type} • 📍 ${vendor.distance} • ⭐️ ${vendor.rating}</p>
             </div>
          </div>
        </div>
        
        <div class="search-bar" style="max-width:300px">
          <span class="search-icon">🔍</span>
          <input type="text" id="menu-search" placeholder="Search menu..." />
        </div>
      </div>
      
      ${isClosed ? `
        <div class="active-order-banner" style="background:var(--error-bg);color:var(--error);margin-bottom:24px" data-reveal>
          <h3 style="margin-bottom:4px">This shop is currently closed.</h3>
          <p style="font-size:14px">You can browse the menu, but ordering is disabled right now.</p>
        </div>
      ` : ''}

      <div class="category-tabs" data-reveal>
        ${vendor.categories.map((c, i) => `
          <div class="tab-btn ${i===0?'active':''}" onclick="document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active')); this.classList.add('active'); document.getElementById('cat-${c.replace(/[^a-zA-Z0-9]/g, '')}').scrollIntoView({behavior:'smooth', block:'start'})">${c}</div>
        `).join("")}
      </div>

      <div id="menu-lists">
        ${vendor.categories.map(cat => {
          const catItems = menuMap[cat] || [];
          if (catItems.length === 0) return "";
          return `
            <div class="category-section" id="cat-${cat.replace(/[^a-zA-Z0-9]/g, '')}" data-reveal>
              <h3 class="category-title">${cat} <span class="category-count">${catItems.length}</span></h3>
              <div class="menu-grid">
                ${catItems.map(item => `
                  <div class="menu-item-card ${(!item.available || isClosed) ? 'unavailable' : ''}" data-search-item>
                    ${!item.available && !isClosed ? `<div class="oos-badge">Out of Stock</div>` : ''}
                    <div class="menu-item-emoji">${item.emoji}</div>
                    <div class="menu-item-info">
                      <h4 class="menu-item-name">${item.name}</h4>
                      <p class="menu-item-category">${item.category}</p>
                      <div class="menu-item-price">₹${item.price}</div>
                    </div>
                    ${(item.available && !isClosed) ? `
                      <button class="qty-btn" style="align-self:center" onclick='Cart.add(${JSON.stringify({id: item.id, name: item.name, price: item.price, emoji: item.emoji}).replace(/'/g, "&#39;")}, "${vendor.vendorId}", "${vendor.name.replace(/'/g, "&#39;").replace(/"/g, "&quot;")}")'>+</button>
                    ` : ''}
                  </div>
                `).join("")}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    return html;
  },

  bindMenuSearch() {
    const input = document.getElementById("menu-search");
    if (!input) return;
    input.addEventListener("input", (e) => {
      const txt = e.target.value.toLowerCase();
      document.querySelectorAll("[data-search-item]").forEach(el => {
        const name = el.querySelector(".menu-item-name").textContent.toLowerCase();
        if (name.includes(txt)) el.style.display = "";
        else el.style.display = "none";
      });
      // hide empty categories
      document.querySelectorAll(".category-section").forEach(sec => {
        const hasVisible = Array.from(sec.querySelectorAll("[data-search-item]")).some(el => el.style.display !== "none");
        sec.style.display = hasVisible ? "" : "none";
      });
    });
  },

  // ─── ORDERS View (Active + History) ──────────────────────────
  async renderOrders() {
    const session = getSession();
    const orders = await DB.getUserOrders(session.userId);

    const activeStatuses = ["pending", "accepted", "preparing", "ready"];
    const activeOrders = orders.filter(o => activeStatuses.includes(o.status));
    const pastOrders = orders.filter(o => !activeStatuses.includes(o.status));

    // For queue indicators
    for (let o of activeOrders) {
      if(o.status !== 'ready') {
         o._qPos = await QueueManager.getQueuePosition(o.vendorId, o.id);
         o._qWait = await QueueManager.getWaitTimeStr(o.vendorId, o._qPos);
      }
    }

    let html = `
      <div class="page-header" data-reveal>
        <h1 class="page-title">My Orders</h1>
      </div>
    `;

    // Active
    if (activeOrders.length > 0) {
      html += `<h3 class="mb-4" data-reveal>Active Orders</h3>`;
      for(let o of activeOrders) {
        html += `<div data-reveal>` + OrderPipeline.renderActiveTracker(o) + `</div>`;
        if(o.status !== 'ready' && o.status !=='pending') {
          html += `<div class="queue-badge mb-6" data-reveal>🧍 You are #${o._qPos} in queue (${o._qWait})</div>`;
        }
      }
    } else {
      html += `
        <div class="empty-state mb-8" data-reveal style="padding:40px 20px">
          <div class="empty-icon text-muted">🍽️</div>
          <h3>No active orders</h3>
          <button class="btn btn-primary mt-3" onclick="STUDENT_APP.navigate('home')">Browse Vendors</button>
        </div>
      `;
    }

    // History
    if (pastOrders.length > 0) {
      html += `<hr class="divider" data-reveal><h3 class="mb-4 mt-6" data-reveal>Past Orders</h3>`;
      for(let o of pastOrders) {
        const canReview = o.status === 'pickedUp' && !Reviews.hasReviewed(session.userId, o.id);
        
        html += `
          <div class="history-card" data-reveal>
            <div class="history-header">
              <div>
                <div class="history-title">${o.vendorEmoji} ${o.vendorName}</div>
                <div class="history-date">${formatDateTime(o.createdAt)} • ${o.orderId}</div>
              </div>
              ${statusBadgeHTML(o.status)}
            </div>
            
            <div class="history-items">
              ${o.items.map(i => `${i.qty}x ${i.name}`).join(", ")}
            </div>
            
            <div class="history-footer">
              <div class="history-total">₹${o.totalAmount}</div>
            </div>

            <div class="history-actions">
              <button class="btn btn-outline btn-sm" onclick="STUDENT_APP.reorder('${o.id}')">Order Again</button>
              ${o.status === 'pickedUp' ? `
                <button class="btn btn-ghost btn-sm" onclick="InvoiceGenerator.downloadPDF('${o.id}')">📄 Invoice</button>
              ` : ''}
              ${canReview ? `
                <button class="btn btn-accent btn-sm" onclick="Reviews.openReviewModal('${o.id}','${o.vendorId}','${o.vendorName.replace(/'/g,"\\'")}')">⭐ Rate & Review</button>
              ` : ''}
            </div>
          </div>
        `;
      }
    }

    return html;
  },

  async reorder(orderId) {
    const o = await DB.getOrder(orderId);
    if (!o) return;
    const v = await DB.getVendor(o.vendorId);
    if (!v.isOpen) return showToast("This vendor is currently closed. Cannot reorder.", "error");

    Cart.clear();
    for(let item of o.items) {
      await Cart.add(item, o.vendorId, o.vendorName, item.qty);
    }
    showToast("Reordered! Proceed to cart to checkout.", "success");
    Cart.openPanel();
  },

  // ─── PROFILE View ──────────────────────────────────────────────
  async renderProfile() {
    const session = getSession();
    const user = await DB.getUser(session.userId);
    // Only get orders with pickedUp status for invoices map
    const allO = await DB.getUserOrders(user.uid);
    const invoiceO = allO.filter(o => o.status === 'pickedUp');
    
    let invHtml = invoiceO.map(o => `
      <div class="invoice-item">
         <div class="invoice-item-info">
            <h4>${o.vendorName}</h4>
            <p>${formatDate(o.createdAt)} • ₹${o.totalAmount} • ${o.orderId}</p>
         </div>
         <button class="btn btn-outline btn-icon" onclick="InvoiceGenerator.downloadPDF('${o.id}')" aria-label="Download">⬇️</button>
      </div>
    `).join("");
    
    if(!invHtml) invHtml = `<div class="empty-state"><p>No invoices available yet. Complete an order first!</p></div>`;

    return `
      <div class="page-header" data-reveal>
        <h1 class="page-title">My Profile</h1>
      </div>

      <div class="profile-header flex justify-between items-center" data-reveal>
        <div class="flex items-center" style="gap:var(--space-6)">
          <div class="profile-avatar" style="cursor:pointer; position:relative" onclick="STUDENT_APP.openEditProfileModal()" title="Edit Profile">
             <div style="position:absolute; bottom:-4px; right:-4px; background:var(--accent); color:var(--white); border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; border:2px solid var(--body-bg); font-size:12px;">✏️</div>
             ${user.name.charAt(0).toUpperCase()}
          </div>
          <div class="profile-info">
            <div class="flex items-center gap-2">
              <h2>${user.name}</h2>
              <button class="btn btn-ghost btn-sm" onclick="STUDENT_APP.openEditProfileModal()" style="padding:4px; font-size:14px; min-width:auto; border:none;" title="Edit Profile">✏️</button>
            </div>
            <p>${user.email} • ${user.phone || 'No phone'}</p>
            <div style="display:flex; gap:12px; font-size:12px; margin-top:4px; color:var(--text-light)">
              ${user.gender ? `<span>${user.gender === 'male' ? '👨' : user.gender === 'female' ? '👩' : '🧑'} ${user.gender.charAt(0).toUpperCase() + user.gender.slice(1)}</span>` : ''}
              ${user.dob ? `<span>🎂 ${formatDate(user.dob)}</span>` : ''}
            </div>
          </div>
        </div>
        <button class="btn btn-outline" style="border-color:var(--error); color:var(--error); min-width:auto; padding:6px 12px;" onclick="performLogout()">
          🚪 Log Out
        </button>
      </div>

      <div class="profile-tabs" data-reveal>
        <div class="profile-tab active" data-tab="invoices">My Invoices</div>
      </div>

      <div id="tab-invoices" class="tab-content active">
        <h3 class="mb-4">Past Invoices</h3>
        ${invHtml}
      </div>

      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid var(--border-light); text-align: center; font-size: 12px; color: var(--text-muted);" data-reveal>
         <a href="#" onclick="openLegalModal('privacy'); return false;" style="color: var(--text-muted); text-decoration: none; margin-right: 16px;">Privacy Policy</a>
         <a href="#" onclick="openLegalModal('terms'); return false;" style="color: var(--text-muted); text-decoration: none;">Terms of Service</a>
      </div>
    `;
  },

  bindProfileTabs() {
    const tabs = document.querySelectorAll(".profile-tab");
    tabs.forEach(t => {
      t.addEventListener("click", () => {
        tabs.forEach(x => x.classList.remove("active"));
        t.classList.add("active");
        document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
        document.getElementById(`tab-${t.getAttribute("data-tab")}`).classList.add("active");
      });
    });
  },

  async openEditProfileModal() {
    const session = getSession();
    const user = await DB.getUser(session.userId);
    
    let modal = document.getElementById("edit-profile-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "edit-profile-modal";
      modal.className = "modal-overlay";
      modal.style.display = "none";
      modal.onclick = (e) => { if(e.target === modal) closeModal("edit-profile-modal"); };
      document.body.appendChild(modal);
    }
    
    modal.innerHTML = `
      <div class="modal-box animate-slideUp">
        <div class="modal-header">
          <h3 class="modal-title">Edit Profile</h3>
          <button class="modal-close" onclick="closeModal('edit-profile-modal')">✕</button>
        </div>
        <div class="modal-body">
          <form id="edit-profile-form">
            <div class="form-group">
              <label class="form-label">Name</label>
              <input type="text" id="ep-name" class="form-input" value="${user.name || ''}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input type="email" id="ep-email" class="form-input" value="${user.email || ''}" required title="Changing email may require re-login" />
            </div>
            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input type="tel" id="ep-phone" class="form-input" value="${user.phone || ''}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Gender</label>
              <select id="ep-gender" class="form-input">
                <option value="">Select Gender</option>
                <option value="male" ${user.gender === 'male' ? 'selected' : ''}>Male</option>
                <option value="female" ${user.gender === 'female' ? 'selected' : ''}>Female</option>
                <option value="other" ${user.gender === 'other' ? 'selected' : ''}>Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Date of Birth</label>
              <input type="date" id="ep-dob" class="form-input" value="${user.dob || ''}" />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:16px;">Save Changes</button>
          </form>
        </div>
      </div>
    `;
    
    openModal("edit-profile-modal");
    
    document.getElementById("edit-profile-form").onsubmit = async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      const prevText = btn.textContent;
      btn.innerHTML = '<span class="loader-spinner" style="width:20px;height:20px;border-width:2px;display:inline-block"></span>';
      btn.disabled = true;

      const name = document.getElementById("ep-name").value.trim();
      const email = document.getElementById("ep-email").value.trim();
      const phone = document.getElementById("ep-phone").value.trim();
      const gender = document.getElementById("ep-gender").value;
      const dob = document.getElementById("ep-dob").value;
      
      try {
        await DB.setUser(session.userId, {
          ...user,
          name, email, phone, gender, dob
        });
        
        showToast("Profile updated successfully", "success");
        closeModal("edit-profile-modal");
        
        // update session if name/email changed
        session.name = name;
        session.email = email;
        saveSession(session, true);

        // refresh profile view
        STUDENT_APP.renderPage(); 
        
        // update sidebar
        const sbName = document.getElementById("sidebar-user-name");
        if(sbName) sbName.textContent = name;
        const sbAva = document.getElementById("sidebar-avatar");
        if(sbAva) sbAva.textContent = name.charAt(0).toUpperCase();
        
      } catch (err) {
        console.error(err);
        showToast("Error updating profile", "error");
        btn.innerHTML = prevText;
        btn.disabled = false;
      }
    };
  }
};

document.addEventListener("DOMContentLoaded", () => STUDENT_APP.init());

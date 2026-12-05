// ============================================================
//  CampusBites — js/landing.js
//  Landing page logic, vendor grid rendering, and auth modal
// ============================================================

const LandingApp = {
  async init() {
    // 1. Check if logged in to update navbar instead of aggressive redirect
    const session = getSession();
    const navActions = document.querySelector(".navbar-actions");
    if (navActions) {
      if (isSessionValid(session)) {
        const heroBtnCont = document.getElementById("hero-action-buttons");
        if (session.role === "admin") {
          // navActions.innerHTML = `<button class="btn btn-accent" onclick="window.location.href='admin.html'">Vendor Dashboard</button>`;
          if(heroBtnCont) heroBtnCont.innerHTML = `<button class="btn btn-accent btn-lg" onclick="window.location.href='admin.html'">Manage My Shop</button>`;
        } else {
          // navActions.innerHTML = `<button class="btn btn-accent" onclick="window.location.href='student.html'">Launch App</button>`;
          if(heroBtnCont) heroBtnCont.innerHTML = `<button class="btn btn-accent btn-lg" onclick="window.location.href='student.html'">Open Dashboard</button>`;
        }
      }
    }

    // 2. Render Vendors
    await this.renderVendors();

    // 3. Render some popular items
    this.renderPopularItems();

    // 4. Bind sticky navbar on scroll
    window.addEventListener("scroll", debounce(() => {
      const nav = document.querySelector(".navbar");
      if (window.scrollY > 50) nav.style.boxShadow = "0 4px 20px rgba(0,0,0,0.15)";
      else nav.style.boxShadow = "none";
    }, 50));
  },

  async renderVendors() {
    const gridEl = document.getElementById("featured-vendors");
    if (!gridEl) return;

    const vendors = await DB.getVendors();
    
    // Sort closed vendors to bottom, then by rating
    vendors.sort((a, b) => {
      if (a.isOpen === b.isOpen) return b.rating - a.rating;
      return a.isOpen ? -1 : 1;
    });

    gridEl.innerHTML = vendors.map(v => {
      const crowd = getCrowdLevel(v.orderCount || 0);
      return `
        <a href="#" onclick="window.location.href='student-login.html'; return false;" class="vendor-card" data-reveal>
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
              ${v.isOpen ? `
                <div class="badge" style="background:${crowd.color}; color:${crowd.text}">
                  Crowd: ${crowd.label}
                </div>
              ` : `
                <div class="badge badge-error">Closed Now</div>
              `}
            </div>
          </div>
        </a>
      `;
    }).join("");
    
    initScrollReveal();
  },

  renderPopularItems() {
    const gridEl = document.getElementById("popular-items");
    if (!gridEl) return;

    const items = getPopularItems(6);
    
    gridEl.innerHTML = items.map(item => `
      <div class="menu-item-card" data-reveal style="cursor:pointer" onclick="window.location.href='student-login.html'">
        <div class="menu-item-emoji">${item.emoji}</div>
        <div class="menu-item-info">
          <h4 class="menu-item-name">${item.name}</h4>
          <p class="menu-item-category">${item.category}</p>
          <div class="menu-item-price">₹${item.price}</div>
        </div>
        <button class="qty-btn" style="align-self:center" aria-label="Add to cart">+</button>
      </div>
    `).join("");
    
    initScrollReveal();
  }
};

document.addEventListener("DOMContentLoaded", () => LandingApp.init());

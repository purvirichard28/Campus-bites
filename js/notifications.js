// ============================================================
//  CampusBites — js/notifications.js
//  In-App Notification Feed + Notification Dropdown UI
// ============================================================

const Notifications = {
  feed: [],
  bellBtn: null,
  badgeEl: null,
  dropdownEl: null,
  listEl: null,

  async init() {
    this.bellBtn = document.getElementById("notif-bell");
    if (!this.bellBtn) return; // not on a page with a bell

    this.badgeEl = document.getElementById("notif-badge");
    this.dropdownEl = document.getElementById("notif-dropdown");
    this.listEl = document.getElementById("notif-list-container");
    
    const markAllBtn = document.getElementById("notif-mark-all");

    const session = getSession();
    if (!session) return;

    // Load initial feed
    await this.loadRefreshedFeed(session.userId);

    // Bind UI
    this.bellBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggleDropdown();
    });

    if (markAllBtn) {
      markAllBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await DB.markNotificationsRead(session.userId);
        await this.loadRefreshedFeed(session.userId);
      });
    }

    // Close on click outside
    document.addEventListener("click", (e) => {
      if (this.dropdownEl && !this.dropdownEl.classList.contains("hidden")) {
        if (!e.target.closest('.notif-wrapper')) {
          this.dropdownEl.classList.add("hidden");
        }
      }
    });

    // Poll for new notifications in localStorage mode
    if (!useFirebaseFlag()) {
      setInterval(() => this.loadRefreshedFeed(session.userId), 15000);
    }
  },

  async loadRefreshedFeed(userId) {
    this.feed = await DB.getUserNotifications(userId);
    this.render();
  },

  toggleDropdown() {
    if (!this.dropdownEl) return;
    this.dropdownEl.classList.toggle("hidden");
  },

  render() {
    if (!this.listEl) return;
    const unreadCount = this.feed.filter(n => !n.read).length;
    
    // Update Badge
    if (this.badgeEl) {
      this.badgeEl.textContent = unreadCount > 9 ? "9+" : unreadCount;
      this.badgeEl.style.display = unreadCount > 0 ? "flex" : "none";
    }

    // Empty state
    if (this.feed.length === 0) {
      this.listEl.innerHTML = `
        <div class="notif-empty">
          <div style="font-size:32px;margin-bottom:10px;opacity:0.5">📭</div>
          <p>No new notifications</p>
        </div>`;
      return;
    }

    // Render list
    this.listEl.innerHTML = this.feed.map(n => `
      <div class="notif-item ${n.read ? '' : 'unread'}" onclick="Notifications.markAsReadAndNavigate('${n.id}', '${n.relatedOrderId || ''}')">
        <div class="notif-icon">${n.icon || '🔔'}</div>
        <div class="notif-content">
          <div class="notif-msg">${n.message}</div>
          <div class="notif-time">${formatRelativeTime(n.createdAt)}</div>
        </div>
      </div>
    `).join("");
  },

  async markAsReadAndNavigate(id, orderId) {
    // Look up notif
    const notif = this.feed.find(n => n.id === id);
    if (!notif) return;

    // We can't update easily without DB sync unless we rewrite all
    const session = getSession();
    const key = NOTIF_PREFIX + session.userId;
    const notifs = JSON.parse(localStorage.getItem(key) || "[]");
    const localNotif = notifs.find(x => x.id === id);
    if (localNotif) {
      localNotif.read = true;
      localStorage.setItem(key, JSON.stringify(notifs));
    }
    await this.loadRefreshedFeed(session.userId);
    
    // Dropdown close
    if (this.dropdownEl) this.dropdownEl.classList.add("hidden");

    // Optional navigation to an order
    if (orderId && window.location.pathname.includes("student.html")) {
      STUDENT_APP.navigate('orders');
    }
  }
};

function useFirebaseFlag() {
  return typeof USE_FIREBASE !== "undefined" && USE_FIREBASE;
}

document.addEventListener("DOMContentLoaded", () => Notifications.init());

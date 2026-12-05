// ============================================================
//  CampusBites — js/config.js
//  Firebase configuration + app initialization
//  ➜ PASTE YOUR FIREBASE CONFIG IN THE OBJECT BELOW
// ============================================================

// ─── STEP 1: Replace this with your Firebase project config ───
const firebaseConfig = {
  apiKey: "AIzaSyBJa2k9gBnwpsAE7PNCYnUaa9o-MWkhLbc",
  authDomain: "campus-bites-492e5.firebaseapp.com",
  projectId: "campus-bites-492e5",
  storageBucket: "campus-bites-492e5.firebasestorage.app",
  messagingSenderId: "434027620768",
  appId: "1:434027620768:web:7496b5ff42c9fee9385cc5"
};

// ─── STEP 2: Replace with your Razorpay Live Key ID ───────────
const RAZORPAY_KEY_ID = "rzp_test_SbFlBM1N5cbjEn"; // Razorpay Test Mode Key

// ─── Firebase feature flags ────────────────────────────────────
// Set USE_FIREBASE = true once your config above is filled in
const USE_FIREBASE = true;

// ─── App constants ─────────────────────────────────────────────
const APP_NAME = "CampusBites";
const APP_VERSION = "1.0.0";
const SESSION_KEY = "cb_session";
const CART_KEY = "cb_cart";
const NOTIF_PREFIX = "cb_notifications_";
const AUTO_CANCEL_MS = 10 * 60 * 1000; // 10 minutes
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const COIN_RATE = 10; // 1 Coin for every ₹10 spent
const BIRTHDAY_REWARD = 50; // 50 coins on birthday signup/visit

// ─── Firebase SDK (loaded via CDN in HTML) ─────────────────────
let db = null, auth = null, storage = null;

function initFirebase() {
  if (!USE_FIREBASE) {
    console.log(`[${APP_NAME}] Running in localStorage (demo) mode`);
    return;
  }
  try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    auth = firebase.auth();
    storage = firebase.storage();
    console.log(`[${APP_NAME}] Firebase connected ✓`);
  } catch (e) {
    console.error(`[${APP_NAME}] Firebase init failed:`, e.message);
  }
}

// ─── Firestore Seeder ──────────────────────────────────────────
async function seedFirestoreIfEmpty() {
  if (!db) return;
  try {
    const vendorSnap = await db.collection("vendors").limit(1).get();
    const adminSnap  = await db.collection("users").where("role", "==", "admin").limit(1).get();

    // 1. Seed Core Data (Vendors + Menu) if no vendors exist
    if (vendorSnap.empty) {
      console.log("Seeding Firestore with Vendors...");
      const batch = db.batch();
      VENDORS.forEach(v => {
        const ref = db.collection("vendors").doc(v.vendorId);
        batch.set(ref, v);
      });
      await batch.commit();

      console.log("Seeding Firestore with Menu Items...");
      const menuBatch = db.batch();
      MENU_ITEMS.forEach(m => {
        const ref = db.collection("menuItems").doc(m.id);
        menuBatch.set(ref, m);
      });
      await menuBatch.commit();
      console.log("Vendors and Menu Seeded ✓");
    } else {
      // Patch logos for existing vendors (Migration logic)
      console.log("Syncing vendor logos...");
      const batch = db.batch();
      let hasUpdates = false;
      const allVendors = await db.collection("vendors").get();
      allVendors.docs.forEach(doc => {
        const data = doc.data();
        const local = VENDORS.find(v => v.vendorId === data.vendorId);
        if (local && local.logo && !data.logo) {
          batch.update(doc.ref, { logo: local.logo });
          hasUpdates = true;
        }
      });
      if (hasUpdates) {
        await batch.commit();
        console.log("Vendor logos patched ✓");
      }
    }

    // 2. Seed Admin Users if missing
    if (adminSnap.empty) {
      console.log("Seeding Firestore with Admin Profiles...");
      const adminBatch = db.batch();
      DEMO_ADMINS.forEach(admin => {
        const ref = db.collection("users").doc(admin.uid);
        adminBatch.set(ref, {
          uid: admin.uid,
          email: admin.email,
          name: admin.name,
          role: admin.role,
          vendorId: admin.vendorId,
          coins: 100, // Initial balance
          coinHistory: [{ amount: 100, desc: "Welcome Bonus", date: new Date().toISOString() }],
          createdAt: new Date().toISOString()
        });
      });
      await adminBatch.commit();
      console.log("Admin Profiles Seeded ✓");
    }

    if (vendorSnap.empty || adminSnap.empty) {
      console.log("Firestore Seeded Successfully!");
      setTimeout(() => window.location.reload(), 1500);
    }
  } catch (err) {
    console.error("Firestore seeding failed:", err);
  }
}

// ─── Generic DB adapter ────────────────────────────────────────
// All app code calls these helpers — they switch between
// Firestore and localStorage automatically.

const DB = {
  // ── USERS ──────────────────────────────────────────────────
  async getUser(uid) {
    if (db) {
      const snap = await db.collection("users").doc(uid).get();
      return snap.exists ? { id: snap.id, ...snap.data() } : null;
    }
    return JSON.parse(localStorage.getItem(`cb_user_${uid}`));
  },

  async setUser(uid, data) {
    if (db) return db.collection("users").doc(uid).set(data, { merge: true });
    const existing = JSON.parse(localStorage.getItem(`cb_user_${uid}`) || "{}");
    localStorage.setItem(`cb_user_${uid}`, JSON.stringify({ ...existing, ...data }));
  },

  // ── VENDORS ────────────────────────────────────────────────
  async getVendors() {
    if (db) {
      const snap = await db.collection("vendors").get();
      return snap.empty ? VENDORS : snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    return VENDORS; // from data.js
  },

  async getVendor(vendorId) {
    if (db) {
      const snap = await db.collection("vendors").doc(vendorId).get();
      return snap.exists ? { id: snap.id, ...snap.data() } : (VENDORS.find(v => v.vendorId === vendorId) || null);
    }
    return VENDORS.find(v => v.vendorId === vendorId) || null;
  },

  async updateVendor(vendorId, data) {
    if (db) return db.collection("vendors").doc(vendorId).update(data);
    const vendors = JSON.parse(localStorage.getItem("cb_vendors") || "null") || [...VENDORS];
    const idx = vendors.findIndex(v => v.vendorId === vendorId);
    if (idx > -1) { vendors[idx] = { ...vendors[idx], ...data }; }
    localStorage.setItem("cb_vendors", JSON.stringify(vendors));
  },

  // ── MENU ITEMS ─────────────────────────────────────────────
  async getMenuItems(vendorId) {
    if (db) {
      const snap = await db.collection("menuItems")
        .where("vendorId", "==", vendorId).get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    return MENU_ITEMS.filter(i => i.vendorId === vendorId);
  },

  async getAllMenuItems() {
    if (db) {
      const snap = await db.collection("menuItems").get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    return MENU_ITEMS;
  },

  async addMenuItem(item) {
    if (db) {
      const ref = await db.collection("menuItems").add(item);
      return ref.id;
    }
    const items = JSON.parse(localStorage.getItem("cb_menu") || "null") || [...MENU_ITEMS];
    item.id = generateId("ITEM");
    items.push(item);
    localStorage.setItem("cb_menu", JSON.stringify(items));
    return item.id;
  },

  async updateMenuItem(itemId, data) {
    if (db) return db.collection("menuItems").doc(itemId).update(data);
    const items = JSON.parse(localStorage.getItem("cb_menu") || "null") || [...MENU_ITEMS];
    const idx = items.findIndex(i => i.id === itemId);
    if (idx > -1) { items[idx] = { ...items[idx], ...data }; }
    localStorage.setItem("cb_menu", JSON.stringify(items));
  },

  async deleteMenuItem(itemId) {
    if (db) return db.collection("menuItems").doc(itemId).delete();
    const items = JSON.parse(localStorage.getItem("cb_menu") || "null") || [...MENU_ITEMS];
    localStorage.setItem("cb_menu", JSON.stringify(items.filter(i => i.id !== itemId)));
  },

  // ── ORDERS ─────────────────────────────────────────────────
  async createOrder(order) {
    if (db) {
      const ref = await db.collection("orders").add(order);
      return ref.id;
    }
    const orders = JSON.parse(localStorage.getItem("cb_orders") || "[]");
    order.id = order.orderId;
    orders.push(order);
    localStorage.setItem("cb_orders", JSON.stringify(orders));
    return order.orderId;
  },

  async getOrder(orderId) {
    if (db) {
      const snap = await db.collection("orders").doc(orderId).get();
      return snap.exists ? { id: snap.id, ...snap.data() } : null;
    }
    const orders = JSON.parse(localStorage.getItem("cb_orders") || "[]");
    return orders.find(o => o.orderId === orderId || o.id === orderId) || null;
  },

  async getUserOrders(userId) {
    if (db) {
      const snap = await db.collection("orders")
        .where("userId", "==", userId)
        .orderBy("createdAt", "desc").get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    const orders = JSON.parse(localStorage.getItem("cb_orders") || "[]");
    return orders.filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async getVendorOrders(vendorId) {
    if (db) {
      const snap = await db.collection("orders")
        .where("vendorId", "==", vendorId)
        .orderBy("createdAt", "desc").get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    const orders = JSON.parse(localStorage.getItem("cb_orders") || "[]");
    return orders.filter(o => o.vendorId === vendorId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async updateOrder(orderId, data) {
    if (db) return db.collection("orders").doc(orderId).update(data);
    const orders = JSON.parse(localStorage.getItem("cb_orders") || "[]");
    const idx = orders.findIndex(o => o.orderId === orderId || o.id === orderId);
    if (idx > -1) { orders[idx] = { ...orders[idx], ...data }; }
    localStorage.setItem("cb_orders", JSON.stringify(orders));
  },

  // ── REVIEWS ────────────────────────────────────────────────
  async addReview(review) {
    if (db) {
      const ref = await db.collection("reviews").add(review);
      return ref.id;
    }
    const reviews = JSON.parse(localStorage.getItem("cb_reviews") || "[]");
    review.id = generateId("REV");
    reviews.push(review);
    localStorage.setItem("cb_reviews", JSON.stringify(reviews));
    return review.id;
  },

  async getVendorReviews(vendorId) {
    if (db) {
      const snap = await db.collection("reviews")
        .where("vendorId", "==", vendorId)
        .orderBy("createdAt", "desc").get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    const reviews = JSON.parse(localStorage.getItem("cb_reviews") || "[]");
    return reviews.filter(r => r.vendorId === vendorId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  // ── NOTIFICATIONS ──────────────────────────────────────────
  async addNotification(notif) {
    if (db) {
      return db.collection("notifications").add(notif);
    }
    const key = NOTIF_PREFIX + notif.userId;
    const notifs = JSON.parse(localStorage.getItem(key) || "[]");
    notif.id = generateId("NOTIF");
    notifs.unshift(notif);
    if (notifs.length > 50) notifs.splice(50); // cap at 50
    localStorage.setItem(key, JSON.stringify(notifs));
  },

  async getUserNotifications(userId) {
    if (db) {
      const snap = await db.collection("notifications")
        .where("userId", "==", userId)
        .orderBy("createdAt", "desc").limit(30).get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    const key = NOTIF_PREFIX + userId;
    return JSON.parse(localStorage.getItem(key) || "[]");
  },

  async markNotificationsRead(userId) {
    if (db) {
      const batch = db.batch();
      const snap = await db.collection("notifications")
        .where("userId", "==", userId).where("read", "==", false).get();
      snap.docs.forEach(d => batch.update(d.ref, { read: true }));
      return batch.commit();
    }
    const key = NOTIF_PREFIX + userId;
    const notifs = JSON.parse(localStorage.getItem(key) || "[]");
    notifs.forEach(n => n.read = true);
    localStorage.setItem(key, JSON.stringify(notifs));
  },

  // ── REPORTS ────────────────────────────────────────────────
  async addReport(report) {
    if (db) return db.collection("reports").add(report);
    const reports = JSON.parse(localStorage.getItem("cb_reports") || "[]");
    report.id = generateId("RPT");
    reports.push(report);
    localStorage.setItem("cb_reports", JSON.stringify(reports));
  },
};

// ─── Real-time listener helper ─────────────────────────────────
// Returns an unsubscribe function; falls back to polling in localStorage mode
function listenToOrder(orderId, callback) {
  if (db) {
    return db.collection("orders").doc(orderId).onSnapshot(snap => {
      if (snap.exists) callback({ id: snap.id, ...snap.data() });
    });
  }
  // localStorage "polling" every 5 seconds
  const timer = setInterval(async () => {
    const order = await DB.getOrder(orderId);
    if (order) callback(order);
  }, 5000);
  return () => clearInterval(timer);
}

function listenToVendorOrders(vendorId, callback) {
  if (db) {
    return db.collection("orders")
      .where("vendorId", "==", vendorId)
      .onSnapshot(snap => {
        const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(orders);
      });
  }
  const timer = setInterval(async () => {
    const orders = await DB.getVendorOrders(vendorId);
    callback(orders);
  }, 5000);
  return () => clearInterval(timer);
}

// ─── Auth adapter ──────────────────────────────────────────────
const AUTH = {
  async signUp(email, password) {
    if (auth) return auth.createUserWithEmailAndPassword(email, password);
    // localStorage mock
    const safeEmail = email.toLowerCase().trim();
    const uid = "user_" + Date.now();
    const users = JSON.parse(localStorage.getItem("cb_all_users") || "[]");

    // Prevent duplicate emails in mock
    if (users.find(u => u.email === safeEmail)) {
      throw new Error("Email already registered");
    }

    users.push({ uid, email: safeEmail, password });
    localStorage.setItem("cb_all_users", JSON.stringify(users));
    return { user: { uid, email: safeEmail } };
  },

  async signIn(email, password) {
    if (auth) return auth.signInWithEmailAndPassword(email, password);
    // find matching user in localStorage
    const users = JSON.parse(localStorage.getItem("cb_all_users") || "[]");
    const safeEmail = email.toLowerCase().trim();
    const user = users.find(u => (u.email || "").toLowerCase().trim() === safeEmail && u.password === password);
    if (!user) throw new Error("Invalid email or password");
    return { user: { uid: user.uid, email: user.email } };
  },

  async signOut() {
    if (auth) return auth.signOut();
    sessionStorage.removeItem(SESSION_KEY);
  },

  currentUser() {
    if (auth) return auth.currentUser;
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    return s ? { uid: s.userId, email: s.email } : null;
  }
};

// ─── Storage adapter ───────────────────────────────────────────
const STORAGE = {
  async uploadInvoice(orderId, pdfBlob) {
    if (storage) {
      const ref = storage.ref(`invoices/${orderId}.pdf`);
      await ref.put(pdfBlob);
      return ref.getDownloadURL();
    }
    // localStorage mock: return a data URL placeholder
    return `local://invoices/${orderId}.pdf`;
  }
};

// ─── Auto-init ─────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initFirebase();
  seedFirestoreIfEmpty();
});

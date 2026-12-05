// ============================================================
//  CampusBites — js/data.js
//  All vendor definitions + full menu seed data
//  Covers all 4 campus outlets with categories per PDR §4
// ============================================================

// ─── VENDORS ──────────────────────────────────────────────────
const VENDORS = [
  {
    vendorId: "vendor_1",
    name: "Fano's Belur Iyengar's Bakery",
    type: "Bakery + Snacks + Beverages",
    emoji: "🍰",
    distance: "150m",
    distanceNum: 150,
    prepTime: "10–15 min",
    prepTimeMin: 12,
    rating: 4.5,
    reviewCount: 87,
    isOpen: true,
    reopenTime: null,
    closedReason: null,
    crowdLevel: "Low",
    cancellationRate: 3,
    orderCount: 0,
    coverColor: "#F4C430",
    logo: "images/logos/fanos_logo.jpg",
    categories: ["Birthday Cakes","Puffs","Tartlets & Pastries","Buns","Snacks","Burgers","Sandwiches","Natural Juices","Lassi","Mojitos","Falooda","Cold Coffee","Mocktails","Smoothies & Milkshakes"],
    lastUpdated: new Date().toISOString()
  },
  {
    vendorId: "vendor_2",
    name: "Kelvin Scale – Absolute Ice Cream",
    type: "Ice Cream + Desserts + Beverages + Pizza",
    emoji: "🍦",
    distance: "200m",
    distanceNum: 200,
    prepTime: "5–10 min",
    prepTimeMin: 7,
    rating: 4.3,
    reviewCount: 62,
    isOpen: true,
    reopenTime: null,
    closedReason: null,
    crowdLevel: "Medium",
    cancellationRate: 5,
    orderCount: 0,
    coverColor: "#0B3C6D",
    logo: "images/logos/kelvinscale_logo.jpg",
    categories: ["Ice Cream Cakes","Snacks","Sundaes","Waffles","Milkshakes","Thickshakes","Pizza","Add-ons"],
    lastUpdated: new Date().toISOString()
  },
  {
    vendorId: "vendor_3",
    name: "Lassi Corner",
    type: "Beverages + Shakes + Street Food + Snacks",
    emoji: "🥤",
    distance: "100m",
    distanceNum: 100,
    prepTime: "5–15 min",
    prepTimeMin: 10,
    rating: 4.6,
    reviewCount: 134,
    isOpen: true,
    reopenTime: null,
    closedReason: null,
    crowdLevel: "High",
    cancellationRate: 2,
    orderCount: 0,
    coverColor: "#2E7D32",
    logo: "images/logos/lassicorner_logo.jpg",
    categories: ["Lassi","Nutella Shakes","Thick Shakes","Boba Tea","Soda","Protein Shakes","Iced Tea","Summer Coolers","Lemonades","Steamed Momos","Fried Momos","Tortilla Wraps","Pasta","Maggi","Quick Bites","Twisters","Nachos","Vada Pav"],
    lastUpdated: new Date().toISOString()
  },
  {
    vendorId: "vendor_4",
    name: "Chat Spot",
    type: "Street Food + Chaat + Snacks + Beverages",
    emoji: "🌮",
    distance: "180m",
    distanceNum: 180,
    prepTime: "10–20 min",
    prepTimeMin: 15,
    rating: 4.2,
    reviewCount: 56,
    isOpen: true,
    reopenTime: null,
    closedReason: null,
    crowdLevel: "Low",
    cancellationRate: 6,
    orderCount: 0,
    coverColor: "#B71C1C",
    logo: "images/logos/chatspot_logo.jpg",
    categories: ["Puri / Chaat Items","Masala Items","Snacks","Salads","Special Items","Hot Beverages"],
    lastUpdated: new Date().toISOString()
  }
];

// ─── MENU ITEMS ───────────────────────────────────────────────
// Note: Replace these placeholder items with your actual menu
//       when you share the price list. Each item follows:
//       { id, vendorId, name, category, price, emoji,
//         available, orderCount, avgRating, prepTime, createdAt }

let _menuIdCounter = 1;
function mkItem(vendorId, name, category, price, emoji, prepTime = 10, popular = false) {
  return {
    id: `item_${String(_menuIdCounter++).padStart(3,"0")}`,
    vendorId,
    name,
    category,
    price,
    emoji,
    available: true,
    orderCount: popular ? Math.floor(Math.random() * 120) + 30 : Math.floor(Math.random() * 30),
    avgRating: +(3.5 + Math.random() * 1.5).toFixed(1),
    prepTime,
    createdAt: new Date().toISOString()
  };
}

const MENU_ITEMS = [
  // ── VENDOR 1: Fano's Belur Iyengar's Bakery ──────────────
  mkItem("vendor_1","Chocolate Birthday Cake (500g)","Birthday Cakes",450,"🎂",20,true),
  mkItem("vendor_1","Vanilla Birthday Cake (500g)","Birthday Cakes",400,"🎂",20),
  mkItem("vendor_1","Black Forest Cake (500g)","Birthday Cakes",480,"🎂",20,true),
  mkItem("vendor_1","Strawberry Cake (500g)","Birthday Cakes",460,"🎂",20),
  mkItem("vendor_1","Butterscotch Cake (500g)","Birthday Cakes",430,"🎂",20),

  mkItem("vendor_1","Veg Puff","Puffs",20,"🥐",8,true),
  mkItem("vendor_1","Egg Puff","Puffs",25,"🥐",8,true),
  mkItem("vendor_1","Chicken Puff","Puffs",35,"🥐",8),
  mkItem("vendor_1","Cheese Puff","Puffs",30,"🥐",8),
  mkItem("vendor_1","Paneer Puff","Puffs",30,"🥐",8),

  mkItem("vendor_1","Fruit Tart","Tartlets & Pastries",60,"🥧",5),
  mkItem("vendor_1","Chocolate Pastry","Tartlets & Pastries",55,"🍫",5,true),
  mkItem("vendor_1","Cream Pastry","Tartlets & Pastries",50,"🥐",5),
  mkItem("vendor_1","Strawberry Tartlet","Tartlets & Pastries",65,"🍓",5),

  mkItem("vendor_1","Butter Bun","Buns",15,"🍞",5,true),
  mkItem("vendor_1","Cream Bun","Buns",20,"🍞",5,true),
  mkItem("vendor_1","Masala Bun","Buns",18,"🍞",5),
  mkItem("vendor_1","Cinnamon Roll","Buns",35,"🌀",8,true),

  mkItem("vendor_1","Samosa (2 pcs)","Snacks",20,"🥟",8,true),
  mkItem("vendor_1","Bread Pakoda","Snacks",25,"🍞",8),
  mkItem("vendor_1","Banana Chips","Snacks",30,"🍌",5),
  mkItem("vendor_1","Mixture Snack Box","Snacks",40,"🥜",5),

  mkItem("vendor_1","Veg Burger","Burgers",60,"🍔",12,true),
  mkItem("vendor_1","Cheese Burger","Burgers",80,"🍔",12,true),
  mkItem("vendor_1","Aloo Tikki Burger","Burgers",65,"🍔",12),
  mkItem("vendor_1","Chicken Burger","Burgers",90,"🍔",12),

  mkItem("vendor_1","Veg Club Sandwich","Sandwiches",60,"🥪",10,true),
  mkItem("vendor_1","Cheese Sandwich","Sandwiches",55,"🥪",10),
  mkItem("vendor_1","Paneer Sandwich","Sandwiches",70,"🥪",10),
  mkItem("vendor_1","Chicken Sandwich","Sandwiches",85,"🥪",10),

  mkItem("vendor_1","Fresh Orange Juice","Natural Juices",50,"🍊",5,true),
  mkItem("vendor_1","Watermelon Juice","Natural Juices",45,"🍉",5),
  mkItem("vendor_1","Mixed Fruit Juice","Natural Juices",55,"🍹",5,true),
  mkItem("vendor_1","Pomegranate Juice","Natural Juices",65,"🍇",5),

  mkItem("vendor_1","Sweet Lassi","Lassi",40,"🥛",5,true),
  mkItem("vendor_1","Mango Lassi","Lassi",55,"🥭",5,true),
  mkItem("vendor_1","Salted Lassi","Lassi",35,"🥛",5),

  mkItem("vendor_1","Mint Mojito","Mojitos",70,"🌿",5,true),
  mkItem("vendor_1","Watermelon Mojito","Mojitos",75,"🍉",5),
  mkItem("vendor_1","Lemon Mojito","Mojitos",65,"🍋",5),

  mkItem("vendor_1","Rose Falooda","Falooda",90,"🌹",8,true),
  mkItem("vendor_1","Kesar Falooda","Falooda",100,"🌸",8),
  mkItem("vendor_1","Mango Falooda","Falooda",95,"🥭",8),

  mkItem("vendor_1","Cold Coffee","Cold Coffee",70,"☕",5,true),
  mkItem("vendor_1","Cold Coffee with Ice Cream","Cold Coffee",90,"☕",5,true),
  mkItem("vendor_1","Hazelnut Cold Coffee","Cold Coffee",100,"☕",5),

  mkItem("vendor_1","Virgin Pina Colada","Mocktails",90,"🍍",5),
  mkItem("vendor_1","Blue Lagoon","Mocktails",85,"💙",5,true),
  mkItem("vendor_1","Passion Fruit Mocktail","Mocktails",95,"🍹",5),

  mkItem("vendor_1","Mango Smoothie","Smoothies & Milkshakes",80,"🥭",5,true),
  mkItem("vendor_1","Strawberry Milkshake","Smoothies & Milkshakes",85,"🍓",5,true),
  mkItem("vendor_1","Banana Milkshake","Smoothies & Milkshakes",75,"🍌",5),
  mkItem("vendor_1","Oreo Milkshake","Smoothies & Milkshakes",95,"🍪",5,true),

  // ── VENDOR 2: Kelvin Scale – Absolute Ice Cream ──────────
  mkItem("vendor_2","Chocolate Truffle Ice Cream Cake","Ice Cream Cakes",550,"🎂",20,true),
  mkItem("vendor_2","Vanilla Dream Ice Cream Cake","Ice Cream Cakes",500,"🎂",20),
  mkItem("vendor_2","Strawberry Ice Cream Cake","Ice Cream Cakes",520,"🎂",20),

  mkItem("vendor_2","French Fries","Snacks",60,"🍟",8,true),
  mkItem("vendor_2","Onion Rings","Snacks",65,"🧅",8),
  mkItem("vendor_2","Cheese Fries","Snacks",80,"🍟",8,true),
  mkItem("vendor_2","Garlic Bread (4 pcs)","Snacks",50,"🥖",7),

  mkItem("vendor_2","Classic Sundae","Sundaes",90,"🍨",5,true),
  mkItem("vendor_2","Hot Chocolate Fudge Sundae","Sundaes",120,"🍫",5,true),
  mkItem("vendor_2","Butterscotch Sundae","Sundaes",100,"🍯",5),
  mkItem("vendor_2","Mixed Fruit Sundae","Sundaes",110,"🍓",5),
  mkItem("vendor_2","Brownie Blast Sundae","Sundaes",140,"🍫",8,true),

  mkItem("vendor_2","Nutella Waffle","Waffles",130,"🧇",10,true),
  mkItem("vendor_2","Fruit Waffle","Waffles",120,"🧇",10),
  mkItem("vendor_2","Classic Waffle with Ice Cream","Waffles",140,"🧇",10,true),
  mkItem("vendor_2","Choco Chip Waffle","Waffles",135,"🧇",10),

  mkItem("vendor_2","Chocolate Milkshake","Milkshakes",95,"🍫",5,true),
  mkItem("vendor_2","Vanilla Milkshake","Milkshakes",85,"🥛",5),
  mkItem("vendor_2","Strawberry Milkshake","Milkshakes",90,"🍓",5,true),
  mkItem("vendor_2","Mango Milkshake","Milkshakes",90,"🥭",5,true),

  mkItem("vendor_2","KitKat Thickshake","Thickshakes",130,"🍫",5,true),
  mkItem("vendor_2","Oreo Thickshake","Thickshakes",130,"🍪",5,true),
  mkItem("vendor_2","Ferrero Rocher Thickshake","Thickshakes",150,"🎁",5),
  mkItem("vendor_2","Lotus Biscoff Thickshake","Thickshakes",150,"🍪",5),

  mkItem("vendor_2","Margherita Pizza (7\")","Pizza",150,"🍕",15,true),
  mkItem("vendor_2","Pepperoni Pizza (7\")","Pizza",180,"🍕",15,true),
  mkItem("vendor_2","Veg Supreme Pizza (7\")","Pizza",170,"🍕",15),
  mkItem("vendor_2","BBQ Chicken Pizza (7\")","Pizza",200,"🍕",15,true),

  mkItem("vendor_2","Extra Cheese","Add-ons",20,"🧀",2),
  mkItem("vendor_2","Garlic Bread Side","Add-ons",30,"🥖",5),
  mkItem("vendor_2","Extra Sauce","Add-ons",10,"🥫",2),

  // ── VENDOR 3: Lassi Corner ──────────────────────────────────
  mkItem("vendor_3","Classic Sweet Lassi","Lassi",40,"🥛",5,true),
  mkItem("vendor_3","Mango Lassi (Large)","Lassi",60,"🥭",5,true),
  mkItem("vendor_3","Rose Lassi","Lassi",55,"🌹",5),
  mkItem("vendor_3","Masala Chaas","Lassi",30,"🥛",5),

  mkItem("vendor_3","Nutella Shake","Nutella Shakes",100,"🍫",5,true),
  mkItem("vendor_3","Nutella Banana Shake","Nutella Shakes",110,"🍌",5,true),
  mkItem("vendor_3","Nutella Oreo Shake","Nutella Shakes",120,"🍪",5),

  mkItem("vendor_3","Mango Thick Shake","Thick Shakes",110,"🥭",5,true),
  mkItem("vendor_3","Chocolate Thick Shake","Thick Shakes",110,"🍫",5),
  mkItem("vendor_3","Mixed Berry Thick Shake","Thick Shakes",115,"🍓",5),

  mkItem("vendor_3","Strawberry Boba Tea","Boba Tea",90,"🧋",7,true),
  mkItem("vendor_3","Classic Taro Boba","Boba Tea",95,"🧋",7,true),
  mkItem("vendor_3","Brown Sugar Boba Tea","Boba Tea",100,"🧋",7,true),
  mkItem("vendor_3","Matcha Boba Tea","Boba Tea",100,"🍵",7),

  mkItem("vendor_3","Lemon Soda","Soda",40,"🍋",3),
  mkItem("vendor_3","Mint Jeera Soda","Soda",45,"🌿",3),
  mkItem("vendor_3","Blue Curacao Soda","Soda",50,"💙",3),

  mkItem("vendor_3","Protein Banana Shake","Protein Shakes",120,"💪",5,true),
  mkItem("vendor_3","Protein Chocolate Shake","Protein Shakes",120,"💪",5),
  mkItem("vendor_3","Protein Peanut Butter Shake","Protein Shakes",130,"🥜",5),

  mkItem("vendor_3","Peach Iced Tea","Iced Tea",60,"🍑",5,true),
  mkItem("vendor_3","Lemon Iced Tea","Iced Tea",55,"🍋",5),
  mkItem("vendor_3","Hibiscus Iced Tea","Iced Tea",65,"🌺",5),

  mkItem("vendor_3","Watermelon Cooler","Summer Coolers",60,"🍉",5,true),
  mkItem("vendor_3","Coconut Cooler","Summer Coolers",65,"🥥",5),
  mkItem("vendor_3","Aam Panna","Summer Coolers",50,"🥭",5),

  mkItem("vendor_3","Classic Lemonade","Lemonades",45,"🍋",3,true),
  mkItem("vendor_3","Mint Lemonade","Lemonades",50,"🌿",3),
  mkItem("vendor_3","Strawberry Lemonade","Lemonades",60,"🍓",3),

  mkItem("vendor_3","Steamed Veg Momos (6 pcs)","Steamed Momos",60,"🥟",12,true),
  mkItem("vendor_3","Steamed Chicken Momos (6 pcs)","Steamed Momos",75,"🥟",12,true),
  mkItem("vendor_3","Steamed Paneer Momos (6 pcs)","Steamed Momos",70,"🥟",12),

  mkItem("vendor_3","Fried Veg Momos (6 pcs)","Fried Momos",70,"🥟",12,true),
  mkItem("vendor_3","Fried Chicken Momos (6 pcs)","Fried Momos",85,"🥟",12,true),
  mkItem("vendor_3","Tandoori Momos (6 pcs)","Fried Momos",90,"🔥",15,true),

  mkItem("vendor_3","Mexican Tortilla Wrap","Tortilla Wraps",90,"🌯",12,true),
  mkItem("vendor_3","Paneer Tikka Wrap","Tortilla Wraps",95,"🌯",12),
  mkItem("vendor_3","Chicken Caesar Wrap","Tortilla Wraps",110,"🌯",12),

  mkItem("vendor_3","Penne Arrabbiata","Pasta",100,"🍝",12,true),
  mkItem("vendor_3","White Sauce Pasta","Pasta",110,"🍝",12,true),
  mkItem("vendor_3","Pink Sauce Pasta","Pasta",115,"🍝",12),

  mkItem("vendor_3","Veg Maggi","Maggi",50,"🍜",8,true),
  mkItem("vendor_3","Cheese Maggi","Maggi",65,"🍜",8,true),
  mkItem("vendor_3","Masala Maggi","Maggi",55,"🍜",8),

  mkItem("vendor_3","Kurkure Bowl","Quick Bites",30,"🌶️",5,true),
  mkItem("vendor_3","Bread Corn Toast","Quick Bites",45,"🍞",7),
  mkItem("vendor_3","Mini Spring Rolls (4 pcs)","Quick Bites",50,"🥢",10),

  mkItem("vendor_3","Masala Twister Fries","Twisters",70,"🌀",8,true),
  mkItem("vendor_3","Peri Peri Twister Fries","Twisters",75,"🌀",8),

  mkItem("vendor_3","Classic Nachos","Nachos",80,"🌽",8,true),
  mkItem("vendor_3","Cheese Nachos","Nachos",95,"🧀",8,true),
  mkItem("vendor_3","Loaded Nachos","Nachos",110,"🌶️",10),

  mkItem("vendor_3","Vada Pav","Vada Pav",25,"🍔",10,true),
  mkItem("vendor_3","Masala Vada Pav","Vada Pav",30,"🍔",10),

  // ── VENDOR 4: Chat Spot ──────────────────────────────────────
  mkItem("vendor_4","Pani Puri (6 pcs)","Puri / Chaat Items",40,"💦",10,true),
  mkItem("vendor_4","Dahi Puri (6 pcs)","Puri / Chaat Items",55,"🥛",10,true),
  mkItem("vendor_4","Sev Puri","Puri / Chaat Items",50,"🍲",10),
  mkItem("vendor_4","Bhel Puri","Puri / Chaat Items",50,"🍲",12,true),
  mkItem("vendor_4","Dahi Bhel Puri","Puri / Chaat Items",60,"🍲",12),

  mkItem("vendor_4","Aloo Chaat","Masala Items",55,"🥔",10,true),
  mkItem("vendor_4","Papdi Chaat","Masala Items",60,"🍲",10,true),
  mkItem("vendor_4","Raj Kachori","Masala Items",70,"🍵",12),
  mkItem("vendor_4","Dahi Vada","Masala Items",65,"🥛",10),

  mkItem("vendor_4","Potato Wedges","Snacks",60,"🥔",10,true),
  mkItem("vendor_4","Masala Corn","Snacks",50,"🌽",7,true),
  mkItem("vendor_4","Veg Cutlet (2 pcs)","Snacks",55,"🍖",10),
  mkItem("vendor_4","Bread Roll (2 pcs)","Snacks",45,"🍞",10),
  mkItem("vendor_4","Poha","Snacks",40,"🍲",8,true),

  mkItem("vendor_4","Green Salad","Salads",45,"🥗",5),
  mkItem("vendor_4","Kachumber Salad","Salads",40,"🥗",5),
  mkItem("vendor_4","Sprouted Chana Salad","Salads",55,"🌱",5,true),

  mkItem("vendor_4","Egg Bhurji","Special Items",65,"🍳",8,true),
  mkItem("vendor_4","Egg Toast","Special Items",50,"🍳",8),
  mkItem("vendor_4","Masala Omelette","Special Items",60,"🍳",8,true),
  mkItem("vendor_4","Bread Omelette","Special Items",55,"🍳",8),
  mkItem("vendor_4","Scrambled Egg Toast","Special Items",60,"🍳",8),

  mkItem("vendor_4","Masala Chai","Hot Beverages",20,"☕",5,true),
  mkItem("vendor_4","Ginger Chai","Hot Beverages",25,"☕",5),
  mkItem("vendor_4","Green Tea","Hot Beverages",30,"🍵",5,true),
  mkItem("vendor_4","Filter Coffee","Hot Beverages",30,"☕",5,true),
  mkItem("vendor_4","Black Coffee","Hot Beverages",25,"☕",5),
];

// ─── Helper: get popular items across all vendors ──────────────
function getPopularItems(limit = 8) {
  return [...MENU_ITEMS]
    .sort((a, b) => b.orderCount - a.orderCount)
    .slice(0, limit);
}

// ─── Helper: get items by vendor and category ──────────────────
function getMenuByCategory(vendorId) {
  const items = MENU_ITEMS.filter(i => i.vendorId === vendorId);
  return items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});
}

// ─── Time slot generator ───────────────────────────────────────
function generateTimeSlots() {
  const slots = [];
  const now = new Date();
  const start = new Date(now);
  // round up to next 30-min slot
  start.setMinutes(start.getMinutes() < 30 ? 30 : 60, 0, 0);

  const end = new Date(now);
  end.setHours(21, 0, 0, 0);

  while (start <= end) {
    const h = start.getHours(), m = start.getMinutes();
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
    slots.push(`${h12}:${String(m).padStart(2,"0")} ${ampm}`);
    start.setMinutes(start.getMinutes() + 30);
  }
  return slots;
}

// ─── Seed demo admin accounts ──────────────────────────────────
// These are only used in localStorage (demo) mode.
// In Firebase mode, create these in Firebase Auth Console.
const DEMO_ADMINS = [
  { uid: "admin_vendor_1", email: "fanos@campusbites.in",   password: "password123", vendorId: "vendor_1", name: "Fano's Admin",   role: "admin" },
  { uid: "admin_vendor_2", email: "kelvin@campusbites.in",  password: "password123", vendorId: "vendor_2", name: "Kelvin Admin",   role: "admin" },
  { uid: "admin_vendor_3", email: "lassi@campusbites.in",   password: "password123", vendorId: "vendor_3", name: "Lassi Admin",    role: "admin" },
  { uid: "admin_vendor_4", email: "chatspot@campusbites.in",password: "password123", vendorId: "vendor_4", name: "Chat Spot Admin",role: "admin" },
];

// Seed admins into localStorage on first load (demo mode only)
function seedDemoData() {
  if (USE_FIREBASE) return;
  if (!localStorage.getItem("cb_seeded")) {
    const allUsers = JSON.parse(localStorage.getItem("cb_all_users") || "[]");
    DEMO_ADMINS.forEach(admin => {
      if (!allUsers.find(u => u.uid === admin.uid)) {
        allUsers.push(admin);
        localStorage.setItem(`cb_user_${admin.uid}`, JSON.stringify({
          uid: admin.uid, email: admin.email, name: admin.name,
          role: admin.role, vendorId: admin.vendorId,
          coins: 0, coinHistory: [], createdAt: new Date().toISOString()
        }));
      }
    });
    localStorage.setItem("cb_all_users", JSON.stringify(allUsers));
    localStorage.setItem("cb_seeded", "true");
    console.log("[CampusBites] Demo data seeded ✓");
  }
}

document.addEventListener("DOMContentLoaded", seedDemoData);

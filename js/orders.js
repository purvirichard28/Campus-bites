// ============================================================
//  CampusBites — js/orders.js
//  Order processor, tracking pipeline, and auto-cancel timer
// ============================================================

window.processCheckout = async () => {
  const btn = document.getElementById("checkout-btn");
  if (btn.disabled) return;

  const session = getSession();
  if (!session) return showToast("Session expired, please login.", "error");

  if (!window._selectedSlot) {
    return showToast("Please select a pickup time slot.", "error");
  }

  if (Cart.items.length === 0) {
    return showToast("Your cart is empty. Add items before ordering.", "error");
  }

  const vendorId = Cart.vendorId;
  const vendorInfo = await DB.getVendor(vendorId);

  if (!vendorInfo || !vendorInfo.isOpen) {
    return showToast("This vendor is currently closed. Please try again later.", "error");
  }

  // Check item availability
  const currentMenuItems = await DB.getMenuItems(vendorId);
  const allAvailable = Cart.items.every(cartItem => {
    const freshItem = currentMenuItems.find(m => m.id === cartItem.id);
    return freshItem && freshItem.available;
  });
  if (!allAvailable) {
    return showToast("Some items in your cart are no longer available.", "error");
  }

  // Check duplicate tracking
  const userOrders = await DB.getUserOrders(session.userId);
  const activeDuplicate = userOrders.find(o => 
    o.vendorId === vendorId && 
    ["pending", "accepted", "preparing", "ready"].includes(o.status)
  );
  if (activeDuplicate) {
    return showToast("You already have an active order with this vendor.", "error");
  }

  const total = Cart.getTotal();
  const method = window._selectedPayMethod;
  const user = await DB.getUser(session.userId);

  btn.disabled = true;
  btn.innerHTML = `<span class="loader-spinner" style="width:20px;height:20px;border-width:2px;display:inline-block"></span> Placed Order...`;

  try {
    // 1. Process Payment
    let payResult;
    try {
      payResult = await Payment.processPayment(total, method, user);
    } catch (payErr) {
      btn.disabled = false;
      btn.innerHTML = `Place Order • ₹${total}`;
      return showToast(payErr.message, "error");
    }

    // 2. Create Order Object
    const orderId = generateOrderId();
    const token = generatePickupToken();
    const items = [...Cart.items]; // clone

    const order = {
      orderId,
      userId: user.uid,
      vendorId: vendorId,
      vendorName: Cart.vendorName,
      vendorEmoji: vendorInfo?.emoji || "🏪",
      items: items.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, emoji: i.emoji })),
      status: "pending", // Flow: pending -> accepted -> preparing -> ready -> pickedUp (or cancelled)
      timeSlot: window._selectedSlot,
      totalAmount: total,
      paymentStatus: "paid",
      paymentMethod: method,
      paymentRef: payResult.ref,
      pickupToken: token,
      invoiceUrl: null,
      invoiceGeneratedAt: null,
      queueNumber: await QueueManager.assignQueueNumber(vendorId),
      autoCancelAt: new Date(Date.now() + AUTO_CANCEL_MS).toISOString(),
      createdAt: new Date().toISOString(),
      statusHistory: [
        { status: "pending", time: new Date().toISOString(), by: "student" }
      ]
    };

    // 3. Save Order
    await DB.createOrder(order);

    // 4. Notifications
    await DB.addNotification({
      userId: user.uid,
      type: "success",
      icon: "📦",
      message: `Your order ${orderId} has been placed successfully! Wait for vendor acceptance.`,
      read: false,
      relatedOrderId: orderId,
      createdAt: order.createdAt
    });

    showToast("Order placed successfully!", "success");

    // 5. Clear Cart & Close Panel
    Cart.clear();
    Cart.closePanel();

    // 6. Start tracking view
    STUDENT_APP.navigate("orders");

  } catch (err) {
    console.error(err);
    showToast("Failed to place order. Please try again.", "error");
    btn.disabled = false;
    btn.innerHTML = `Place Order • ₹${total}`;
  }
};

// ─── Order Render & Pipeline Helpers ──────────────────────────
const OrderPipeline = {
  renderActiveTracker(order) {
    if (!order) return "";
    
    const steps = ["pending", "accepted", "preparing", "ready", "pickedUp"];
    const labels = { pending: "Sent", accepted: "Accepted", preparing: "Cooking", ready: "Ready!", pickedUp: "Done" };
    const icons = { pending: "📨", accepted: "✅", preparing: "👨‍🍳", ready: "🛍️", pickedUp: "🎉" };
    
    // If cancelled, render specific error state
    if (order.status === "cancelled") {
      return `
        <div class="active-order-banner" style="background:#FEF2F2; color:#7F1D1D">
          <div class="active-order-header">
            <div>
              <div class="active-order-id">${order.orderId}</div>
              <div class="active-order-vendor">From: ${order.vendorName}</div>
            </div>
            <div class="badge badge-error">Cancelled & Refunded</div>
          </div>
          <p style="margin-top:10px; font-size:14px">This order was cancelled and refunded.</p>
        </div>
      `;
    }

    const currentIdx = steps.indexOf(order.status);
    
    let html = `
      <div class="active-order-banner">
        <div class="active-order-header">
          <div>
            <div class="active-order-id">${order.orderId}</div>
            <div class="active-order-vendor">${order.vendorEmoji} ${order.vendorName}</div>
          </div>
          ${order.status === 'pending' ? `
            <div class="countdown-badge outline">
              ⏱ Auto-cancel in: <span class="auto-cancel-timer" data-time="${order.autoCancelAt}"></span>
            </div>
          ` : order.status === 'ready' ? `
            <div class="badge badge-success" style="font-size:14px; padding:6px 12px">Your food is ready!</div>
          ` : `
            <div class="countdown-badge">Slot: ${order.timeSlot}</div>
          `}
        </div>

        <div class="order-progress">
          ${steps.map((st, i) => {
            const isDone = i < currentIdx;
            const isActive = i === currentIdx;
            const cls = isActive ? "active" : isDone ? "done" : "";
            const timeObj = order.statusHistory.find(h => h.status === st);
            const timeLabel = timeObj ? new Date(timeObj.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "";
            
            return `
              <div class="progress-step ${cls}">
                <div class="step-dot">${isDone ? "✓" : isActive ? icons[st] : ""}</div>
                <div class="step-label">${labels[st]}</div>
                <div class="step-time">${timeLabel}</div>
              </div>
            `;
          }).join("")}
        </div>

        ${order.status === 'ready' ? `
          <div class="pickup-token-box animate-slideUp" style="margin-top:20px; background:var(--white); color:var(--text-dark)">
            <div class="token-label" style="color:var(--text-muted)">Your 6-Digit Pickup Token</div>
            <div class="token-value">${order.pickupToken}</div>
            <div class="token-instruction">Show this token at the counter to collect your order.</div>
            <button class="btn btn-success btn-full btn-lg mt-4" onclick="OrderPipeline.markPickedUp('${order.id}')">I've Collected My Order</button>
          </div>
        ` : ''}
        
        ${(order.status === 'pending' || order.status === 'accepted') ? `
          <button class="btn btn-outline mt-4" style="color:#fff; border-color:rgba(255,255,255,0.3)" onclick="OrderPipeline.cancelOrder('${order.id}', '${order.status}')">Cancel Order</button>
        ` : ''}
      </div>
    `;

    return html;
  },

  async markPickedUp(orderId) {
    const order = await DB.getOrder(orderId);
    if (!order) return;

    // Confetti effect
    showToast("Enjoy your meal! 🎉", "success");

    // Generate Invoice PDF
    if (typeof InvoiceGenerator !== "undefined") {
      await InvoiceGenerator.generateForOrder(order);
    }

    await this.updateStatus(orderId, "pickedUp", "student");
  },

  async cancelOrder(orderId, currentStatus) {
    const refundInfo = getRefundInfo(currentStatus);
    const order = await DB.getOrder(orderId);
    
    const confirmMsg = `Are you sure? You will receive a ${refundInfo.label} (${formatCurrency(order.totalAmount * (refundInfo.pct/100))}).`;
    if (!confirm(confirmMsg)) return;

    // Refund logic (simulated by just showing toast if no real gateway is used)
    const refundAmount = Math.floor(order.totalAmount * (refundInfo.pct/100));
    if (refundAmount > 0) {
      showToast(`Refund of ₹${refundAmount} initiated ✅`, "success");
    }

    await this.updateStatus(orderId, "cancelled", "student");
    STUDENT_APP.renderPage();
  },

  async updateStatus(orderId, newStatus, actor) {
    const order = await DB.getOrder(orderId);
    order.status = newStatus;
    order.statusHistory.push({ status: newStatus, time: new Date().toISOString(), by: actor });
    
    if (newStatus === "cancelled" || newStatus === "pickedUp") {
      QueueManager.removeFromQueue(order.vendorId, orderId);
    }
    
    await DB.updateOrder(orderId, { status: order.status, statusHistory: order.statusHistory });
  }
};

// ─── Auto Cancel Timer Logic ────────────────────────────────────
// Sweeps pending orders and auto-cancels if 10 mins passed without acceptance.
setInterval(async () => {
  if (window.location.pathname.includes("student.html")) {
    // Only student app needs to run this timer visual update
    const timers = document.querySelectorAll(".auto-cancel-timer");
    timers.forEach(async el => {
      const ms = new Date(el.dataset.time).getTime() - Date.now();
      if (ms <= 0) {
        el.textContent = "00:00 (Auto-cancelling...)";
        // Actually execute cancel if not done
        const orderId = el.closest(".active-order-banner").querySelector(".active-order-id").textContent;
        const o = await DB.getOrder(orderId);
        if (o && o.status === "pending") {
          await OrderPipeline.updateStatus(orderId, "cancelled", "system");
          
          await DB.addNotification({
            userId: o.userId, icon: "❌",
            message: `Order ${o.orderId} was auto-cancelled as the vendor didn't respond. Full refund issued.`,
            read: false, createdAt: new Date().toISOString()
          });

          STUDENT_APP.renderPage();
        }
      } else {
        const m = Math.floor(ms/60000);
        const s = Math.floor((ms%60000)/1000);
        el.textContent = `${m}:${String(s).padStart(2,'0')}`;
        if (m < 2) el.parentElement.classList.add("danger");
      }
    });
  }
}, 1000);

// ============================================================
//  CampusBites — js/payment.js
//  Razorpay standard checkout integration + Simulated flow
// ============================================================

const Payment = {
  // Returns a Promise that resolves if payment is successful, rejects if failed/cancelled
  async processPayment(amount, method, coinsUsed = 0, userData = null) {

    // Simulate Coin Payment
    if (method === "coins") {
      return this._processCoinPayment(amount, coinsUsed, userData);
    }

    // Simulate Real Gateway (If Razorpay not set up or running locally)
    if (!RAZORPAY_KEY_ID || RAZORPAY_KEY_ID.includes("YOUR_KEY")) {
      return this._simulateGateway(amount, method);
    }

    // Try Razorpay standard checkout
    return this._processRazorpay(amount, userData);
  },

  async _processCoinPayment(amount, coinsUsed, userData) {
    return new Promise((resolve, reject) => {
      // Must have enough coins
      if (userData.coins < amount) {
        return reject(new Error("Insufficient coins for this purchase."));
      }

      // Simulate network delay
      setTimeout(async () => {
        // Deduct coins locally
        userData.coins -= amount;
        userData.coinHistory.unshift({
          amount: -amount,
          desc: "Payment for order",
          date: new Date().toISOString()
        });
        await DB.setUser(userData.uid, userData);

        resolve({ success: true, method: "coins", ref: "COIN-" + Date.now() });
      }, 1500);
    });
  },


  async _simulateGateway(amount, method) {
    return new Promise((resolve, reject) => {
      const modalHtml = `
        <div style="text-align:center; padding:20px">
           <div style="font-size:40px; margin-bottom:10px">💳</div>
           <h3 style="margin-bottom:10px">Secure Payment Gateway</h3>
           <p style="font-size:32px; font-weight:800; color:var(--text-dark)">₹${amount}</p>
           <p style="color:var(--text-muted); font-size:14px; margin-bottom:24px">This is a simulation since no API key was provided.</p>
           <button id="sim-pay-btn" class="btn btn-success btn-full btn-lg">Approve Payment (Demo)</button>
           <button id="sim-cancel-btn" class="btn btn-ghost btn-full mt-2" style="color:var(--error)">Cancel Transaction</button>
        </div>
      `;

      const modalId = "gateway-modal";
      const oldModal = document.getElementById(modalId);
      if (oldModal) oldModal.remove();

      // Inject Modal
      document.body.insertAdjacentHTML('beforeend', createModalHTML(modalId, "Demo Payment", modalHtml));
      openModal(modalId);

      document.getElementById("sim-pay-btn").onclick = () => {
        document.getElementById("sim-pay-btn").innerHTML = "Processing...";
        setTimeout(() => {
          closeModal(modalId);
          resolve({ success: true, method: method, ref: "SIM-" + generateId("PAY") });
        }, 1500);
      };

      document.getElementById("sim-cancel-btn").onclick = () => {
        closeModal(modalId);
        reject(new Error("Payment cancelled by user."));
      };
    });
  },

  async _processRazorpay(amount, userData) {
    return new Promise(async (resolve, reject) => {
      try {
        await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      } catch (err) {
        return reject(new Error("Failed to load Razorpay SDK"));
      }

      const options = {
        key: RAZORPAY_KEY_ID, // Enter the Key ID generated from Razorpay Dashboard
        amount: Math.round(amount * 100), // Amount is in currency subunits (paise)
        currency: "INR",
        name: "CampusBites",
        description: "Food Order Payment",
        image: "https://via.placeholder.com/150/0B3C6D/FFFFFF/?text=CB", // Fallback logo
        handler: function (response) {
          // Success
          resolve({
            success: true,
            method: "razorpay",
            ref: response.razorpay_payment_id
          });
        },
        prefill: {
          name: userData ? userData.name : "Campus Student",
          email: userData ? userData.email : "",
          contact: userData ? userData.phone : ""
        },
        theme: {
          color: "#0B3C6D"
        },
        config: {
          display: {
            blocks: {
              upi: {
                name: "Pay via UPI",
                instruments: [
                  { method: "upi" }
                ]
              },
              other: {
                name: "Other Payment Modes",
                instruments: [
                  { method: "card" },
                  { method: "netbanking" },
                  { method: "wallet" },
                  { method: "paylater" }
                ]
              }
            },
            sequence: ["block.upi", "block.other"],
            preferences: {
              show_default_blocks: false
            }
          }
        },
        modal: {
          ondismiss: function () {
            reject(new Error("Payment cancelled by user"));
          }
        }
      };

      try {
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (response) {
          reject(new Error(response.error.description || "Payment failed"));
        });
        rzp.open();
      } catch (e) {
        reject(e);
      }
    });
  }
};

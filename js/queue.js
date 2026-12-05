// ============================================================
//  CampusBites — js/queue.js
//  Queue number assignment, position calculation, polling
// ============================================================

const QueueManager = {
  // Returns the next queue number for a vendor
  async assignQueueNumber(vendorId) {
    const orders = await DB.getVendorOrders(vendorId);
    // Count active orders (pending, accepted, preparing)
    const active = orders.filter(o => 
      o.status === "pending" || 
      o.status === "accepted" || 
      o.status === "preparing"
    );
    return active.length + 1;
  },

  // Used by the student app to see their live queue position
  async getQueuePosition(vendorId, orderId) {
    const orders = await DB.getVendorOrders(vendorId);
    
    // We only care about orders placed before this one that are still active
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return 0;
    
    // Sort ascending by creation time
    const active = orders.filter(o => 
      (o.status === "pending" || o.status === "accepted" || o.status === "preparing") &&
      new Date(o.createdAt).getTime() <= new Date(targetOrder.createdAt).getTime()
    ).sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));

    const pos = active.findIndex(o => o.id === orderId) + 1;
    return pos;
  },

  async getWaitTimeStr(vendorId, queuePos) {
    const minWait = 2; // base offset
    if (queuePos <= 1) return `Next!`;
    const v = await DB.getVendor(vendorId);
    // Rough estimate: queue pos * avg prep time (min) / 2 parallel tracking
    const est = Math.ceil((queuePos * (v.prepTimeMin || 10)) / 2) + minWait;
    return `~${est} min wait`;
  },

  // Called when order completes to trigger potential 'next' notifications
  async removeFromQueue(vendorId, orderId) {
    // In a real backend, this would trigger an event. On local, we poll in the UI.
    return true;
  }
};

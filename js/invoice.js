// ============================================================
//  CampusBites — js/invoice.js
//  Client-side PDF invoice generation using jsPDF
// ============================================================

const InvoiceGenerator = {
  // Requires jsPDF loaded via CDN
  async generateForOrder(order) {
    if (!order) return;
    
    // In local storage mode, we generate on the fly when requested,
    // but we can "mark" it as generated so the student sees the button.
    if (!order.invoiceGeneratedAt) {
      await DB.updateOrder(order.id, { invoiceGeneratedAt: new Date().toISOString() });
    }
    
    // Optionally create a fake URL or build the real PDF if called explicitly
    return "local://pdf/" + order.orderId;
  },

  async downloadPDF(orderId) {
    const order = await DB.getOrder(orderId);
    if (!order) return showToast("Order not found", "error");
    
    const user = await DB.getUser(order.userId);
    
    try {
      if (typeof window.jspdf === "undefined" && typeof window.jsPDF === "undefined") {
        showToast("Loading PDF generator...", "info");
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js");
      }

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      
      const pageWidth = doc.internal.pageSize.getWidth();
      
      // Brand Header
      doc.setFillColor(11, 60, 109); // Primary Blue
      doc.rect(0, 0, pageWidth, 40, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont("helvetica", "bold");
      doc.text("CampusBites", 14, 25);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Amity University", pageWidth - 14, 25, { align: "right" });
      
      // Invoice Details
      doc.setTextColor(40, 40, 40);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("Tax Invoice", 14, 55);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const invId = generateInvoiceId(order.orderId);
      doc.text(`Invoice No: ${invId}`, 14, 65);
      doc.text(`Order Id: ${order.orderId}`, 14, 71);
      doc.text(`Date: ${formatDateTime(order.createdAt)}`, 14, 77);
      
      // Vendor Info
      doc.setFont("helvetica", "bold");
      doc.text("Vendor:", pageWidth - 14, 65, { align: "right" });
      doc.setFont("helvetica", "normal");
      doc.text(order.vendorName, pageWidth - 14, 71, { align: "right" });
      
      // Customer Info
      doc.setDrawColor(200, 200, 200);
      doc.line(14, 85, pageWidth - 14, 85);
      
      doc.setFont("helvetica", "bold");
      doc.text("Billed To:", 14, 95);
      doc.setFont("helvetica", "normal");
      doc.text(user?.name || "Student", 14, 102);
      if(user?.email) doc.text(user.email, 14, 108);
      
      // Table
      const tableData = order.items.map((item, index) => [
        index + 1,
        item.name,
        `Rs. ${item.price}`,
        item.qty,
        `Rs. ${item.price * item.qty}`
      ]);
      
      doc.autoTable({
        startY: 120,
        head: [['#', 'Item Description', 'Unit Price', 'Qty', 'Amount']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [11, 60, 109] },
        styles: { fontSize: 10, cellPadding: 5 }
      });
      
      const finalY = doc.lastAutoTable.finalY + 15;
      
      // Totals
      doc.setFontSize(11);
      doc.text("Subtotal:", pageWidth - 50, finalY);
      doc.text(`Rs. ${order.totalAmount}`, pageWidth - 14, finalY, { align: "right" });
      
      doc.setFont("helvetica", "bold");
      doc.text("Total Amount:", pageWidth - 50, finalY + 8);
      doc.text(`Rs. ${order.totalAmount}`, pageWidth - 14, finalY + 8, { align: "right" });
      
      // Payment Status
      doc.setFont("helvetica", "normal");
      doc.text(`Paid via ${order.paymentMethod === 'coins' ? 'Campus Coins' : 'Razorpay/UPI'}`, 14, finalY + 8);
      
      if (order.coinsEarned > 0) {
        doc.setTextColor(217, 119, 6); // warning color for coins
        doc.text(`Reward Coins Earned: +${order.coinsEarned}`, 14, finalY + 16);
      }
      
      // Token & Footer
      if (order.status === 'pickedUp' || order.status === 'ready') {
        doc.setTextColor(5, 150, 105);
        doc.setFontSize(12);
        doc.text(`Pickup Token Verified: #${order.pickupToken}`, 14, finalY + 40);
      }
      
      doc.setTextColor(150, 150, 150);
      doc.setFontSize(9);
      doc.text("Thank you for using CampusBites!", pageWidth / 2, doc.internal.pageSize.getHeight() - 20, { align: "center" });

      // Download
      doc.save(`${invId}.pdf`);
      showToast("Invoice downloaded successfully", "success");
      
    } catch (e) {
      console.error(e);
      showToast("Failed to generate PDF.", "error");
    }
  }
};

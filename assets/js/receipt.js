(function () {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderReceipt(containerEl, trx, product) {
    if (!containerEl || !trx) return;

    const outlet = window.PPOB_CONFIG.outlet;
    const fmt = window.PPOBCatalog.formatRupiah;
    const catLabel =
      window.PPOBCatalog.CATEGORY_LABELS[trx.category] || trx.category || "Pembayaran PPOB";
    const createdDate = new Date(trx.created_at || Date.now()).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short"
    });

    const snBlock = trx.sn_atau_token
      ? `
        <div style="margin:10px 0;padding:8px;border:1px dashed #111;background:#f9fafb;text-align:center;">
          <div style="font-size:11px;color:#555;">TOKEN / SERIAL NUMBER (SN)</div>
          <div style="font-size:14px;font-weight:700;letter-spacing:1px;word-break:break-all;margin-top:2px;">
            ${escapeHtml(trx.sn_atau_token)}
          </div>
        </div>
      `
      : "";

    containerEl.innerHTML = `
      <div id="receipt-paper" style="width:100%;max-width:340px;margin:0 auto;padding:14px;background:#fff;color:#111;border:1px solid #d1d5db;font-family:monospace;font-size:12px;line-height:1.45;">
        <div style="text-align:center;border-bottom:1px dashed #333;padding-bottom:8px;margin-bottom:8px;">
          <div style="font-size:14px;font-weight:700;">${escapeHtml(outlet.name)}</div>
          <div style="font-size:11px;">${escapeHtml(outlet.address)}</div>
          <div style="font-size:11px;">WA/Telp: ${escapeHtml(outlet.phone)}</div>
        </div>

        <div style="display:flex;justify-content:space-between;">
          <span>No. Nota</span>
          <strong>${escapeHtml(trx.receipt_number || trx.ref_id)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span>Ref ID</span>
          <span>${escapeHtml(trx.ref_id)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span>Tanggal</span>
          <span>${escapeHtml(createdDate)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span>Status</span>
          <strong>${escapeHtml(String(trx.status_transaksi || "").toUpperCase())} (${escapeHtml(trx.status_bayar || "lunas")})</strong>
        </div>

        <hr style="border:none;border-top:1px dashed #333;margin:8px 0;" />

        <div><strong>Kategori:</strong> ${escapeHtml(catLabel)}</div>
        <div><strong>Produk:</strong> ${escapeHtml(product?.product_name || trx.product_id)}</div>
        <div><strong>No. Tujuan / ID:</strong> <strong>${escapeHtml(trx.target_number)}</strong></div>
        ${
          trx.customer_label
            ? `<div><strong>Pelanggan:</strong> ${escapeHtml(trx.customer_label)}</div>`
            : ""
        }

        ${snBlock}

        <hr style="border:none;border-top:1px dashed #333;margin:8px 0;" />

        <div style="display:flex;justify-content:space-between;">
          <span>Nominal / Tagihan</span>
          <span>${fmt(trx.harga_modal)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span>Biaya Admin</span>
          <span>${fmt(trx.biaya_admin_toko)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-top:4px;padding-top:4px;border-top:1px solid #111;">
          <span>TOTAL BAYAR</span>
          <span>${fmt(trx.total_bayar)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:4px;">
          <span>Metode Bayar</span>
          <span>${escapeHtml((trx.metode_bayar || "tunai").toUpperCase())}</span>
        </div>

        <div style="text-align:center;border-top:1px dashed #333;margin-top:10px;padding-top:8px;font-size:11px;">
          Terima kasih telah bertransaksi di<br/>
          <strong>${escapeHtml(outlet.name)}</strong>
        </div>
      </div>
    `;
  }

  function printReceipt() {
    const paperEl = document.getElementById("receipt-paper");
    if (!paperEl) return;
    const printWin = window.open("", "_blank", "width=420,height=640");
    if (!printWin) {
      window.print();
      return;
    }
    printWin.document.write(`
      <html>
        <head><title>Struk Toko Najma Komputer</title></head>
        <body style="margin:0;padding:12px;display:flex;justify-content:center;">
          ${paperEl.outerHTML}
          <script>window.onload = function(){ window.print(); window.close(); };<\/script>
        </body>
      </html>
    `);
    printWin.document.close();
  }

  async function downloadReceiptImage(fileName = "struk-najma.png") {
    const paperEl = document.getElementById("receipt-paper");
    if (!paperEl || typeof window.html2canvas !== "function") {
      alert("Komponen unduh gambar belum siap.");
      return;
    }
    const canvas = await window.html2canvas(paperEl, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true
    });
    const link = document.createElement("a");
    link.download = fileName;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  window.PPOBReceipt = {
    renderReceipt,
    printReceipt,
    downloadReceiptImage
  };
})();

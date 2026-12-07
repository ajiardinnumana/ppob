(function () {
  let isSubmitting = false;
  let activeRefId = null;

  function generateRefId() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `NJM-${y}${m}${d}-${rand}`;
  }

  function ensureRefId() {
    if (!activeRefId) {
      activeRefId = generateRefId();
    }
    return activeRefId;
  }

  function resetRefId() {
    activeRefId = generateRefId();
    return activeRefId;
  }

  async function callFunction(functionName, payload) {
    const cfg = window.PPOB_CONFIG;
    const res = await fetch(`${cfg.functionsBaseUrl}/${functionName}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        apikey: cfg.supabaseAnonKey
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Gagal memanggil fungsi ${functionName}.`);
    }
    return data;
  }

  async function inquiryBill(productId, targetNumber) {
    return await callFunction("ppob-inquiry", {
      product_id: productId,
      target_number: String(targetNumber).trim()
    });
  }

  async function submitPayment(payload) {
    if (isSubmitting) {
      return { duplicate: true, message: "Transaksi sedang diproses, mohon tunggu." };
    }

    isSubmitting = true;
    try {
      const refId = payload.ref_id || ensureRefId();
      const result = await callFunction("ppob-pay", {
        ...payload,
        ref_id: refId,
        target_number: String(payload.target_number).trim()
      });

      // Buat ref_id baru untuk transaksi berikutnya setelah berhasil diproses
      resetRefId();
      return result;
    } finally {
      isSubmitting = false;
    }
  }

  async function fetchRecentTransactions(limit = 25) {
    const cfg = window.PPOB_CONFIG;
    const url = `${cfg.supabaseUrl}/rest/v1/ppob_transactions?order=created_at.desc&limit=${limit}`;
    const res = await fetch(url, {
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`
      }
    });
    if (!res.ok) {
      throw new Error("Gagal memuat riwayat transaksi dari Supabase.");
    }
    return await res.json();
  }

  window.PPOBTx = {
    generateRefId,
    ensureRefId,
    resetRefId,
    inquiryBill,
    submitPayment,
    fetchRecentTransactions,
    getSubmittingState: () => isSubmitting
  };
})();

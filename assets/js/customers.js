(function () {
  let customersCache = [];

  function cleanPhoneOrId(val) {
    return String(val ?? "").replace(/\s+/g, "").trim();
  }

  function getTargetNumberForCategory(customer, category) {
    if (!customer) return "";
    if (category === "token_pln" || category === "tagihan_pln") {
      return cleanPhoneOrId(customer.id_pelanggan_pln);
    }
    if (category === "tagihan_indihome") {
      return cleanPhoneOrId(customer.no_indihome);
    }
    // pulsa_reguler, paket_internet, paket_telepon
    return cleanPhoneOrId(customer.no_hp_tsel);
  }

  async function loadCustomers() {
    const cfg = window.PPOB_CONFIG;
    if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) {
      return customersCache;
    }

    const url = `${cfg.supabaseUrl}/rest/v1/ppob_customers?order=nama_pelanggan.asc`;
    const res = await fetch(url, {
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`
      }
    });

    if (!res.ok) {
      throw new Error("Gagal memuat data pelanggan tersimpan dari Supabase.");
    }

    const rows = await res.json();
    customersCache = Array.isArray(rows) ? rows : [];
    return customersCache;
  }

  function searchCustomers(keyword = "", category = "") {
    const q = String(keyword || "").toLowerCase().trim();
    return customersCache.filter((c) => {
      const nama = String(c.nama_pelanggan || "").toLowerCase();
      const tsel = String(c.no_hp_tsel || "").toLowerCase();
      const pln = String(c.id_pelanggan_pln || "").toLowerCase();
      const ih = String(c.no_indihome || "").toLowerCase();

      const matchKeyword =
        !q || nama.includes(q) || tsel.includes(q) || pln.includes(q) || ih.includes(q);

      if (!matchKeyword) return false;
      if (!category) return true;

      return Boolean(getTargetNumberForCategory(c, category));
    });
  }

  function getCustomerById(customerId) {
    return customersCache.find((c) => String(c.id) === String(customerId)) || null;
  }

  async function saveOrUpdateCustomer(input) {
    const cfg = window.PPOB_CONFIG;
    const nama = String(input.nama_pelanggan || "").trim();
    if (!nama) {
      throw new Error("Nama pelanggan wajib diisi.");
    }

    const payload = {
      nama_pelanggan: nama,
      no_wa: cleanPhoneOrId(input.no_wa) || null,
      no_hp_tsel: cleanPhoneOrId(input.no_hp_tsel) || null,
      id_pelanggan_pln: cleanPhoneOrId(input.id_pelanggan_pln) || null,
      no_indihome: cleanPhoneOrId(input.no_indihome) || null,
      catatan: input.catatan ? String(input.catatan).trim() : null,
      updated_at: new Date().toISOString()
    };

    const headers = {
      "Content-Type": "application/json",
      apikey: cfg.supabaseAnonKey,
      Authorization: `Bearer ${cfg.supabaseAnonKey}`,
      Prefer: "return=representation"
    };

    let res;
    if (input.id) {
      res = await fetch(
        `${cfg.supabaseUrl}/rest/v1/ppob_customers?id=eq.${encodeURIComponent(input.id)}`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify(payload)
        }
      );
    } else {
      res = await fetch(`${cfg.supabaseUrl}/rest/v1/ppob_customers`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || "Gagal menyimpan data pelanggan.");
    }

    const savedRows = await res.json();
    const saved = Array.isArray(savedRows) ? savedRows[0] : savedRows;
    await loadCustomers();
    return saved;
  }

  // Membantu mengisi nomor tujuan otomatis ke input kasir saat pelanggan dipilih
  function applyCustomerToCashier(customer, category, targetInputEl, labelInputEl) {
    if (!customer) return "";
    const targetVal = getTargetNumberForCategory(customer, category);
    if (targetInputEl && targetVal) {
      targetInputEl.value = targetVal;
    }
    if (labelInputEl) {
      labelInputEl.value = customer.nama_pelanggan || "";
    }
    return targetVal;
  }

  // Helper cepat untuk menyimpan nomor dari transaksi aktif langsung ke direktori pelanggan
  async function quickSaveFromTransaction({ nama_pelanggan, category, target_number, no_wa = null }) {
    const cleanTarget = cleanPhoneOrId(target_number);
    const cleanName = String(nama_pelanggan || "").trim();
    if (!cleanName || !cleanTarget) {
      throw new Error("Nama pelanggan dan nomor tujuan wajib diisi untuk disimpan.");
    }

    const existing = customersCache.find(
      (c) =>
        String(c.nama_pelanggan || "").toLowerCase() === cleanName.toLowerCase() ||
        c.no_hp_tsel === cleanTarget ||
        c.id_pelanggan_pln === cleanTarget ||
        c.no_indihome === cleanTarget
    );

    const isPln = category === "token_pln" || category === "tagihan_pln";
    const isIndihome = category === "tagihan_indihome";

    return await saveOrUpdateCustomer({
      id: existing?.id || null,
      nama_pelanggan: existing?.nama_pelanggan || cleanName,
      no_wa: no_wa || existing?.no_wa || (!isPln && !isIndihome ? cleanTarget : null),
      no_hp_tsel: !isPln && !isIndihome ? cleanTarget : existing?.no_hp_tsel || null,
      id_pelanggan_pln: isPln ? cleanTarget : existing?.id_pelanggan_pln || null,
      no_indihome: isIndihome ? cleanTarget : existing?.no_indihome || null,
      catatan: existing?.catatan || null
    });
  }

  window.PPOBCustomers = {
    loadCustomers,
    searchCustomers,
    getCustomerById,
    getTargetNumberForCategory,
    saveOrUpdateCustomer,
    applyCustomerToCashier,
    quickSaveFromTransaction
  };
})();

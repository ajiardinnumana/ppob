(function () {
  const CATEGORY_LABELS = {
    pulsa_reguler: "Pulsa Reguler Telkomsel",
    paket_internet: "Paket Internet Telkomsel",
    paket_telepon: "Paket Telepon Telkomsel",
    token_pln: "Token Listrik PLN (Prabayar)",
    tagihan_pln: "Tagihan Listrik PLN (Pascabayar)",
    tagihan_indihome: "Tagihan IndiHome"
  };

  const FALLBACK_PRODUCTS = [
    { id: "local-tsel-10", sku_code: "TSEL10", category: "pulsa_reguler", provider: "Telkomsel", product_name: "Telkomsel 10.000", product_type: "prepaid", harga_modal: 10400, biaya_admin_provider: 0, markup_jual: 1600, is_active: true },
    { id: "local-tsel-20", sku_code: "TSEL20", category: "pulsa_reguler", provider: "Telkomsel", product_name: "Telkomsel 20.000", product_type: "prepaid", harga_modal: 20200, biaya_admin_provider: 0, markup_jual: 1800, is_active: true },
    { id: "local-tsel-50", sku_code: "TSEL50", category: "pulsa_reguler", provider: "Telkomsel", product_name: "Telkomsel 50.000", product_type: "prepaid", harga_modal: 49800, biaya_admin_provider: 0, markup_jual: 2200, is_active: true },
    { id: "local-data-10gb", sku_code: "TSEL_DATA_10GB_30H", category: "paket_internet", provider: "Telkomsel", product_name: "Internet Telkomsel 10GB (30 Hari)", product_type: "prepaid", harga_modal: 48000, biaya_admin_provider: 0, markup_jual: 3000, is_active: true },
    { id: "local-telp-100m", sku_code: "TSEL_TELP_100MNT_7H", category: "paket_telepon", provider: "Telkomsel", product_name: "Paket Telepon Telkomsel 100 Menit (7 Hari)", product_type: "prepaid", harga_modal: 18000, biaya_admin_provider: 0, markup_jual: 2000, is_active: true },
    { id: "local-pln-20", sku_code: "PLN_TOKEN_20", category: "token_pln", provider: "PLN", product_name: "Token Listrik PLN 20.000", product_type: "prepaid", harga_modal: 20250, biaya_admin_provider: 0, markup_jual: 2250, is_active: true },
    { id: "local-pln-50", sku_code: "PLN_TOKEN_50", category: "token_pln", provider: "PLN", product_name: "Token Listrik PLN 50.000", product_type: "prepaid", harga_modal: 50250, biaya_admin_provider: 0, markup_jual: 2250, is_active: true },
    { id: "local-pln-post", sku_code: "PLN_POSTPAID", category: "tagihan_pln", provider: "PLN", product_name: "Tagihan Listrik PLN Pascabayar", product_type: "postpaid", harga_modal: 0, biaya_admin_provider: 0, markup_jual: 2500, is_active: true },
    { id: "local-ih-post", sku_code: "INDIHOME_POSTPAID", category: "tagihan_indihome", provider: "IndiHome", product_name: "Tagihan Internet & TV IndiHome", product_type: "postpaid", harga_modal: 0, biaya_admin_provider: 0, markup_jual: 3000, is_active: true }
  ];

  let productsCache = [];

  function formatRupiah(amount) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(amount || 0));
  }

  async function loadProducts() {
    const cfg = window.PPOB_CONFIG;
    try {
      const url = `${cfg.supabaseUrl}/rest/v1/ppob_products?is_active=eq.true&order=category.asc,harga_modal.asc`;
      const res = await fetch(url, {
        headers: {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${cfg.supabaseAnonKey}`
        }
      });
      if (!res.ok) throw new Error("Gagal memuat katalog produk dari Supabase.");
      const rows = await res.json();
      productsCache = Array.isArray(rows) && rows.length > 0 ? rows : FALLBACK_PRODUCTS;
    } catch (_) {
      productsCache = FALLBACK_PRODUCTS;
    }
    return productsCache;
  }

  function getProductsByCategory(category) {
    return productsCache.filter((item) => item.category === category);
  }

  function getProductById(productId) {
    return productsCache.find((item) => String(item.id) === String(productId)) || null;
  }

  function calculatePricing(product, inquiryData, customAdminFee) {
    if (!product) {
      return { baseCost: 0, adminFee: 0, totalPay: 0, isPostpaid: false };
    }
    const isPostpaid = product.product_type === "postpaid";
    const baseCost = isPostpaid
      ? Number(inquiryData?.harga_modal ?? inquiryData?.nominal_tagihan ?? 0)
      : Number(product.harga_modal || 0) + Number(product.biaya_admin_provider || 0);

    const defaultAdmin =
      inquiryData?.biaya_admin_toko !== undefined && inquiryData?.biaya_admin_toko !== null
        ? Number(inquiryData.biaya_admin_toko)
        : Number(product.markup_jual || 0);

    const adminFee =
      customAdminFee !== undefined && customAdminFee !== null && customAdminFee !== ""
        ? Number(customAdminFee)
        : defaultAdmin;

    return {
      baseCost,
      adminFee,
      totalPay: baseCost + adminFee,
      isPostpaid
    };
  }

  window.PPOBCatalog = {
    CATEGORY_LABELS,
    formatRupiah,
    loadProducts,
    getProductsByCategory,
    getProductById,
    calculatePricing
  };
})();

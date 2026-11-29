/* ============================================================
   store.js — طبقة البيانات لموقع المحل
   كل شيء يُحفظ محلياً في المتصفح (localStorage)، ويمكن تصديره
   واستيراده كملف JSON كنسخة احتياطية دائمة. لا يحتاج أي سيرفر.
   شكل المنتج متوافق مع أصناف نظام الـ ERP (الاسم/الماركة/القسم/السعر/الباركود/الصورة)
   حتى يسهل ربط الموقع بالنظام لاحقاً.
   ============================================================ */
(function (global) {
  'use strict';

  const KEYS = {
    products: 'shop_products_v1',
    settings: 'shop_settings_v2',
    categories: 'shop_categories_v1',
  };

  // --- الأقسام الافتراضية (قسم "الأجهزة" أساسي) ---
  const DEFAULT_CATEGORIES = [
    'الأجهزة',
    'قطع غيار',
    'شاشات',
    'بطاريات',
    'إكسسوارات',
    'شواحن وكابلات',
    'سماعات',
  ];

  // --- إعدادات المحل (قابلة للتعديل من لوحة التحكم) ---
  const DEFAULT_SETTINGS = {
    shopName: 'خالد لصيانة وقطع غيار المحمول',
    tagline: 'صيانة • قطع غيار • موبايلات • إكسسوارات — أسعار الجملة والقطاعي',
    phone: '01141402490',
    whatsapp: '201141402490', // رقم واتساب بصيغة دولية بدون + أو أصفار بادئة
    address: 'العنوان هنا — عدّله من لوحة التحكم',
    currency: 'ج.م',
    logo: '', // صورة اختيارية (Data URL)
    about: 'محل متخصص في بيع الموبايلات وقطع الغيار والإكسسوارات بأفضل الأسعار وضمان حقيقي.',
  };

  // --- منتجات تجريبية للبداية (عدّلها أو امسحها من لوحة التحكم) ---
  const SEED_PRODUCTS = [
    // --- أجهزة حقيقية من المحل ---
    {
      id: 'd1', name: 'OPPO A3x', brand: 'OPPO', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: true,
      image: 'assets/img/dev-oppo-a3x.jpg',
      description: 'هاتف OPPO A3x الجديد بالضمان — متوفر أيضاً OPPO A3. بلون بنفسجي أنيق.',
    },
    {
      id: 'd2', name: 'Samsung Galaxy A17 (فضي)', brand: 'Samsung', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: true,
      image: 'assets/img/dev-samsung-a17-silver.jpg',
      description: 'Samsung Galaxy A17 جديد بضمان الوكيل — لون فضي. ضمان 12 شهر.',
    },
    {
      id: 'd3', name: 'Samsung Galaxy A17 (رمادي)', brand: 'Samsung', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: false,
      image: 'assets/img/dev-samsung-a17-gray.jpg',
      description: 'Samsung Galaxy A17 جديد بضمان الوكيل — لون رمادي. ضمان 12 شهر.',
    },
    {
      id: 'd4', name: 'OPPO A6 Pro 5G', brand: 'OPPO', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: true,
      image: 'assets/img/dev-oppo-a6pro.jpg',
      description: 'OPPO A6 Pro 5G الجديد بالضمان — لون وردي مميز.',
    },
    {
      id: 'd5', name: 'OPPO Reno15 F 5G', brand: 'OPPO', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: true,
      image: 'assets/img/dev-oppo-reno15f.jpg',
      description: 'OPPO Reno15 F 5G الجديد بالضمان — لون أزرق. أحدث إصدار.',
    },
    {
      id: 'd6', name: 'Infinix Smart 20', brand: 'Infinix', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: false,
      image: 'assets/img/dev-infinix-smart20.jpg',
      description: 'Infinix Smart 20 — تخزين 128 جيجا / رام 8 (4+4)، بطارية 5200، ضمان 24 شهر.',
    },
    {
      id: 'd7', name: 'Honor X6c', brand: 'Honor', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: false,
      image: 'assets/img/dev-honor-x6c.jpg',
      description: 'Honor X6c الجديد بالضمان — متوفر باللون الأسود والأخضر.',
    },
    {
      id: 'd8', name: 'OPPO Reno14 F 5G', brand: 'OPPO', category: 'الأجهزة',
      price: 0, oldPrice: 0, barcode: '', inStock: true, featured: false,
      image: 'assets/img/dev-oppo-reno14f.jpg',
      description: 'OPPO Reno14 F 5G الجديد بالضمان — لون أبيض لؤلؤي.',
    },
    {
      id: 'p1', name: 'شاشة Samsung A14 أصلية', brand: 'Samsung', category: 'شاشات',
      price: 1350, oldPrice: 1600, barcode: '', inStock: true, featured: true,
      image: 'assets/img/photo-screen.jpg', description: 'شاشة أصلية بديلة لموبايل سامسونج A14 مع ضمان التركيب.',
    },
    {
      id: 'p2', name: 'بطارية iPhone 11 تحمل عالي', brand: 'Apple', category: 'بطاريات',
      price: 850, oldPrice: 0, barcode: '', inStock: true, featured: true,
      image: 'assets/img/photo-battery.jpg', description: 'بطارية بديلة سعة أعلى مع صحة بطارية 100%.',
    },
    {
      id: 'p4', name: 'سماعة بلوتوث TWS', brand: 'Generic', category: 'سماعات',
      price: 320, oldPrice: 0, barcode: '', inStock: true, featured: false,
      image: 'assets/img/photo-earbuds.jpg', description: 'سماعة لاسلكية بجودة صوت نقية وبطارية تدوم طويلاً.',
    },
    {
      id: 'p5', name: 'شاحن سريع 25W Type-C', brand: 'Samsung', category: 'شواحن وكابلات',
      price: 240, oldPrice: 300, barcode: '', inStock: true, featured: false,
      image: 'assets/img/photo-charger.jpg', description: 'شاحن سريع أصلي يدعم الشحن السريع للأجهزة الحديثة.',
    },
    {
      id: 'p6', name: 'جراب حماية شفاف', brand: 'Generic', category: 'إكسسوارات',
      price: 60, oldPrice: 0, barcode: '', inStock: true, featured: false,
      image: 'assets/img/photo-case.jpg', description: 'جراب سيليكون شفاف يحمي الجهاز من الصدمات والخدوش.',
    },
    {
      id: 'p8', name: 'فلاتة شحن Type-C أصلية', brand: 'Generic', category: 'قطع غيار',
      price: 90, oldPrice: 0, barcode: '', inStock: true, featured: false,
      image: 'assets/img/photo-part.jpg', description: 'قطعة غيار منفذ شحن بديلة لمعظم الموديلات.',
    },
  ];

  // ---------- أدوات مساعدة ----------
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('تعذّرت قراءة', key, e);
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('تعذّر الحفظ', key, e);
      alert('تعذّر حفظ البيانات — قد تكون مساحة المتصفح ممتلئة (الصور الكبيرة تستهلك مساحة).');
      return false;
    }
  }
  function uid() {
    return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  // ---------- التهيئة عند أول تشغيل ----------
  function ensureSeed() {
    if (read(KEYS.products, null) === null) write(KEYS.products, SEED_PRODUCTS);
    if (read(KEYS.settings, null) === null) write(KEYS.settings, DEFAULT_SETTINGS);
    if (read(KEYS.categories, null) === null) write(KEYS.categories, DEFAULT_CATEGORIES);
  }

  // ---------- المنتجات ----------
  function getProducts() {
    const list = read(KEYS.products, []);
    return Array.isArray(list) ? list : [];
  }
  function saveProducts(list) {
    return write(KEYS.products, Array.isArray(list) ? list : []);
  }
  function getProduct(id) {
    return getProducts().find((p) => p.id === id) || null;
  }
  function upsertProduct(product) {
    const list = getProducts();
    const clean = normalizeProduct(product);
    const idx = list.findIndex((p) => p.id === clean.id);
    if (idx >= 0) list[idx] = clean;
    else list.unshift(clean);
    saveProducts(list);
    return clean;
  }
  function deleteProduct(id) {
    saveProducts(getProducts().filter((p) => p.id !== id));
  }
  function normalizeProduct(p) {
    return {
      id: p.id || uid(),
      name: String(p.name || '').trim(),
      brand: String(p.brand || '').trim(),
      category: String(p.category || '').trim() || 'بدون قسم',
      price: Number(p.price) || 0,
      oldPrice: Number(p.oldPrice) || 0,
      barcode: String(p.barcode || '').trim(),
      inStock: p.inStock !== false,
      featured: !!p.featured,
      image: p.image || '',
      description: String(p.description || '').trim(),
    };
  }

  // ---------- الإعدادات ----------
  function getSettings() {
    return Object.assign({}, DEFAULT_SETTINGS, read(KEYS.settings, {}));
  }
  function saveSettings(s) {
    return write(KEYS.settings, Object.assign({}, getSettings(), s));
  }

  // ---------- الأقسام ----------
  function getCategories() {
    const list = read(KEYS.categories, DEFAULT_CATEGORIES);
    return Array.isArray(list) && list.length ? list : DEFAULT_CATEGORIES.slice();
  }
  function saveCategories(list) {
    const clean = (Array.isArray(list) ? list : [])
      .map((c) => String(c || '').trim())
      .filter(Boolean);
    return write(KEYS.categories, [...new Set(clean)]);
  }

  // ---------- النسخ الاحتياطي (تصدير/استيراد) ----------
  function exportAll() {
    return {
      _type: 'shop-backup',
      _version: 1,
      exportedAt: new Date().toISOString(),
      settings: getSettings(),
      categories: getCategories(),
      products: getProducts(),
    };
  }
  function downloadBackup() {
    const data = exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const day = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `نسخة-احتياطية-المحل-${day}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  function importAll(data) {
    if (!data || typeof data !== 'object') throw new Error('ملف غير صالح');
    if (Array.isArray(data.products)) saveProducts(data.products.map(normalizeProduct));
    if (Array.isArray(data.categories)) saveCategories(data.categories);
    if (data.settings && typeof data.settings === 'object') write(KEYS.settings, Object.assign({}, DEFAULT_SETTINGS, data.settings));
    return true;
  }
  // استيراد أصناف الـ ERP (ملف JSON مُصدَّر من النظام: مصفوفة items)
  function importErpItems(items) {
    if (!Array.isArray(items)) throw new Error('المتوقع مصفوفة أصناف');
    const mapped = items.map((it) => normalizeProduct({
      id: it.id != null ? 'erp' + it.id : undefined,
      name: it.name,
      brand: it.brand,
      category: it.category,
      price: it.salePrice != null ? it.salePrice : it.price,
      barcode: it.barcode || it.code,
      inStock: true,
      image: it.image || '',
      description: it.description || '',
    }));
    saveProducts(mapped);
    return mapped.length;
  }

  function resetAll() {
    write(KEYS.products, SEED_PRODUCTS);
    write(KEYS.settings, DEFAULT_SETTINGS);
    write(KEYS.categories, DEFAULT_CATEGORIES);
  }

  // ---------- واجهة عامة ----------
  const Shop = {
    KEYS,
    ensureSeed,
    getProducts, saveProducts, getProduct, upsertProduct, deleteProduct,
    getSettings, saveSettings,
    getCategories, saveCategories,
    exportAll, downloadBackup, importAll, importErpItems, resetAll,
    DEFAULT_CATEGORIES, DEFAULT_SETTINGS,
  };

  global.Shop = Shop;
  ensureSeed();
})(window);

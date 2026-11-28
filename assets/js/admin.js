/* ============================================================
   admin.js — لوحة التحكم
   ============================================================ */
(function () {
  'use strict';

  const S = window.Shop;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  let adminQuery = '';
  let adminCat = '';

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function money(n) {
    const cur = S.getSettings().currency || 'ج.م';
    return `${Number(n || 0).toLocaleString('ar-EG')} ${cur}`;
  }

  // صورة → Data URL مع تصغير الأبعاد لتوفير المساحة
  function fileToResizedDataURL(file, maxSide = 900) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            const r = Math.min(maxSide / width, maxSide / height);
            width = Math.round(width * r); height = Math.round(height * r);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // ---------- التبويبات ----------
  function initTabs() {
    $$('.tab').forEach((tab) => tab.addEventListener('click', () => {
      $$('.tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const name = tab.dataset.tab;
      $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== name; });
    }));
  }

  // ---------- الإحصائيات ----------
  function renderStats() {
    const list = S.getProducts();
    const inStock = list.filter((p) => p.inStock).length;
    const cats = S.getCategories().length;
    const feat = list.filter((p) => p.featured).length;
    $('#stats').innerHTML = `
      <div class="stat"><div class="n">${list.length}</div><div class="l">إجمالي المنتجات</div></div>
      <div class="stat"><div class="n">${inStock}</div><div class="l">متوفر الآن</div></div>
      <div class="stat"><div class="n">${cats}</div><div class="l">عدد الأقسام</div></div>
      <div class="stat"><div class="n">${feat}</div><div class="l">منتجات مميزة</div></div>`;
  }

  // ---------- جدول المنتجات ----------
  function renderProductFilter() {
    const sel = $('#adminCatFilter');
    sel.innerHTML = `<option value="">كل الأقسام</option>` +
      S.getCategories().map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    sel.value = adminCat;
  }
  function renderProducts() {
    const q = adminQuery.trim().toLowerCase();
    const rows = S.getProducts().filter((p) => {
      const mc = !adminCat || p.category === adminCat;
      const mq = !q || [p.name, p.brand, p.category, p.barcode].some((f) => String(f || '').toLowerCase().includes(q));
      return mc && mq;
    });
    const tb = $('#productRows');
    if (!rows.length) {
      tb.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px">لا توجد منتجات. اضغط "إضافة منتج جديد".</td></tr>`;
      return;
    }
    tb.innerHTML = rows.map((p) => `
      <tr>
        <td>${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="" />` : `<div class="thumb" style="display:grid;place-items:center">📱</div>`}</td>
        <td><b>${esc(p.name)}</b>${p.brand ? `<br><span style="color:var(--muted);font-size:12px">${esc(p.brand)}</span>` : ''}</td>
        <td>${esc(p.category)}</td>
        <td>${Number(p.price) > 0 ? money(p.price) : '<span style="color:var(--accent);font-weight:700">عند الاستفسار</span>'}</td>
        <td><span class="pill ${p.inStock ? 'ok' : 'no'}">${p.inStock ? 'متوفر' : 'غير متوفر'}</span></td>
        <td><div class="row-actions">
          <button class="mini-btn" data-edit="${esc(p.id)}">✏️ تعديل</button>
          <button class="mini-btn del" data-del="${esc(p.id)}">🗑️</button>
        </div></td>
      </tr>`).join('');
    tb.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openProduct(b.dataset.edit)));
    tb.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const p = S.getProduct(b.dataset.del);
      if (p && confirm(`حذف المنتج "${p.name}"؟`)) { S.deleteProduct(p.id); refresh(); toast('تم حذف المنتج'); }
    }));
  }

  // ---------- مودال المنتج ----------
  let pmImage = '';
  function fillCategorySelect() {
    $('#pmCategory').innerHTML = S.getCategories().map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  }
  function openProduct(id) {
    fillCategorySelect();
    const p = id ? S.getProduct(id) : null;
    $('#pmTitle').textContent = p ? 'تعديل منتج' : 'إضافة منتج';
    $('#pmId').value = p ? p.id : '';
    $('#pmName').value = p ? p.name : '';
    $('#pmCategory').value = p ? p.category : (S.getCategories()[0] || '');
    $('#pmBrand').value = p ? p.brand : '';
    $('#pmPrice').value = p ? p.price : '';
    $('#pmOldPrice').value = p && p.oldPrice ? p.oldPrice : '';
    $('#pmBarcode').value = p ? p.barcode : '';
    $('#pmDesc').value = p ? p.description : '';
    $('#pmInStock').checked = p ? p.inStock : true;
    $('#pmFeatured').checked = p ? p.featured : false;
    pmImage = p ? (p.image || '') : '';
    updateImgPreview('#pmImgPreview', '#pmImgDrop', pmImage);
    $('#productModal').classList.add('open');
  }
  function closeProduct() { $('#productModal').classList.remove('open'); }
  function saveProduct() {
    const name = $('#pmName').value.trim();
    if (!name) { toast('من فضلك اكتب اسم المنتج'); $('#pmName').focus(); return; }
    S.upsertProduct({
      id: $('#pmId').value || undefined,
      name,
      category: $('#pmCategory').value,
      brand: $('#pmBrand').value,
      price: $('#pmPrice').value,
      oldPrice: $('#pmOldPrice').value,
      barcode: $('#pmBarcode').value,
      description: $('#pmDesc').value,
      inStock: $('#pmInStock').checked,
      featured: $('#pmFeatured').checked,
      image: pmImage,
    });
    closeProduct();
    refresh();
    toast('تم حفظ المنتج ✓');
  }

  function updateImgPreview(previewSel, dropSel, data) {
    const prev = $(previewSel), drop = $(dropSel);
    if (data) { prev.src = data; prev.hidden = false; drop.textContent = '📷 اضغط لتغيير الصورة'; }
    else { prev.hidden = true; drop.textContent = '📷 اضغط لاختيار صورة'; }
  }

  // ---------- الأقسام ----------
  function renderCats() {
    const list = S.getCategories();
    $('#catList').innerHTML = list.map((c) => `
      <span class="cat-tag">${esc(c)} <button data-delcat="${esc(c)}" title="حذف">×</button></span>`).join('');
    $('#catList').querySelectorAll('[data-delcat]').forEach((b) => b.addEventListener('click', () => {
      const c = b.dataset.delcat;
      if (confirm(`حذف قسم "${c}"؟ (المنتجات لن تُحذف لكنها ستفقد هذا القسم)`)) {
        S.saveCategories(S.getCategories().filter((x) => x !== c));
        refresh(); toast('تم حذف القسم');
      }
    }));
  }
  function addCat() {
    const v = $('#newCat').value.trim();
    if (!v) return;
    S.saveCategories([...S.getCategories(), v]);
    $('#newCat').value = '';
    refresh(); toast('تمت إضافة القسم');
  }

  // ---------- الإعدادات ----------
  let logoData = '';
  function loadSettings() {
    const s = S.getSettings();
    $('#setShopName').value = s.shopName;
    $('#setTagline').value = s.tagline;
    $('#setPhone').value = s.phone;
    $('#setWa').value = s.whatsapp;
    $('#setAddress').value = s.address;
    $('#setCurrency').value = s.currency;
    $('#setAbout').value = s.about;
    logoData = s.logo || '';
    updateImgPreview('#logoPreview', '#logoDrop', logoData);
  }
  function saveSettings() {
    S.saveSettings({
      shopName: $('#setShopName').value.trim() || 'المحل',
      tagline: $('#setTagline').value.trim(),
      phone: $('#setPhone').value.trim(),
      whatsapp: $('#setWa').value.trim(),
      address: $('#setAddress').value.trim(),
      currency: $('#setCurrency').value.trim() || 'ج.م',
      about: $('#setAbout').value.trim(),
      logo: logoData,
    });
    toast('تم حفظ بيانات المحل ✓');
  }

  // ---------- النسخ الاحتياطي ----------
  function initBackup() {
    $('#exportBtn').addEventListener('click', () => { S.downloadBackup(); toast('تم تنزيل النسخة الاحتياطية'); });
    $('#importBtn').addEventListener('click', () => $('#importFile').click());
    $('#importFile').addEventListener('change', (e) => readJson(e.target.files[0], (data) => {
      try { S.importAll(data); refresh(); toast('تم الاستيراد بنجاح ✓'); }
      catch (err) { alert('تعذّر الاستيراد: ' + err.message); }
    }));
    $('#erpBtn').addEventListener('click', () => $('#erpFile').click());
    $('#erpFile').addEventListener('change', (e) => readJson(e.target.files[0], (data) => {
      try {
        const items = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : null);
        if (!items) return alert('الملف لا يحتوي على مصفوفة أصناف (items).');
        const n = S.importErpItems(items);
        refresh(); toast(`تم استيراد ${n} صنف من الـ ERP ✓`);
      } catch (err) { alert('تعذّر الاستيراد: ' + err.message); }
    }));
    $('#resetBtn').addEventListener('click', () => {
      if (confirm('سيتم مسح كل التعديلات والرجوع للبيانات الافتراضية. متأكد؟')) {
        S.resetAll(); refresh(); loadSettings(); toast('تمت إعادة التعيين');
      }
    });
  }
  function readJson(file, cb) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => { try { cb(JSON.parse(r.result)); } catch { alert('ملف JSON غير صالح'); } };
    r.readAsText(file);
  }

  // ---------- تحديث عام ----------
  function refresh() {
    renderStats();
    renderProductFilter();
    renderProducts();
    renderCats();
  }

  // ---------- التهيئة ----------
  function init() {
    initTabs();
    refresh();
    loadSettings();
    initBackup();

    $('#addProductBtn').addEventListener('click', () => openProduct(null));
    $('#pmSave').addEventListener('click', saveProduct);
    $('#addCatBtn').addEventListener('click', addCat);
    $('#newCat').addEventListener('keydown', (e) => { if (e.key === 'Enter') addCat(); });
    $('#saveSettingsBtn').addEventListener('click', saveSettings);

    $('#adminSearch').addEventListener('input', (e) => { adminQuery = e.target.value; renderProducts(); });
    $('#adminCatFilter').addEventListener('change', (e) => { adminCat = e.target.value; renderProducts(); });

    // صور المنتج
    $('#pmImgDrop').addEventListener('click', () => $('#pmImgFile').click());
    $('#pmImgFile').addEventListener('change', async (e) => {
      if (e.target.files[0]) { pmImage = await fileToResizedDataURL(e.target.files[0]); updateImgPreview('#pmImgPreview', '#pmImgDrop', pmImage); }
    });
    // شعار المحل
    $('#logoDrop').addEventListener('click', () => $('#logoFile').click());
    $('#logoFile').addEventListener('change', async (e) => {
      if (e.target.files[0]) { logoData = await fileToResizedDataURL(e.target.files[0], 300); updateImgPreview('#logoPreview', '#logoDrop', logoData); }
    });

    $$('[data-close]').forEach((b) => b.addEventListener('click', closeProduct));
    $('#productModal').addEventListener('click', (e) => { if (e.target.id === 'productModal') closeProduct(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeProduct(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();

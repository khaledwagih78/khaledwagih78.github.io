/* ============================================================
   app.js — منطق صفحة العرض (المتجر)
   ============================================================ */
(function () {
  'use strict';

  const S = window.Shop;
  let activeCat = 'الكل';
  let query = '';

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function waNumber() {
    return (S.getSettings().whatsapp || '').replace(/[^\d]/g, '');
  }
  function waLink(text) {
    const num = waNumber();
    const t = encodeURIComponent(text || 'السلام عليكم، حابب أستفسر عن منتجاتكم.');
    return num ? `https://wa.me/${num}?text=${t}` : `https://wa.me/?text=${t}`;
  }
  function money(n) {
    const cur = S.getSettings().currency || 'ج.م';
    return `${Number(n || 0).toLocaleString('ar-EG')} <span class="cur">${esc(cur)}</span>`;
  }
  // السعر 0 يعني "اسأل عن السعر" بدل عرض صفر
  function priceLabel(p) {
    return Number(p.price) > 0
      ? money(p.price)
      : `<span class="price-ask">السعر عند الاستفسار</span>`;
  }

  // ---------- رأس الصفحة والهوية ----------
  function applyBranding() {
    const s = S.getSettings();
    $('#shopName').textContent = s.shopName;
    $('#shopTag').textContent = s.tagline || '';
    $('#heroTitle').textContent = `أهلاً بيك في ${s.shopName}`;
    if (s.tagline) $('#heroText').textContent = s.tagline + ' — اطلب اللي يعجبك مباشرة على واتساب.';
    document.title = `${s.shopName} — منتجاتنا`;

    const logo = $('#brandLogo');
    if (s.logo) logo.innerHTML = `<img src="${esc(s.logo)}" alt="شعار" />`;
    else logo.textContent = (s.shopName || 'م').trim().charAt(0);

    $('#waHeader').href = waLink(`السلام عليكم ${s.shopName}، حابب أطلب منتج.`);
    $('#waHero').href = waLink(`السلام عليكم ${s.shopName}، عايز أستفسر عن المنتجات.`);

    // الفوتر
    $('#footName').textContent = s.shopName;
    $('#footName2').textContent = s.shopName;
    $('#footAbout').textContent = s.about || '';
    const fp = $('#footPhone'); fp.querySelector('span').textContent = s.phone || ''; fp.href = `tel:${s.phone || ''}`;
    $('#footWa').href = waLink(`السلام عليكم ${s.shopName}`);
    $('#footAddress').textContent = '📍 ' + (s.address || '');
    $('#year').textContent = new Date().getFullYear();

    const fc = $('#footCats');
    fc.innerHTML = S.getCategories().map((c) =>
      `<a href="#" data-cat="${esc(c)}">${esc(c)}</a>`).join('');
    fc.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); selectCat(a.dataset.cat);
      $('#products').scrollIntoView({ behavior: 'smooth' });
    }));
  }

  // ---------- شرائح الأقسام ----------
  function renderChips() {
    const cats = ['الكل', ...S.getCategories()];
    const box = $('#chips');
    box.innerHTML = cats.map((c) =>
      `<button class="chip ${c === activeCat ? 'active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join('');
    box.querySelectorAll('.chip').forEach((b) =>
      b.addEventListener('click', () => selectCat(b.dataset.cat)));
  }
  function selectCat(cat) {
    activeCat = cat;
    renderChips();
    render();
  }

  // ---------- عرض المنتجات ----------
  function filtered() {
    const q = query.trim().toLowerCase();
    return S.getProducts().filter((p) => {
      const matchCat = activeCat === 'الكل' || p.category === activeCat;
      const matchQ = !q || [p.name, p.brand, p.category, p.barcode, p.description]
        .some((f) => String(f || '').toLowerCase().includes(q));
      return matchCat && matchQ;
    });
  }

  function cardHTML(p) {
    const media = p.image
      ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" />`
      : `<span class="ph">📱</span>`;
    const discount = p.oldPrice && p.oldPrice > p.price;
    const badges = [];
    if (!p.inStock) badges.push(`<span class="badge out">غير متوفر</span>`);
    else if (discount) badges.push(`<span class="badge">عرض</span>`);
    if (p.featured) badges.push(`<span class="badge feat">مميز</span>`);

    return `
      <article class="card" data-id="${esc(p.id)}">
        <div class="card-media">${media}${badges.join('')}</div>
        <div class="card-body">
          ${p.brand ? `<div class="card-brand">${esc(p.brand)}</div>` : ''}
          <h3 class="card-name">${esc(p.name)}</h3>
          ${p.description ? `<p class="card-desc">${esc(p.description)}</p>` : ''}
          <div class="price-row">
            <span class="price">${priceLabel(p)}</span>
            ${discount ? `<span class="old-price">${Number(p.oldPrice).toLocaleString('ar-EG')}</span>` : ''}
          </div>
        </div>
        <div class="card-actions">
          <button class="btn btn-ghost" data-detail="${esc(p.id)}">تفاصيل</button>
          <a class="btn btn-wa" href="${waLink(orderMsg(p))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">اطلب</a>
        </div>
      </article>`;
  }

  function orderMsg(p) {
    const s = S.getSettings();
    const base = `السلام عليكم ${s.shopName}،\nحابب أطلب: ${p.name}${p.brand ? ' (' + p.brand + ')' : ''}`;
    return Number(p.price) > 0
      ? `${base}\nالسعر: ${Number(p.price).toLocaleString('ar-EG')} ${s.currency}`
      : `${base}\nياريت تقوللي السعر والتفاصيل.`;
  }

  function render() {
    const list = filtered();
    $('#sectionTitle').textContent = activeCat === 'الكل' ? 'كل المنتجات' : activeCat;
    $('#resultCount').textContent = list.length ? `${list.length} منتج` : '';
    const grid = $('#grid');
    if (!list.length) {
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1">
        <div class="em">🔍</div>
        <p>لا توجد منتجات مطابقة${query ? ' لبحثك' : ' في هذا القسم'}.</p>
      </div>`;
      return;
    }
    grid.innerHTML = list.map(cardHTML).join('');
    grid.querySelectorAll('[data-detail]').forEach((b) =>
      b.addEventListener('click', (e) => { e.stopPropagation(); openDetail(b.dataset.detail); }));
    grid.querySelectorAll('.card').forEach((c) =>
      c.addEventListener('click', () => openDetail(c.dataset.id)));
  }

  // ---------- مودال التفاصيل ----------
  function openDetail(id) {
    const p = S.getProduct(id);
    if (!p) return;
    $('#dName').textContent = p.name;
    $('#dBrand').textContent = p.brand || '';
    $('#dMedia').innerHTML = p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" />` : `<span class="ph">📱</span>`;
    $('#dPrice').innerHTML = priceLabel(p);
    $('#dOld').textContent = (p.oldPrice && p.oldPrice > p.price) ? Number(p.oldPrice).toLocaleString('ar-EG') : '';
    $('#dDesc').textContent = p.description || 'لا يوجد وصف لهذا المنتج.';
    $('#dStock').innerHTML = p.inStock
      ? `<span style="color:var(--ok)">✔ متوفر الآن</span>`
      : `<span style="color:var(--danger)">✖ غير متوفر حالياً — تواصل معنا للسؤال</span>`;
    $('#dWa').href = waLink(orderMsg(p));
    $('#detailModal').classList.add('open');
  }
  function closeDetail() { $('#detailModal').classList.remove('open'); }

  // ---------- التهيئة ----------
  function init() {
    applyBranding();
    renderChips();
    render();

    $('#searchInput').addEventListener('input', (e) => { query = e.target.value; render(); });
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeDetail));
    $('#detailModal').addEventListener('click', (e) => { if (e.target.id === 'detailModal') closeDetail(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetail(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();

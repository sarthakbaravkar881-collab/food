/* ==========================================================================
   RescuePlate AI — 4 Independent Role-Based SaaS Portals
   Layouts: DonorLayout · ReceiverLayout · RiderLayout · AdminLayout
   ========================================================================== */

(() => {
  'use strict';

  const TOKEN_KEY = 'rp_auth_token';
  const USER_KEY = 'rp_auth_user';
  const root = document.getElementById('portal-root');

  const ICON = {
    leafPlate: `<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="19.5" r="8.5" stroke="currentColor" stroke-width="2.1"/><path d="M18 9.2c4.1.6 7 3.3 7.3 7.3-4.1-.3-7-3-7.3-7.3Z" fill="currentColor" fill-opacity="0.9"/><path d="M14 19.6c1.8 2.4 4.2 3.6 7.5 2.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
    box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
    heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
    bike: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`,
    panelLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  };

  const CAT_IMG = {
    'South Indian Tiffin': '/assets/dish-dosa-tiffin.jpg',
    'North Indian Thali': '/assets/dish-north-thali.jpg',
    'Biryani & Rice': '/assets/dish-biryani.jpg',
    'Sweets & Snacks': '/assets/dish-sweets-snacks.jpg',
  };

  function getDishImg(itemOrTitle, category = '') {
    if (itemOrTitle && typeof itemOrTitle === 'object') {
      if (itemOrTitle.image_url) return itemOrTitle.image_url;
      category = itemOrTitle.category || '';
      itemOrTitle = itemOrTitle.title || '';
    }
    const t = `${itemOrTitle || ''} ${category || ''}`.toLowerCase();
    if (/biryani|hyderabadi|dum|tehri/.test(t)) return '/assets/dish-biryani.jpg';
    if (/dosa|idli|vada|sambar|uttapam|pongal|upma|chutney|appam|tiffin/.test(t)) return '/assets/dish-dosa-tiffin.jpg';
    if (/samosa|jalebi|gulab|jamun|laddu|halwa|dhokla|poha|sweet|snack|mithai|pakora|kachori|barfi|kheer/.test(t)) return '/assets/dish-sweets-snacks.jpg';
    if (/rajma|chawal|khichdi|pulao|curd rice|lemon rice|bisi bele|fried rice|jeera rice/.test(t)) return '/assets/dish-pulao-khichdi.jpg';
    if (/paneer|dal|naan|roti|chapati|paratha|chole|sabzi|thali|curry|butter|kadai|malai|kofta|pav|bhaji/.test(t)) return '/assets/dish-north-thali.jpg';
    return CAT_IMG[category] || '/assets/dish-north-thali.jpg';
  }

  /* Free Indian Location Recommendations (local curated API + live OpenStreetMap India fallback) */
  const _locCache = new Map();
  async function fetchLocationSuggestions(query) {
    const q = (query || '').trim();
    const key = q.toLowerCase();
    if (_locCache.has(key)) return _locCache.get(key);
    let list = [];
    try {
      const r = await fetch(`/api/locations/suggest?q=${encodeURIComponent(q)}`);
      if (r.ok) {
        const d = await r.json();
        list = d.suggestions || [];
      }
    } catch { /* ignore */ }
    if (q.length >= 3 && list.length < 4) {
      try {
        const nr = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=4&q=${encodeURIComponent(q)}`);
        if (nr.ok) {
          const items = await nr.json();
          items.forEach((it) => {
            const label = String(it.display_name || '').split(',').slice(0, 4).join(', ').trim();
            if (label && !list.some((x) => x.label.toLowerCase() === label.toLowerCase())) {
              list.push({ label, lat: Number(it.lat), lng: Number(it.lon) });
            }
          });
        }
      } catch { /* ignore offline */ }
    }
    const final = list.slice(0, 6);
    _locCache.set(key, final);
    return final;
  }

  function attachLocationSuggest(inputEl, listEl, onPick) {
    if (!inputEl || !listEl) return;
    let deb = null;
    async function render(q) {
      const items = await fetchLocationSuggestions(q);
      if (!items.length) {
        listEl.hidden = true;
        return;
      }
      listEl.innerHTML = items
        .map((it, idx) => `<button type="button" class="loc-suggest-item" data-loc-idx="${idx}">📍 <span>${esc(it.label)}</span></button>`)
        .join('');
      listEl.hidden = false;
      listEl.querySelectorAll('[data-loc-idx]').forEach((btn) => {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          const chosen = items[Number(btn.dataset.locIdx)];
          inputEl.value = chosen.label;
          listEl.hidden = true;
          if (onPick) onPick(chosen);
        });
      });
    }
    inputEl.addEventListener('focus', () => render(inputEl.value));
    inputEl.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => render(inputEl.value), 220);
    });
    inputEl.addEventListener('blur', () => {
      setTimeout(() => { listEl.hidden = true; }, 160);
    });
  }

  const LAYOUTS = {
    DONOR: {
      theme: 'donor',
      title: 'Donor Portal',
      home: '/donor/dashboard',
      notif: '/donor/notifications',
      profile: '/donor/profile',
      nav: [
        ['/donor/dashboard', 'Dashboard', ICON.home],
        ['/donor/donations', 'My Donations', ICON.box],
        ['/donor/donate', 'Donate Food', ICON.plus],
        ['/donor/forecast', 'Demand Forecast', ICON.chart],
        ['/donor/notifications', 'Notifications', ICON.bell],
        ['/donor/profile', 'Profile', ICON.user],
      ],
    },
    RECEIVER: {
      theme: 'receiver',
      title: 'Receiver Portal',
      home: '/receiver/dashboard',
      notif: '/receiver/notifications',
      profile: '/receiver/profile',
      nav: [
        ['/receiver/dashboard', 'Dashboard', ICON.home],
        ['/receiver/available-food', 'Available Food', ICON.heart],
        ['/receiver/claims', 'My Claims', ICON.box],
        ['/receiver/notifications', 'Notifications', ICON.bell],
        ['/receiver/profile', 'Org Profile', ICON.user],
      ],
    },
    RIDER: {
      theme: 'rider',
      title: 'Rider Portal',
      home: '/rider/dashboard',
      notif: '/rider/notifications',
      profile: '/rider/profile',
      nav: [
        ['/rider/dashboard', 'Dashboard', ICON.home],
        ['/rider/tasks', 'Pickup Tasks', ICON.bike],
        ['/rider/active-delivery', 'Active Delivery', ICON.clock],
        ['/rider/history', 'History', ICON.check],
        ['/rider/notifications', 'Notifications', ICON.bell],
        ['/rider/profile', 'Profile', ICON.user],
      ],
    },
    ADMIN: {
      theme: 'admin',
      title: 'Admin Portal',
      home: '/admin/dashboard',
      notif: '/admin/donations',
      profile: '/admin/dashboard',
      nav: [
        ['/admin/dashboard', 'Dashboard', ICON.home],
        ['/admin/users', 'Users', ICON.users],
        ['/admin/donations', 'Donations & Review', ICON.shield],
        ['/admin/deliveries', 'Deliveries', ICON.bike],
        ['/admin/analytics', 'Analytics', ICON.chart],
      ],
    },
  };

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const initials = (n) => (n || 'RP').split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase();
  const badge = (st) => `<span class="badge b-${esc(st)}">${esc(String(st).replace(/_/g, ' '))}</span>`;
  const kpiCard = (label, val, sub, icon) => `<div class="kpi-card"><div class="kpi-head"><span class="kpi-label">${label}</span><span class="kpi-icon">${icon}</span></div><div class="kpi-val">${val}</div><div class="kpi-sub">${sub}</div></div>`;
  const emptyBox = (title, desc, btn = '', icon = ICON.box) => `<div class="empty-state"><div class="empty-icon">${icon}</div><strong>${esc(title)}</strong><p style="margin:6px 0 14px;font-size:0.84rem">${esc(desc)}</p>${btn}</div>`;

  function toast(msg, isErr = false) {
    const r = document.getElementById('toast-region');
    const el = document.createElement('div');
    el.className = isErr ? 'toast is-err' : 'toast';
    el.textContent = msg;
    r.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function getToken() { return localStorage.getItem(TOKEN_KEY) || ''; }

  const path = window.location.pathname.replace(/\/+$/, '');
  const seg = path.split('/')[1] || '';
  const pathRoleMap = { donor: 'DONOR', receiver: 'RECEIVER', rider: 'RIDER', admin: 'ADMIN' };
  const routeRequiredRole = pathRoleMap[seg] || null;
  const expectedLogin = () => (routeRequiredRole ? `/${seg}/login` : '/login');

  async function logout() {
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch {}
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.clear();
    root.innerHTML = '';
    window.location.href = '/login';
  }

  async function api(url, opts = {}) {
    const token = getToken();
    const res = await fetch(url, {
      ...opts,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opts.headers || {}) },
    });
    if (res.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.location.href = expectedLogin();
      throw new Error('Session expired.');
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.detail || `Error ${res.status}`);
    return body;
  }

  function barChartSvg(labels, valsA, valsB, colorA, colorB) {
    const w = 560, h = 200, padL = 34, padR = 12, padT = 14, padB = 28;
    const iw = w - padL - padR, ih = h - padT - padB;
    const maxV = Math.max(...valsA, ...(valsB || [0]), 10) * 1.15;
    const slot = iw / Math.max(labels.length, 1);
    const bw = Math.min(22, slot * (valsB ? 0.32 : 0.48));
    const grid = [0, 0.5, 1].map((t) => {
      const y = padT + ih - t * ih;
      return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 4"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b" font-family="JetBrains Mono, monospace">${Math.round(t * maxV)}</text>`;
    }).join('');
    const bars = labels.map((l, i) => {
      const cx = padL + i * slot + slot / 2;
      const ha = (valsA[i] / maxV) * ih;
      if (valsB) {
        const hb = (valsB[i] / maxV) * ih;
        return `<rect x="${cx - bw - 2}" y="${padT + ih - hb}" width="${bw}" height="${hb}" rx="4" fill="${colorB}"/><rect x="${cx + 2}" y="${padT + ih - ha}" width="${bw}" height="${ha}" rx="4" fill="${colorA}"/><text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#64748b" font-family="JetBrains Mono, monospace">${esc(l)}</text>`;
      }
      return `<rect x="${cx - bw / 2}" y="${padT + ih - ha}" width="${bw}" height="${ha}" rx="5" fill="${colorA}"/><text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#64748b" font-family="JetBrains Mono, monospace">${esc(l)}</text>`;
    }).join('');
    return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}">${grid}${bars}</svg>`;
  }

  function render403(user, attempted) {
    const cfg = LAYOUTS[user.role];
    document.title = '403 Access Denied — RescuePlate AI';
    root.innerHTML = `
      <div class="denied-wrap">
        <div class="denied-card">
          <div class="denied-code">403</div>
          <h1>Access Denied</h1>
          <p>Signed in as <strong>${esc(user.name)}</strong> (<strong>${esc(user.role)}</strong>). You do not have permission to open <code>${esc(attempted)}</code>.</p>
          <div class="denied-actions">
            <a href="${cfg.home}" class="btn btn-accent">Go to my portal</a>
            <button type="button" class="btn btn-outline" id="denied-logout">Log out &amp; switch</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('denied-logout').addEventListener('click', logout);
  }

  function renderShell(user, title, bodyHtml, hasUnread = false, searchPlaceholder = '') {
    const cfg = LAYOUTS[user.role];
    const collapsed = localStorage.getItem('rp_sidebar_collapsed') === '1';
    document.documentElement.setAttribute('data-role', cfg.theme);
    document.title = `${title} · ${cfg.title}`;

    root.innerHTML = `
      <div class="shell">
        <div class="scrim" id="scrim" hidden></div>
        <aside class="sidebar ${collapsed ? 'is-collapsed' : ''}" id="sidebar">
          <div class="sidebar-top">
            <a href="${cfg.home}" class="brand">
              <span class="brand-mark">${ICON.leafPlate}</span>
              <span class="brand-text hide-collapsed">RescuePlate</span>
            </a>
            <button type="button" class="collapse-btn" id="collapse-btn" title="Toggle sidebar" aria-label="Toggle sidebar">${ICON.panelLeft}</button>
          </div>
          <div class="role-pill hide-collapsed"><i></i><span>${esc(cfg.title)}</span></div>
          <nav class="nav" aria-label="${esc(cfg.title)} navigation">
            ${cfg.nav.map(([href, label, svg]) => `<a href="${href}" class="nav-item ${path === href ? 'is-active' : ''}" title="${label}">${svg}<span class="hide-collapsed">${label}</span></a>`).join('')}
          </nav>
          <div class="sidebar-foot">
            <button type="button" class="logout-side-btn" id="side-logout" title="Log out">${ICON.logout}<span class="hide-collapsed">Log out</span></button>
          </div>
        </aside>

        <div class="main">
          <header class="topbar">
            <div class="topbar-left">
              <button type="button" class="mobile-menu-btn" id="mob-menu" aria-label="Open menu">${ICON.menu}</button>
              <h1 class="topbar-title">${esc(title)}</h1>
            </div>
            <div class="topbar-right">
              <span class="gps-badge" id="live-sync-pill" title="Auto-syncs every 5s when data changes in another tab or browser"><i class="gps-dot"></i>Live Sync</span>
              ${searchPlaceholder ? `<div class="search-box">${ICON.search}<input type="search" id="table-search" placeholder="${esc(searchPlaceholder)}" /></div>` : ''}
              <a href="${cfg.notif}" class="icon-btn" aria-label="Notifications">${ICON.bell}${hasUnread ? '<span class="notif-dot"></span>' : ''}</a>
              <div class="dropdown-wrap">
                <button type="button" class="avatar-btn" id="prof-toggle" aria-expanded="false">
                  <span class="avatar">${esc(initials(user.name))}</span>
                  <span class="name-hide">${esc(user.name.split(' ')[0])}</span>
                </button>
                <div class="dropdown" id="prof-drop" hidden>
                  <div class="dropdown-head"><strong>${esc(user.name)}</strong><span>${esc(user.role)} · ${esc(user.email)}</span></div>
                  <a href="${cfg.profile}">Account profile</a>
                  <button type="button" class="is-danger" id="drop-logout">Log out</button>
                </div>
              </div>
            </div>
          </header>
          <main class="content" id="view-body">${bodyHtml}</main>
        </div>
      </div>
    `;

    document.getElementById('collapse-btn')?.addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      sb.classList.toggle('is-collapsed');
      localStorage.setItem('rp_sidebar_collapsed', sb.classList.contains('is-collapsed') ? '1' : '0');
    });
    document.getElementById('mob-menu')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('is-open');
      document.getElementById('scrim').hidden = false;
    });
    document.getElementById('scrim')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('is-open');
      document.getElementById('scrim').hidden = true;
    });
    document.getElementById('prof-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const d = document.getElementById('prof-drop');
      d.hidden = !d.hidden;
    });
    document.addEventListener('click', () => { const d = document.getElementById('prof-drop'); if (d) d.hidden = true; });
    document.getElementById('side-logout')?.addEventListener('click', logout);
    document.getElementById('drop-logout')?.addEventListener('click', logout);

    // Optional live table/card search filter
    document.getElementById('table-search')?.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('[data-searchable]').forEach((el) => {
        el.style.display = !q || el.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
  }

  function foodDetailsBlock(x) {
    const tags = Array.isArray(x.dietary_tags) ? x.dietary_tags : [];
    const img = getDishImg(x);
    const tempText = x.temp_c !== undefined && x.temp_c !== null ? ` · ${x.temp_c}°C` : '';
    return `
      <div class="delivery-food-strip">
        <img class="delivery-thumb" src="${img}" alt="${esc(x.title)}" loading="lazy" />
        <div class="delivery-food-info">
          <strong>${esc(x.title)}</strong>
          <div class="delivery-meta-row">
            <span>${esc(x.category || 'Prepared Food')}</span>
            <span><strong>${x.quantity_kg} kg</strong> (${x.portions} plates)</span>
            <span>${esc(x.storage_required || 'Ambient')}${tempText}</span>
            <span>Pickup: ${esc(x.pickup_window || 'TBD')}</span>
          </div>
          ${tags.length ? `<div class="tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        </div>
      </div>
    `;
  }

  function handoverBadge(code) {
    const clean = String(code || '');
    if (!clean) return '';
    const spaced = clean.length === 6 ? `${clean.slice(0, 3)} ${clean.slice(3)}` : clean;
    return `
      <div class="handover-box">
        <div>
          <div class="handover-box-label">Handover Code</div>
          <div class="handover-code">${esc(spaced)}</div>
        </div>
        <button type="button" class="handover-copy-btn" data-copy-code="${esc(clean)}">Copy</button>
      </div>
    `;
  }

  function wireCopyCodeButtons() {
    document.querySelectorAll('[data-copy-code]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.dataset.copyCode;
        try {
          await navigator.clipboard.writeText(code);
          toast(`Copied handover code ${code}`);
        } catch {
          toast(`Handover code: ${code}`);
        }
      });
    });
  }

  /* Keyless Google Maps URL builders (zero API key required) */
  /* Optional Google Maps JavaScript SDK loader (falls back seamlessly to keyless iframe) */
  let _gmapsPromise = null;
  function loadGoogleMapsSdk() {
    if (_gmapsPromise) return _gmapsPromise;
    _gmapsPromise = (async () => {
      if (window.google?.maps?.Map) return window.google.maps;
      const res = await fetch('/api/auth/maps-config');
      const cfg = await res.json().catch(() => ({}));
      if (!cfg.configured || !cfg.apiKey) return null;
      await new Promise((resolve, reject) => {
        const cbName = '__rpMapsReady';
        const timer = setTimeout(() => reject(new Error('Maps SDK timeout')), 8000);
        window[cbName] = () => { clearTimeout(timer); resolve(); };
        const s = document.createElement('script');
        s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(cfg.apiKey)}&callback=${cbName}&loading=async`;
        s.async = true;
        s.defer = true;
        s.onerror = () => { clearTimeout(timer); reject(new Error('Maps SDK failed')); };
        document.head.appendChild(s);
      });
      return window.google?.maps?.Map ? window.google.maps : null;
    })().catch(() => null);
    return _gmapsPromise;
  }

  /* Approximate hub coordinates for Bengaluru fallback markers when a driver hasn't pinged GPS yet */
  function areaFallbackLatLng(address, idx = 0) {
    const t = String(address || '').toLowerCase();
    let lat = 12.9716, lng = 77.5946;
    if (t.includes('indiranagar')) { lat = 12.9784; lng = 77.6408; }
    else if (t.includes('koramangala')) { lat = 12.9352; lng = 77.6245; }
    else if (t.includes('jayanagar')) { lat = 12.9299; lng = 77.5838; }
    else if (t.includes('hsr')) { lat = 12.9116; lng = 77.6474; }
    else if (t.includes('whitefield')) { lat = 12.9698; lng = 77.7500; }
    else if (t.includes('mg road')) { lat = 12.9756; lng = 77.6066; }
    const jitter = (idx % 5) * 0.0018;
    return { lat: lat + jitter, lng: lng + jitter };
  }

  function statusPinColor(status) {
    if (status === 'DELIVERED') return '#16a34a';
    if (['RIDER_ASSIGNED', 'PICKED_UP', 'IN_TRANSIT'].includes(status)) return '#1565c0';
    return '#ef6c00';
  }

  function renderAdminFleetJsMap(containerEl, deliveries, onFocusReady) {
    return loadGoogleMapsSdk().then((gmaps) => {
      if (!gmaps || !containerEl) return false;
      const map = new gmaps.Map(containerEl, {
        center: { lat: 12.9716, lng: 77.6150 },
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });
      const bounds = new gmaps.LatLngBounds();
      const info = new gmaps.InfoWindow();
      const markers = new Map();

      deliveries.forEach((d, idx) => {
        const pos = d.live_location
          ? { lat: Number(d.live_location.lat), lng: Number(d.live_location.lng) }
          : areaFallbackLatLng(d.pickup_address || d.dropoff_address, idx);
        const color = statusPinColor(d.status);
        const isLive = Boolean(d.live_location);
        const marker = new gmaps.Marker({
          position: pos,
          map,
          title: `${d.id} · ${d.rider_name || d.status}`,
          label: { text: d.id.replace('RP-', ''), color: '#fff', fontSize: '10px', fontWeight: '700' },
          icon: {
            path: gmaps.SymbolPath.CIRCLE,
            scale: isLive ? 16 : 13,
            fillColor: color,
            fillOpacity: isLive ? 0.96 : 0.72,
            strokeColor: '#ffffff',
            strokeWeight: isLive ? 3 : 2,
          },
        });
        bounds.extend(pos);
        markers.set(d.id, { marker, pos, item: d });

        marker.addListener('click', () => {
          const ext = d.live_location ? gmapPinUrl(pos.lat, pos.lng) : gmapDirUrl(d.pickup_address, d.dropoff_address);
          info.setContent(`
            <div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:210px;line-height:1.45">
              <strong style="font-size:13px">${esc(d.id)} · ${esc(d.title)}</strong><br/>
              <span style="font-size:12px;color:#475569">${d.quantity_kg} kg (${d.portions} plates) · <b>${esc(d.status)}</b></span><br/>
              <span style="font-size:12px">Driver: <b>${esc(d.rider_name || 'Awaiting rider')}</b></span><br/>
              <span style="font-size:12px">Receiver: <b>${esc(d.receiver_org || '—')}</b></span><br/>
              <span style="font-size:11px;color:${isLive ? '#15803d' : '#64748b'}">${isLive ? `● GPS Live (${esc(fmtTimeAgo(d.live_location.updated_at))})` : '○ Area hub estimate (no live GPS ping)'}</span><br/>
              <a href="${ext}" target="_blank" rel="noopener" style="font-size:12px;font-weight:600;color:#1565c0">Open Directions ↗</a>
            </div>
          `);
          info.open(map, marker);
        });
      });

      if (deliveries.length === 1) {
        map.setCenter(bounds.getCenter());
        map.setZoom(14);
      } else if (deliveries.length > 1) {
        map.fitBounds(bounds, 56);
      }
      if (onFocusReady) {
        onFocusReady((id) => {
          const entry = markers.get(id);
          if (!entry) return;
          map.panTo(entry.pos);
          map.setZoom(15);
          gmaps.event.trigger(entry.marker, 'click');
        });
      }
      return true;
    });
  }

  function gmapPinEmbed(lat, lng) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }
  function gmapPinUrl(lat, lng) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  function gmapPlaceEmbed(query) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(query || 'Bengaluru')}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
  }
  function gmapRouteEmbed(origin, dest) {
    if (!origin || !dest) return gmapPlaceEmbed(origin || dest || 'Bengaluru');
    return `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(dest)}&output=embed`;
  }
  function gmapDirUrl(origin, dest) {
    if (!origin || !dest) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(origin || dest || 'Bengaluru')}`;
    }
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
  }
  function gmapMultiStopUrl(deliveries) {
    const stops = [];
    deliveries.forEach((d) => {
      if (d.pickup_address && !stops.includes(d.pickup_address)) stops.push(d.pickup_address);
    });
    deliveries.forEach((d) => {
      if (d.dropoff_address && !stops.includes(d.dropoff_address)) stops.push(d.dropoff_address);
    });
    if (stops.length < 2) return gmapDirUrl(stops[0] || 'Bengaluru', '');
    const origin = stops[0];
    const dest = stops[stops.length - 1];
    const middle = stops.slice(1, -1).slice(0, 8);
    let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
    if (middle.length) url += `&waypoints=${encodeURIComponent(middle.join('|'))}`;
    return url;
  }

  function riderInfoCard(rider) {
    if (!rider) return `<span class="sub">Awaiting rider assignment</span>`;
    const initials = String(rider.name || 'R').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
    const availColor = rider.availability === 'AVAILABLE' ? '#1b5e20' : '#9a3412';
    const done = Number(rider.completed_deliveries || 0);
    return `
      <div class="rider-info-card">
        <span class="rider-avatar">${esc(initials)}</span>
        <div class="rider-info-body">
          <strong>${esc(rider.name)}</strong>
          ${rider.phone ? `<a class="rider-info-phone" href="tel:${esc(rider.phone)}">${esc(rider.phone)}</a>` : `<span class="rider-meta-line">Phone not listed</span>`}
          <span class="rider-meta-line">${esc(rider.vehicle_type || 'Delivery Partner')} · ${esc(rider.area || 'Bengaluru')}</span>
          <span class="rider-meta-line"><span style="color:${availColor};font-weight:700">${esc(rider.availability || 'AVAILABLE')}</span> · ${done} ${done === 1 ? 'delivery' : 'deliveries'} done</span>
        </div>
      </div>
    `;
  }

  function fmtTimeAgo(iso) {
    if (!iso) return '';
    const diff = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  }

  let _trackTimer = null;
  function clearTrackTimer() {
    if (_trackTimer) { clearInterval(_trackTimer); _trackTimer = null; }
  }

  function openLiveTrackingModal(initialItem, refreshFn) {
    clearTrackTimer();
    let existing = document.getElementById('live-track-modal');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.className = 'task-modal-backdrop';
    wrap.id = 'live-track-modal';
    wrap.innerHTML = `
      <div class="task-modal" role="dialog" aria-modal="true" aria-labelledby="lt-title">
        <div class="task-modal-body" id="lt-body"></div>
      </div>
    `;
    document.body.appendChild(wrap);

    const body = document.getElementById('lt-body');
    const close = () => { clearTrackTimer(); wrap.remove(); };
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });

    function drawItem(x) {
      const loc = x.live_location;
      const originLabel = x.pickup_address || x.pickup_area || '—';
      const destLabel = x.dropoff_address || x.dropoff_area || '—';
      const rank = { CLAIMED: 1, RIDER_ASSIGNED: 2, PICKED_UP: 3, IN_TRANSIT: 4, DELIVERED: 5 }[x.status] || 0;
      const riderName = x.assigned_rider?.name || x.rider_name || 'Awaiting delivery boy';
      const riderPhone = x.assigned_rider?.phone || '';
      const mapExt = loc ? gmapPinUrl(loc.lat, loc.lng) : (destLabel !== '—' ? gmapDirUrl(originLabel, destLabel) : 'https://maps.google.com');
      body.innerHTML = `
        <div class="task-modal-title-row">
          <div>
            <h3 id="lt-title">${esc(x.id)} · Track Delivery Boy</h3>
            <span class="sub">${esc(x.title)} · ${x.quantity_kg} kg (${x.portions} plates)</span>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="lt-close">Close</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          ${badge(x.status)}
          ${loc
            ? `<span class="gps-badge"><i class="gps-dot"></i>Delivery Boy Live · ${esc(fmtTimeAgo(loc.updated_at))}</span>`
            : `<span class="gps-badge is-idle"><i class="gps-dot"></i>Waiting for delivery boy GPS</span>`
          }
          ${x.delivery_verified ? `<span class="badge-verified" style="margin:0">✓ Code Verified</span>` : ''}
        </div>
        ${loc
          ? `<iframe class="gmap-frame" style="height:260px;border-radius:12px;border:1px solid var(--border)" src="${gmapPinEmbed(loc.lat, loc.lng)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Delivery boy live location"></iframe>`
          : `<div class="empty-state" style="padding:28px 18px"><strong>Waiting for delivery boy's live GPS location</strong><span class="sub" style="margin-top:4px">Once the assigned delivery boy taps <b>Share Live GPS</b> or moves, their live pin appears here automatically.</span></div>`
        }
        <div class="timeline" style="margin-block:2px;grid-template-columns:repeat(5,minmax(0,1fr))">
          <div class="t-step ${rank >= 1 ? 'is-done' : ''}"><strong>1. Claimed</strong>NGO</div>
          <div class="t-step ${rank >= 2 ? 'is-done' : ''}"><strong>2. Assigned</strong>Rider</div>
          <div class="t-step ${rank >= 3 ? 'is-done' : ''}"><strong>3. Picked</strong>Kitchen</div>
          <div class="t-step ${rank >= 4 ? 'is-done' : ''}"><strong>4. Transit</strong>En route</div>
          <div class="t-step ${rank >= 5 ? 'is-done' : ''}"><strong>5. Done</strong>Arrived</div>
        </div>
        <div class="task-modal-grid">
          <div><span>Delivery Boy</span><strong>${esc(riderName)}</strong>${riderPhone ? `<span class="sub">${esc(riderPhone)}</span>` : ''}</div>
          <div><span>Receiver NGO</span><strong>${esc(x.receiver_org || x.assigned_ngo?.name || '—')}</strong></div>
          <div style="grid-column:1 / -1"><span>From (Pickup Address)</span><strong>${esc(originLabel)}</strong></div>
          <div style="grid-column:1 / -1"><span>To (Delivery Address)</span><strong>${esc(destLabel)}</strong></div>
          ${loc ? `<div style="grid-column:1 / -1"><span>Delivery Boy GPS</span><strong>${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}</strong></div>` : ''}
        </div>
        <div class="task-modal-actions">
          ${loc ? `<a href="${mapExt}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Open Driver Pin in Google Maps ↗</a>` : ''}
          <button type="button" class="btn btn-accent btn-sm" id="lt-refresh">Refresh Location</button>
        </div>
      `;
      document.getElementById('lt-close')?.addEventListener('click', close);
      document.getElementById('lt-refresh')?.addEventListener('click', async () => {
        try {
          const fresh = await refreshFn();
          if (fresh) drawItem(fresh);
        } catch (err) { toast(err.message, true); }
      });
    }

    drawItem(initialItem);
    if (refreshFn) {
      _trackTimer = setInterval(async () => {
        if (!document.getElementById('live-track-modal')) return clearTrackTimer();
        try {
          const fresh = await refreshFn();
          if (fresh) drawItem(fresh);
        } catch { /* silent background poll */ }
      }, 10000);
    }
  }

  function donTable(rows, showCancel = false, showFoodMeta = false, showTrack = false) {
    if (!rows.length) return emptyBox('No donations yet', 'Eligible records will appear here automatically.');
    return `<div class="table-wrap"><table>
      <thead><tr><th>Donation / Food</th><th>Quantity &amp; Storage</th><th>Status</th><th>Parties / Rider</th>${(showCancel || showTrack) ? '<th>Action</th>' : ''}</tr></thead>
      <tbody>${rows.map((d) => `
        <tr data-searchable>
          <td>
            <div class="delivery-cell-flex">
              ${showFoodMeta ? `<img class="delivery-cell-thumb" src="${getDishImg(d)}" alt="${esc(d.title)}" loading="lazy" />` : ''}
              <div><strong>${esc(d.title)}</strong><span class="sub">${esc(d.id)}${d.parent_donation_id ? ` (from ${esc(d.parent_donation_id)})` : ''} · ${esc(d.category || 'Food')} · ${esc(d.pickup_window)}</span>${d.delivery_code ? handoverBadge(d.delivery_code) : ''}</div>
            </div>
          </td>
          <td><strong>${d.quantity_kg} kg (${d.portions} plates)</strong><span class="sub">${esc(d.storage_required || 'Ambient')}</span></td>
          <td>${badge(d.status)}${d.delivery_verified ? `<span class="badge-verified">✓ Code Verified</span>` : ''}${d.live_location && ['RIDER_ASSIGNED','PICKED_UP','IN_TRANSIT'].includes(d.status) ? `<div style="margin-top:4px"><span class="gps-badge"><i class="gps-dot"></i>GPS ${esc(fmtTimeAgo(d.live_location.updated_at))}</span></div>` : ''}</td>
          <td>${d.assigned_rider && d.assigned_rider.phone ? riderInfoCard(d.assigned_rider) : `${esc(d.donor_org || 'Donor')} → ${esc(d.receiver_org || 'Unclaimed')}<span class="sub">${esc(d.rider_name || 'No rider assigned')}</span>`}</td>
          ${(showCancel || showTrack) ? `<td><div style="display:flex;gap:6px;flex-wrap:wrap">
            ${showTrack && ['CLAIMED','RIDER_ASSIGNED','PICKED_UP','IN_TRANSIT','DELIVERED'].includes(d.status) ? `<button type="button" class="btn btn-outline btn-sm" data-track-don="${d.id}">Track</button>` : ''}
            ${showCancel && ['PENDING','REVIEW_REQUIRED','AVAILABLE','CLAIMED'].includes(d.status) ? `<button type="button" class="btn btn-danger btn-sm" data-cancel="${d.id}">Cancel</button>` : ''}
          </div></td>` : ''}
        </tr>`).join('')}</tbody>
    </table></div>`;
  }

  async function renderRoute(user) {
    const first = esc(user.name.split(' ')[0]);

    // ==================== DONOR ====================
    if (path === '/donor/dashboard') {
      const d = await api('/api/donor/dashboard');
      const k = d.kpis;
      renderShell(user, 'Dashboard', `
        <div class="greeting-row">
          <div><h2>Welcome back, ${first}</h2><p>${esc(user.organization_name || 'Donor Kitchen')} · Track your surplus impact and upcoming pickups.</p></div>
          <a href="/donor/donate" class="btn btn-accent">${ICON.plus}<span>Donate Food</span></a>
        </div>
        <div class="kpi-grid">
          ${kpiCard('Total Food Donated', `${k.kg_rescued} kg`, 'Delivered to NGOs', ICON.box)}
          ${kpiCard('Pending / Active', k.active_donations, `${k.total_donations} total records`, ICON.clock)}
          ${kpiCard('Completed Deliveries', k.delivered_count, 'Verified handoffs', ICON.check)}
          ${kpiCard('Est. Meals Supported', k.plates_rescued, `₹${k.est_value_inr.toLocaleString('en-IN')} est. value`, ICON.heart)}
        </div>
        <div class="split-2">
          <div class="panel">
            <div class="panel-head"><div><h3>Recent Donations</h3><p>Only records owned by your kitchen</p></div><a href="/donor/donations" class="btn btn-outline btn-sm">View all</a></div>
            ${donTable(d.recent_donations)}
          </div>
          <div class="panel">
            <div class="panel-head"><div><h3>Quick Forecast Snapshot</h3><p>Weighted moving-average estimate</p></div><a href="/donor/forecast" class="btn btn-outline btn-sm">Open tool</a></div>
            ${barChartSvg(['Thu','Fri','Sat','Sun','Est.'], [155, 190, 230, 205, 180], [168, 212, 254, 224, 189], '#2e7d32', '#b7d9ba')}
            <p class="sub" style="margin-top:10px">Illustrative historical plates vs. upcoming demand estimate (not a guaranteed prediction).</p>
          </div>
        </div>
      `, k.unread_notifications > 0, 'Search donations…');
      return;
    }

    if (path === '/donor/donations') {
      const d = await api('/api/donor/donations');
      renderShell(user, 'My Donations', `
        <div class="panel">
          <div class="panel-head"><div><h3>Donation History &amp; Live Tracking</h3><p>Track where claimed batches are going or cancel eligible listings.</p></div><a href="/donor/donate" class="btn btn-accent btn-sm">${ICON.plus}<span>Donate Food</span></a></div>
          ${donTable(d.donations, true, true, true)}
        </div>
      `, false, 'Search donations…');
      document.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/donor/donations/${b.dataset.cancel}/cancel`, { method: 'POST' }); toast('Donation cancelled.'); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      document.querySelectorAll('[data-track-don]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.trackDon;
        const item = d.donations.find((x) => x.id === id);
        if (item) openLiveTrackingModal(item, () => api(`/api/donor/donations/${id}`));
      }));
      return;
    }

    if (path === '/donor/donate') {
      const defaultPickup = user.address || 'Indiranagar, 100 Feet Road, Bengaluru';
      renderShell(user, 'Donate Food', `
        <div class="panel">
          <div class="panel-head"><div><h3>Create a surplus food listing</h3><p>Authentic dish photo updates automatically as you type your dish name.</p></div></div>
          <div class="donate-layout">
            <form id="donate-form" class="form-grid" style="max-width:none">
              <div class="field"><label for="d-title">Dish / bundle title</label><input id="d-title" placeholder="e.g., Hyderabadi Veg Biryani, Masala Dosa, Paneer Butter Masala" required /></div>
              <div class="row-2">
                <div class="field"><label for="d-cat">Category</label><select id="d-cat"><option>South Indian Tiffin</option><option>North Indian Thali</option><option>Biryani &amp; Rice</option><option>Sweets &amp; Snacks</option></select></div>
                <div class="field"><label for="d-store">Storage required</label><select id="d-store"><option>Hot-Held</option><option>Refrigerated</option><option>Ambient</option><option>Frozen</option></select></div>
              </div>
              <div class="row-2">
                <div class="field"><label for="d-kg">Quantity (kg)</label><input type="number" step="0.5" min="0.5" id="d-kg" value="15" required /></div>
                <div class="field"><label for="d-portions">Estimated plates</label><input type="number" min="1" id="d-portions" value="30" required /></div>
              </div>
              <div class="field">
                <label for="d-pickup-addr">Pickup address (from where to collect food)</label>
                <div class="loc-suggest-wrap">
                  <div class="loc-input-row">
                    <input id="d-pickup-addr" value="${esc(defaultPickup)}" placeholder="Start typing locality, e.g., Indiranagar, Koramangala, Pune..." autocomplete="off" required />
                    <button type="button" class="loc-gps-btn" id="d-use-gps">Use GPS</button>
                  </div>
                  <div class="loc-suggest-list" id="d-pickup-suggest" hidden></div>
                </div>
                <span class="sub" id="d-gps-status">Select a recommended location or click Use GPS for exact coordinates.</span>
              </div>
              <div class="row-2">
                <div class="field"><label for="d-window">Pickup window</label><input id="d-window" value="19:30 – 20:30" required /></div>
                <div class="field"><label for="d-exp">Expires in (minutes)</label><input type="number" min="1" max="720" id="d-exp" value="60" required /></div>
              </div>
              <div class="field"><label for="d-img-url">Custom dish photo URL (optional)</label><input id="d-img-url" type="url" placeholder="Leave blank to use matched Indian dish photo automatically" /></div>
              <div class="field"><label for="d-tags">Dietary tags (comma-separated)</label><input id="d-tags" value="Pure Veg, Nut-Free" /></div>
              <div><button type="submit" class="btn btn-accent">Publish Donation</button></div>
            </form>

            <div class="dish-preview-card card-3d">
              <div class="dish-preview-thumb">
                <img id="d-preview-img" src="/assets/dish-dosa-tiffin.jpg" alt="Dish preview" />
                <span class="badge b-AVAILABLE">Dish Preview</span>
              </div>
              <div style="padding:16px;display:grid;gap:8px">
                <strong id="d-preview-title">Your Indian dish photo</strong>
                <span class="sub">Pick a preset photo or type your dish name:</span>
                <div class="dish-preset-row">
                  <button type="button" class="map-chip" data-img-preset="/assets/dish-dosa-tiffin.jpg">Dosa / Idli</button>
                  <button type="button" class="map-chip" data-img-preset="/assets/dish-north-thali.jpg">Thali / Paneer</button>
                  <button type="button" class="map-chip" data-img-preset="/assets/dish-biryani.jpg">Biryani</button>
                  <button type="button" class="map-chip" data-img-preset="/assets/dish-pulao-khichdi.jpg">Rajma / Pulao</button>
                  <button type="button" class="map-chip" data-img-preset="/assets/dish-sweets-snacks.jpg">Sweets / Snacks</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `);

      let pickupLat = null;
      let pickupLng = null;
      let chosenPreset = '';
      const titleEl = document.getElementById('d-title');
      const catEl = document.getElementById('d-cat');
      const imgUrlEl = document.getElementById('d-img-url');
      const prevImg = document.getElementById('d-preview-img');
      const prevTitle = document.getElementById('d-preview-title');
      const addrEl = document.getElementById('d-pickup-addr');
      const gpsStatus = document.getElementById('d-gps-status');

      function refreshPreview() {
        const custom = imgUrlEl?.value.trim();
        const url = custom || chosenPreset || getDishImg(titleEl?.value, catEl?.value);
        if (prevImg) prevImg.src = url;
        if (prevTitle) prevTitle.textContent = titleEl?.value.trim() || 'Your Indian dish photo';
      }
      titleEl?.addEventListener('input', refreshPreview);
      catEl?.addEventListener('change', () => { chosenPreset = ''; refreshPreview(); });
      imgUrlEl?.addEventListener('input', refreshPreview);
      document.querySelectorAll('[data-img-preset]').forEach((b) => {
        b.addEventListener('click', () => {
          chosenPreset = b.dataset.imgPreset;
          if (imgUrlEl) imgUrlEl.value = '';
          document.querySelectorAll('[data-img-preset]').forEach((x) => x.classList.remove('is-active'));
          b.classList.add('is-active');
          refreshPreview();
        });
      });

      attachLocationSuggest(addrEl, document.getElementById('d-pickup-suggest'), (loc) => {
        pickupLat = loc.lat;
        pickupLng = loc.lng;
        if (gpsStatus) gpsStatus.textContent = `Pinned: ${loc.label} (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)})`;
      });

      document.getElementById('d-use-gps')?.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        if (!navigator.geolocation) return toast('Browser geolocation not supported.', true);
        btn.disabled = true;
        btn.textContent = 'Locating…';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            pickupLat = Number(pos.coords.latitude.toFixed(6));
            pickupLng = Number(pos.coords.longitude.toFixed(6));
            if (gpsStatus) gpsStatus.textContent = `GPS pinned: ${pickupLat}, ${pickupLng}`;
            btn.disabled = false;
            btn.textContent = 'GPS ✓';
            toast('Pickup GPS pinned!');
          },
          () => { toast('GPS permission denied — pick from recommendations.', true); btn.disabled = false; btn.textContent = 'Use GPS'; },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      });

      document.getElementById('donate-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const payload = {
            title: titleEl.value.trim(),
            category: catEl.value,
            storage_required: document.getElementById('d-store').value,
            quantity_kg: Number(document.getElementById('d-kg').value),
            portions: Number(document.getElementById('d-portions').value),
            pickup_address: addrEl.value.trim(),
            pickup_window: document.getElementById('d-window').value.trim(),
            expires_in_minutes: Number(document.getElementById('d-exp').value),
            dietary_tags: document.getElementById('d-tags').value.split(',').map((s) => s.trim()).filter(Boolean),
          };
          const customImg = imgUrlEl?.value.trim() || chosenPreset;
          if (customImg) payload.image_url = customImg;
          if (pickupLat !== null && pickupLng !== null) {
            payload.pickup_lat = pickupLat;
            payload.pickup_lng = pickupLng;
          }
          const created = await api('/api/donor/donations', { method: 'POST', body: JSON.stringify(payload) });
          toast(`Created ${created.id} (${created.status})`);
          window.location.href = '/donor/donations';
        } catch (err) { toast(err.message, true); }
      });
      return;
    }

    if (path === '/donor/forecast') {
      const res = await api('/api/donor/forecast', { method: 'POST', body: JSON.stringify({ profile_id: 'annapurna-udupi', expected_attendance: 180, day_of_week: 'Friday', safety_buffer_pct: 5, weather: 'Normal' }) });
      renderShell(user, 'Demand Forecast', `
        <div class="notice"><strong>Estimate Only:</strong> Transparent recency-weighted moving average on synthetic Bengaluru history.</div>
        <div class="kpi-grid">
          ${kpiCard('Predicted Demand', res.predicted_qty, 'Estimated plates', ICON.chart)}
          ${kpiCard('Suggested Prep', res.suggested_prep_qty, `+${res.inputs.safety_buffer_pct}% buffer`, ICON.box)}
          ${kpiCard('Estimated Surplus', res.estimated_surplus_qty, 'Planned leftover', ICON.heart)}
          ${kpiCard('Past Leftover Rate', `${res.components.avg_leftover_rate_pct}%`, 'Historical average', ICON.clock)}
        </div>
        <div class="split-2">
          <div class="panel">
            <div class="panel-head"><h3>Historical vs. Forecast Estimate</h3></div>
            ${barChartSvg([...res.chart_series.map((x) => x.label), res.forecast_point.label], [...res.chart_series.map((x) => x.consumed_qty), res.forecast_point.predicted_qty], [...res.chart_series.map((x) => x.prepared_qty), res.forecast_point.suggested_prep_qty], '#2e7d32', '#b7d9ba')}
          </div>
          <div class="panel">
            <div class="panel-head"><h3>Calculation Parameters</h3></div>
            <form id="fc-form" class="form-grid">
              <div class="field"><label>Kitchen dataset</label><select id="fc-p"><option value="annapurna-udupi">Annapurna Udupi</option><option value="spice-route">Spice Route Bhojanalaya</option><option value="vidyapeeth-mess">Vidyapeeth Mess</option></select></div>
              <div class="row-2">
                <div class="field"><label>Expected guests</label><input type="number" id="fc-a" value="180" min="10" max="2000" /></div>
                <div class="field"><label>Weather</label><select id="fc-w"><option>Normal</option><option>Monsoon</option><option>Summer</option></select></div>
              </div>
              <button type="submit" class="btn btn-accent">Recalculate Estimate</button>
            </form>
          </div>
        </div>
        <div class="panel"><h3>Step-by-Step Explanation</h3><ul style="margin:8px 0 0;padding-left:18px;font-size:0.86rem;color:var(--muted)">${res.explanation.map((s) => `<li style="margin-bottom:6px">${esc(s)}</li>`).join('')}</ul></div>
      `);
      document.getElementById('fc-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await api('/api/donor/forecast', { method: 'POST', body: JSON.stringify({ profile_id: document.getElementById('fc-p').value, expected_attendance: Number(document.getElementById('fc-a').value), day_of_week: 'Friday', weather: document.getElementById('fc-w').value, safety_buffer_pct: 5 }) });
        toast(`Updated estimate: ${r.predicted_qty} predicted · ${r.suggested_prep_qty} suggested prep`);
      });
      return;
    }

    if (path === '/donor/profile') return renderProfile(user, '/api/donor/profile', ['name', 'phone', 'organization_name', 'organization_type', 'address']);
    if (path === '/donor/notifications') return renderNotifs(user, '/api/donor/notifications');

    // ==================== RECEIVER ====================
    if (path === '/receiver/dashboard') {
      const d = await api('/api/receiver/dashboard');
      const k = d.kpis;
      renderShell(user, 'Dashboard', `
        <div class="greeting-row">
          <div><h2>Welcome back, ${first}</h2><p>${esc(user.organization_name || 'NGO Partner')} · ${k.capacity_remaining_kg} kg receiving capacity available.</p></div>
          <a href="/receiver/available-food" class="btn btn-accent">${ICON.heart}<span>Find Available Food</span></a>
        </div>
        <div class="kpi-grid">
          ${kpiCard('Available Donations', k.available_donations, 'Ready to claim', ICON.heart)}
          ${kpiCard('Active Claims', k.active_claims, 'Upcoming pickups', ICON.clock)}
          ${kpiCard('Completed Donations', k.delivered_claims, 'Delivered safely', ICON.check)}
          ${kpiCard('Food Received', `${k.received_kg} kg`, `${k.capacity_remaining_kg} kg capacity free`, ICON.box)}
        </div>
        <div class="panel">
          <div class="panel-head"><div><h3>Your Recent Claims</h3><p>Share your 6-digit handover code only when food arrives safely.</p></div><a href="/receiver/claims" class="btn btn-outline btn-sm">Manage claims</a></div>
          ${donTable(d.recent_claims)}
        </div>
      `, k.unread_notifications > 0, 'Search claims…');
      wireCopyCodeButtons();
      return;
    }

    if (path === '/receiver/available-food') {
      const d = await api('/api/receiver/available-food');
      const defaultDropoff = user.address || '';
      const dropoffCoordsById = new Map();
      renderShell(user, 'Available Food', d.donations.length ? `
        <div class="notice"><strong>Flexible Claiming &amp; Delivery Location:</strong> Choose how many kg you need and pick where to deliver from the location recommendations.</div>
        <div class="card-grid">
          ${d.donations.map((x) => `
            <article class="food-card" data-searchable>
              <div class="food-thumb">
                <img src="${getDishImg(x)}" alt="${esc(x.title)}" loading="lazy" />
                ${badge(x.status)}
              </div>
              <div class="food-body">
                <h3>${esc(x.title)}</h3>
                <div class="food-meta-strong">
                  <span>${esc(x.donor_org)}</span>
                  <span>·</span>
                  <strong>${x.quantity_kg} kg</strong>
                  <span>(${x.portions} plates)</span>
                </div>
                <div class="tags">${x.dietary_tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
                <div class="partial-claim-bar">
                  <div class="partial-claim-head">
                    <label for="qty-${x.id}">Claim Quantity</label>
                    <span class="partial-est" id="est-${x.id}">≈ ${x.portions} plates</span>
                  </div>
                  <div class="partial-claim-row">
                    <input type="number" class="partial-qty-input" id="qty-${x.id}" data-claim-qty="${x.id}" data-max-kg="${x.quantity_kg}" data-max-plates="${x.portions}" min="0.5" max="${x.quantity_kg}" step="0.5" value="${x.quantity_kg}" />
                    <span class="partial-qty-unit">of <strong>${x.quantity_kg} kg</strong> available</span>
                  </div>
                  <div style="display:grid;gap:5px;padding-top:6px;border-top:1px solid var(--border)">
                    <label for="drop-${x.id}" style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em">Delivery Location</label>
                    <div class="loc-suggest-wrap">
                      <div class="loc-input-row">
                        <input type="text" class="loc-mini-input" id="drop-${x.id}" data-drop-addr="${x.id}" value="${esc(defaultDropoff)}" placeholder="Type area or choose suggestion..." autocomplete="off" />
                        <button type="button" class="loc-mini-btn" data-drop-gps="${x.id}">GPS</button>
                      </div>
                      <div class="loc-suggest-list" id="drop-sug-${x.id}" hidden></div>
                    </div>
                  </div>
                </div>
                <div class="food-foot">
                  <span class="sub" style="margin:0">Pickup: <strong>${esc(x.pickup_window)}</strong></span>
                  <button type="button" class="btn btn-accent btn-sm" data-claim="${x.id}">Claim ${x.quantity_kg} kg</button>
                </div>
              </div>
            </article>`).join('')}
        </div>
      ` : emptyBox('No available donations right now', 'Check back soon — donors are notified when you need capacity.', '', ICON.heart), false, 'Search available food…');
      d.donations.forEach((x) => {
        attachLocationSuggest(
          document.getElementById(`drop-${x.id}`),
          document.getElementById(`drop-sug-${x.id}`),
          (loc) => dropoffCoordsById.set(x.id, { lat: loc.lat, lng: loc.lng })
        );
      });
      document.querySelectorAll('[data-drop-gps]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.dropGps;
          if (!navigator.geolocation) return toast('Browser geolocation not supported.', true);
          btn.disabled = true;
          btn.textContent = '…';
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              dropoffCoordsById.set(id, {
                lat: Number(pos.coords.latitude.toFixed(6)),
                lng: Number(pos.coords.longitude.toFixed(6)),
              });
              btn.textContent = 'GPS ✓';
              btn.disabled = false;
              toast('Delivery GPS pinned!');
            },
            () => { toast('GPS denied — pick from suggestions.', true); btn.textContent = 'GPS'; btn.disabled = false; },
            { enableHighAccuracy: true, timeout: 8000 }
          );
        });
      });
      document.querySelectorAll('[data-claim-qty]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const id = inp.dataset.claimQty;
          const maxKg = Number(inp.dataset.maxKg || 1);
          const maxPlates = Number(inp.dataset.maxPlates || 1);
          const val = Number(inp.value);
          const btn = document.querySelector(`[data-claim="${id}"]`);
          const est = document.getElementById(`est-${id}`);
          if (val > 0 && val <= maxKg) {
            const plates = val >= maxKg ? maxPlates : Math.max(1, Math.round(maxPlates * (val / maxKg)));
            if (est) est.textContent = `≈ ${plates} plates`;
            if (btn) btn.textContent = `Claim ${val} kg`;
          } else {
            if (est) est.textContent = `Max ${maxKg} kg`;
            if (btn) btn.textContent = 'Invalid qty';
          }
        });
      });
      document.querySelectorAll('[data-claim]').forEach((b) => b.addEventListener('click', async () => {
        const id = b.dataset.claim;
        const inp = document.querySelector(`[data-claim-qty="${id}"]`);
        const reqKg = inp ? Number(inp.value) : null;
        const maxKg = inp ? Number(inp.dataset.maxKg) : null;
        if (inp && (!Number.isFinite(reqKg) || reqKg <= 0 || reqKg > maxKg)) {
          toast(`Enter a valid quantity between 0.5 and ${maxKg} kg.`, true);
          inp.focus();
          return;
        }
        try {
          const payload = reqKg !== null ? { requested_kg: reqKg } : {};
          const addrEl = document.querySelector(`[data-drop-addr="${id}"]`);
          const dropAddr = addrEl?.value.trim();
          if (dropAddr) payload.dropoff_address = dropAddr;
          const dc = dropoffCoordsById.get(id);
          if (dc) {
            payload.dropoff_lat = dc.lat;
            payload.dropoff_lng = dc.lng;
          }
          const res = await api(`/api/receiver/donations/${id}/claim`, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          const remMsg = res.remaining_available_kg > 0 ? ` (${res.remaining_available_kg} kg still available for others)` : '';
          toast(`Claimed ${res.quantity_kg} kg! Code: ${res.delivery_code}${remMsg}`);
          renderRoute(user);
        } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/receiver/claims') {
      const d = await api('/api/receiver/claims');
      renderShell(user, 'My Claims', `
        <div class="notice"><strong>Safe Handover Code:</strong> Share the 6-digit code with the rider <strong>only after</strong> you receive your food safely. The rider must enter it to complete delivery.</div>
        <div class="panel">
          <div class="panel-head"><div><h3>Organization Claims</h3><p>Track delivery codes, full assigned rider details, pickup address, and receipt confirmation.</p></div></div>
          ${d.claims.length ? `<div class="table-wrap"><table><thead><tr><th>Donation</th><th>Status</th><th>Handover Code</th><th>Assigned Rider &amp; Pickup</th><th>Action</th></tr></thead><tbody>
            ${d.claims.map((x) => `
              <tr data-searchable>
                <td><strong>${esc(x.title)}</strong><span class="sub">${esc(x.id)}${x.parent_donation_id ? ` (split from ${esc(x.parent_donation_id)})` : ''} · <strong>${x.quantity_kg} kg</strong> (${x.portions} plates)</span><span class="sub">Pickup: ${esc(x.pickup_address || '')}</span>${x.pickup_address ? `<a class="map-link-inline" href="${gmapDirUrl('', x.pickup_address)}" target="_blank" rel="noopener">Open pickup on Google Maps ↗</a>` : ''}</td>
                <td>${badge(x.status)}${x.delivery_verified ? `<span class="badge-verified">✓ Code Verified</span>` : ''}</td>
                <td>${x.delivery_code ? handoverBadge(x.delivery_code) : (x.delivery_verified ? `<span class="sub">Used &amp; verified</span>` : `<span class="sub">—</span>`)}</td>
                <td>${riderInfoCard(x.assigned_rider)}</td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button type="button" class="btn btn-outline btn-sm" data-track-claim="${x.id}">Track Live</button>
                    ${x.status === 'CLAIMED' ? `<button type="button" class="btn btn-danger btn-sm" data-rel="${x.id}">Release</button>` : ''}
                    ${x.status === 'DELIVERED' && !x.receipt_note ? `<button type="button" class="btn btn-accent btn-sm" data-cfm="${x.id}">Confirm receipt</button>` : ''}
                  </div>
                  ${x.receipt_note ? `<span class="sub">Logged ${x.delivery_temp_c ?? ''}°C</span>` : ''}
                </td>
              </tr>`).join('')}
          </tbody></table></div>` : emptyBox('No claims yet', 'Browse Available Food to claim surplus batches for your organization.', `<a href="/receiver/available-food" class="btn btn-accent btn-sm">Find Available Food</a>`)}
        </div>
      `, false, 'Search claims…');
      wireCopyCodeButtons();
      document.querySelectorAll('[data-track-claim]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.trackClaim;
        const item = d.claims.find((x) => x.id === id);
        if (item) openLiveTrackingModal(item, () => api(`/api/receiver/claims/${id}`));
      }));
      document.querySelectorAll('[data-rel]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/receiver/donations/${b.dataset.rel}/release`, { method: 'POST' }); toast('Claim released.'); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      document.querySelectorAll('[data-cfm]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/receiver/claims/${b.dataset.cfm}/confirm-receipt`, { method: 'POST', body: JSON.stringify({ temp_c: 55.0, note: 'Received safely' }) }); toast('Receipt confirmed.'); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/receiver/profile') return renderProfile(user, '/api/receiver/profile', ['name', 'phone', 'organization_name', 'address', 'capacity_kg', 'operating_hours']);
    if (path === '/receiver/notifications') return renderNotifs(user, '/api/receiver/notifications');

    // ==================== RIDER ====================
    if (path === '/rider/dashboard') {
      const d = await api('/api/rider/dashboard');
      const k = d.kpis;
      renderShell(user, 'Dashboard', `
        <div class="greeting-row">
          <div><h2>Ready to deliver, ${first}?</h2><p>${esc(user.vehicle_type || 'Delivery Partner')} · Every pickup moves good food to someone who needs it.</p></div>
          <a href="/rider/tasks" class="btn btn-accent">${ICON.bike}<span>View Pickup Tasks</span></a>
        </div>
        <div class="kpi-grid">
          ${kpiCard('Available Tasks', k.open_tasks, 'Claimed & ready for pickup', ICON.bike)}
          ${kpiCard('Active Delivery', k.active_deliveries, 'In progress', ICON.clock)}
          ${kpiCard('Completed Deliveries', k.completed_deliveries, 'Verified drops', ICON.check)}
          ${kpiCard('Food Delivered', `${k.kg_delivered} kg`, 'Total carried', ICON.box)}
        </div>
        <div class="panel">
          <div class="panel-head"><div><h3>Active Delivery — Food &amp; Timeline</h3></div><a href="/rider/active-delivery" class="btn btn-outline btn-sm">Open tracker</a></div>
          ${d.active.length ? d.active.map((x) => {
            const step = x.status === 'RIDER_ASSIGNED' ? 1 : x.status === 'PICKED_UP' ? 2 : 3;
            return `<div style="margin-bottom:18px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px">
                <strong>${esc(x.id)} · ${esc(x.donor_contact?.org || x.donor_org || 'Donor')} → ${esc(x.receiver_contact?.org || x.receiver_org || 'Receiver')}</strong>
                ${badge(x.status)}
              </div>
              ${foodDetailsBlock(x)}
              <div class="timeline">
                <div class="t-step is-done"><strong>1. Assigned</strong>Accepted</div>
                <div class="t-step ${step >= 2 ? 'is-done' : ''}"><strong>2. Picked Up</strong>Kitchen handoff</div>
                <div class="t-step ${step >= 3 ? 'is-done' : ''}"><strong>3. In Transit</strong>En route</div>
                <div class="t-step"><strong>4. Delivered</strong>Drop-off</div>
              </div>
            </div>`;
          }).join('') : emptyBox('No active delivery', 'Accept a pickup task to see the food batch and live step-by-step tracking.', `<a href="/rider/tasks" class="btn btn-accent btn-sm">View Pickup Tasks</a>`, ICON.bike)}
        </div>
      `, k.unread_notifications > 0);
      return;
    }

    if (path === '/rider/tasks') {
      const d = await api('/api/rider/tasks');
      const ready = d.tasks || [];
      const awaiting = d.awaiting_claim || [];
      const selected = new Set();
      const allById = new Map();
      ready.forEach((t) => allById.set(t.id, { ...t, _ready: true }));
      awaiting.forEach((a) => allById.set(a.id, { ...a, _ready: false }));

      const readyHtml = ready.length
        ? `<div class="card-grid">${ready.map((t) => `
            <article class="food-card is-clickable" data-searchable data-open-task="${t.id}" data-card-id="${t.id}" role="button" tabindex="0">
              <div class="food-thumb">
                <img src="${getDishImg(t)}" alt="${esc(t.title)}" loading="lazy" />
                ${badge(t.status)}
                <label class="task-select-pill" title="Select for batch pickup">
                  <input type="checkbox" data-sel-task="${t.id}" />
                  <span>Select</span>
                </label>
              </div>
              <div class="food-body">
                <h3>${esc(t.title)}</h3>
                <span class="sub"><strong>${esc(t.id)}</strong> · ${esc(t.category || 'Prepared Food')}</span>
                <span class="sub"><strong>${t.quantity_kg} kg (${t.portions} plates)</strong> · ${esc(t.storage_required || 'Ambient')}</span>
                <span class="sub">${esc(t.pickup_area)} → ${esc(t.dropoff_area)} · ${t.distance_km} km</span>
                ${(t.dietary_tags || []).length ? `<div class="tags">${t.dietary_tags.map((tg) => `<span class="tag">${esc(tg)}</span>`).join('')}</div>` : ''}
                <div class="food-foot">
                  <span class="sub">${esc(t.pickup_window)}</span>
                  <button type="button" class="btn btn-accent btn-sm" data-acc="${t.id}">Accept Order</button>
                </div>
              </div>
            </article>`).join('')}</div>`
        : emptyBox('No claimed pickups ready right now', 'Once an NGO claims one of the donations below, Accept Order unlocks here automatically.', '', ICON.bike);

      const awaitingHtml = awaiting.length
        ? `
          <div class="section-label-row">
            <h3>Food Donations Awaiting NGO Claim (${awaiting.length})</h3>
            <span class="sub">Click any card to inspect status, food details &amp; map area</span>
          </div>
          <div class="card-grid">
            ${awaiting.map((a) => `
              <article class="food-card is-clickable" data-searchable data-open-task="${a.id}" role="button" tabindex="0">
                <div class="food-thumb">
                  <img src="${getDishImg(a)}" alt="${esc(a.title)}" loading="lazy" />
                  <span class="badge b-AWAITING">Awaiting NGO</span>
                </div>
                <div class="food-body">
                  <h3>${esc(a.title)}</h3>
                  <span class="sub"><strong>${esc(a.id)}</strong> · ${esc(a.donor_org || 'Kitchen Partner')} · ${esc(a.category || 'Food')}</span>
                  <span class="sub"><strong>${a.quantity_kg} kg (${a.portions} plates)</strong> · ${esc(a.storage_required || 'Ambient')}</span>
                  <span class="sub">Area: ${esc(a.pickup_area)} · Window: ${esc(a.pickup_window)}</span>
                  ${(a.dietary_tags || []).length ? `<div class="tags">${a.dietary_tags.map((tg) => `<span class="tag">${esc(tg)}</span>`).join('')}</div>` : ''}
                  <div class="food-foot">
                    <span class="sub">Needs NGO claim first</span>
                    <button type="button" class="btn btn-outline btn-sm" data-open-task="${a.id}">View Details</button>
                  </div>
                </div>
              </article>`).join('')}
          </div>
        `
        : '';

      renderShell(user, 'Pickup Tasks', `
        <div class="section-label-row" style="margin-top:0">
          <h3>Ready for Pickup (${ready.length})</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${ready.length > 1 ? `<button type="button" class="btn btn-outline btn-sm" id="select-all-tasks">Select All</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="tasks-refresh-btn">Refresh Queue</button>
          </div>
        </div>
        <div class="batch-bar" id="batch-bar" hidden>
          <div class="batch-bar-meta">
            <strong id="batch-count">0 orders selected</strong>
            <span class="sub" style="margin:0">One rider can carry &amp; deliver multiple orders independently.</span>
          </div>
          <div class="batch-bar-actions">
            <button type="button" class="btn btn-outline btn-sm" id="batch-clear-btn">Clear</button>
            <button type="button" class="btn btn-accent btn-sm" id="batch-accept-btn">Accept Selected Orders</button>
          </div>
        </div>
        ${readyHtml}
        ${awaitingHtml}
        <div class="task-modal-backdrop" id="task-modal" hidden>
          <div class="task-modal" role="dialog" aria-modal="true" aria-labelledby="tm-title">
            <div class="task-modal-hero">
              <img id="tm-img" src="/assets/dish-north-thali.jpg" alt="" />
              <button type="button" class="task-modal-close" id="tm-close" aria-label="Close">×</button>
            </div>
            <div class="task-modal-body" id="tm-body"></div>
          </div>
        </div>
      `, false, 'Search food or area…');

      const batchBar = document.getElementById('batch-bar');
      const batchCount = document.getElementById('batch-count');
      const modal = document.getElementById('task-modal');
      const modalImg = document.getElementById('tm-img');
      const modalBody = document.getElementById('tm-body');

      function syncBatchUI() {
        const n = selected.size;
        if (batchBar) batchBar.hidden = n === 0;
        if (batchCount) batchCount.textContent = `${n} ${n === 1 ? 'order' : 'orders'} selected`;
        const btn = document.getElementById('batch-accept-btn');
        if (btn) btn.textContent = `Accept ${n} ${n === 1 ? 'Order' : 'Orders'}`;
        document.querySelectorAll('[data-card-id]').forEach((c) => {
          c.classList.toggle('is-selected', selected.has(c.dataset.cardId));
        });
      }

      async function acceptTask(taskId) {
        try {
          await api(`/api/rider/tasks/${taskId}/accept`, { method: 'POST' });
          toast('Order accepted! Opening active delivery…');
          window.location.href = '/rider/active-delivery';
        } catch (e) {
          toast(e.message, true);
        }
      }

      async function acceptBatch(ids) {
        try {
          const res = await api('/api/rider/tasks/accept-batch', {
            method: 'POST',
            body: JSON.stringify({ donation_ids: ids }),
          });
          const okN = (res.accepted_ids || []).length;
          const skipN = (res.skipped || []).length;
          if (!okN) {
            toast('No selected tasks were available anymore.', true);
            return renderRoute(user);
          }
          toast(`Accepted ${okN} ${okN === 1 ? 'order' : 'orders'}${skipN ? ` (${skipN} skipped)` : ''}! Opening route…`);
          window.location.href = '/rider/active-delivery';
        } catch (e) {
          toast(e.message, true);
        }
      }

      function closeModal() {
        if (modal) modal.hidden = true;
      }

      function openModalFor(id) {
        const item = allById.get(id);
        if (!item || !modal) return;
        modalImg.src = getDishImg(item);
        modalImg.alt = item.title;
        const routeText = item._ready
          ? `${item.pickup_area || 'Bengaluru'} → ${item.dropoff_area || 'Bengaluru'} (${item.distance_km} km)`
          : `${item.pickup_area || 'Bengaluru'} (Drop-off assigned after NGO claim)`;
        const mapUrl = item._ready
          ? gmapRouteEmbed(`${item.pickup_area}, Bengaluru`, `${item.dropoff_area}, Bengaluru`)
          : gmapPlaceEmbed(`${item.pickup_area || 'Bengaluru'}, Bengaluru`);
        const mapExt = item._ready
          ? gmapDirUrl(`${item.pickup_area}, Bengaluru`, `${item.dropoff_area}, Bengaluru`)
          : gmapDirUrl(`${item.pickup_area || 'Bengaluru'}, Bengaluru`, '');
        const tempStr = item.temp_c !== undefined && item.temp_c !== null ? ` · ${item.temp_c}°C` : '';
        modalBody.innerHTML = `
          <div class="task-modal-title-row">
            <div>
              <h3 id="tm-title">${esc(item.title)}</h3>
              <span class="sub">${esc(item.id)} · ${esc(item.donor_org || 'Kitchen Partner')}</span>
            </div>
            ${item._ready ? badge(item.status) : `<span class="badge b-AWAITING">Awaiting NGO</span>`}
          </div>
          <div class="task-modal-grid">
            <div><span>Category</span><strong>${esc(item.category || 'Prepared Food')}</strong></div>
            <div><span>Quantity</span><strong>${item.quantity_kg} kg (${item.portions} plates)</strong></div>
            <div><span>Storage</span><strong>${esc(item.storage_required || 'Ambient')}${tempStr}</strong></div>
            <div><span>Pickup Window</span><strong>${esc(item.pickup_window || 'TBD')}</strong></div>
            <div style="grid-column:1 / -1"><span>Route</span><strong>${esc(routeText)}</strong></div>
          </div>
          <iframe class="gmap-frame gmap-frame-sm" src="${mapUrl}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Google Map preview"></iframe>
          ${(item.dietary_tags || []).length ? `<div class="tags">${item.dietary_tags.map((tg) => `<span class="tag">${esc(tg)}</span>`).join('')}</div>` : ''}
          <div class="timeline" style="margin-block:4px">
            <div class="t-step is-done"><strong>1. Listed</strong>By donor</div>
            <div class="t-step ${item._ready ? 'is-done' : ''}"><strong>2. Claimed</strong>By NGO</div>
            <div class="t-step"><strong>3. Pickup</strong>By rider</div>
            <div class="t-step"><strong>4. Delivered</strong>Complete</div>
          </div>
          ${item._ready
            ? `<div class="notice" style="margin-bottom:0">Accepting unlocks exact street addresses and donor/receiver contact numbers. You can accept multiple orders together!</div>`
            : `<div class="notice" style="margin-bottom:0"><strong>Waiting for NGO Claim:</strong> Once an NGO claims this batch in the Receiver Portal, the <strong>Accept Order</strong> button unlocks here automatically.</div>`
          }
          <div class="task-modal-actions">
            <a href="${mapExt}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Open in Google Maps ↗</a>
            <button type="button" class="btn btn-outline btn-sm" id="tm-cancel-btn">Close</button>
            ${item._ready
              ? `<button type="button" class="btn btn-accent btn-sm" id="tm-accept-btn">Accept Order</button>`
              : `<button type="button" class="btn btn-accent btn-sm" id="tm-refresh-btn">Refresh Status</button>`
            }
          </div>
        `;
        modal.hidden = false;
        document.getElementById('tm-cancel-btn')?.addEventListener('click', closeModal);
        document.getElementById('tm-accept-btn')?.addEventListener('click', () => acceptTask(item.id));
        document.getElementById('tm-refresh-btn')?.addEventListener('click', () => { closeModal(); renderRoute(user); });
      }

      document.querySelectorAll('[data-sel-task]').forEach((cb) => {
        cb.addEventListener('click', (e) => e.stopPropagation());
        cb.addEventListener('change', () => {
          if (cb.checked) selected.add(cb.dataset.selTask);
          else selected.delete(cb.dataset.selTask);
          syncBatchUI();
        });
      });
      document.getElementById('select-all-tasks')?.addEventListener('click', () => {
        document.querySelectorAll('[data-sel-task]').forEach((cb) => {
          cb.checked = true;
          selected.add(cb.dataset.selTask);
        });
        syncBatchUI();
      });
      document.getElementById('batch-clear-btn')?.addEventListener('click', () => {
        selected.clear();
        document.querySelectorAll('[data-sel-task]').forEach((cb) => { cb.checked = false; });
        syncBatchUI();
      });
      document.getElementById('batch-accept-btn')?.addEventListener('click', () => {
        if (selected.size) acceptBatch(Array.from(selected));
      });
      document.getElementById('tasks-refresh-btn')?.addEventListener('click', () => renderRoute(user));
      document.getElementById('tm-close')?.addEventListener('click', closeModal);
      modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

      document.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        acceptTask(b.dataset.acc);
      }));

      document.querySelectorAll('[data-open-task]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-acc]') || e.target.closest('.task-select-pill')) return;
          e.stopPropagation();
          openModalFor(el.dataset.openTask);
        });
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openModalFor(el.dataset.openTask);
          }
        });
      });
      return;
    }

    if (path === '/rider/active-delivery') {
      const d = await api('/api/rider/active-delivery');
      const deliveries = d.deliveries || [];
      const sum = d.summary || {
        order_count: deliveries.length,
        total_kg: deliveries.reduce((s, x) => s + Number(x.quantity_kg || 0), 0),
        total_portions: deliveries.reduce((s, x) => s + Number(x.portions || 0), 0),
        assigned_count: deliveries.filter((x) => x.status === 'RIDER_ASSIGNED').length,
      };
      const firstDel = deliveries[0];
      const fullRouteUrl = deliveries.length ? gmapMultiStopUrl(deliveries) : '';

      const summaryBar = deliveries.length ? `
        <div class="batch-bar">
          <div class="batch-bar-meta">
            <strong>${sum.order_count} Active ${sum.order_count === 1 ? 'Order' : 'Orders'}</strong>
            <span>${sum.total_kg} kg · ${sum.total_portions} plates total</span>
          </div>
          <div class="batch-bar-actions">
            <a href="${fullRouteUrl}" target="_blank" rel="noopener" class="btn btn-accent btn-sm">Open Full Route in Google Maps ↗</a>
            ${sum.assigned_count >= 2 ? `<button type="button" class="btn btn-outline btn-sm" id="pickup-all-btn">Confirm All Pickups (${sum.assigned_count})</button>` : ''}
            <a href="/rider/tasks" class="btn btn-outline btn-sm">+ Add More Orders</a>
          </div>
        </div>
        <div class="map-panel" id="rider-map-panel">
          <div class="map-panel-head">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <strong style="font-size:0.9rem">Live Route Map</strong>
              <div class="map-chip-row">
                ${deliveries.map((x, idx) => `<button type="button" class="map-chip ${idx === 0 ? 'is-active' : ''}" data-map-id="${x.id}">${esc(x.id)}</button>`).join('')}
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <a id="map-open-link" href="${gmapDirUrl(firstDel.pickup_address, firstDel.dropoff_address)}" target="_blank" rel="noopener" class="map-link-inline" style="margin:0">Navigate ↗</a>
              <button type="button" class="btn btn-outline btn-sm" id="toggle-map-btn">Hide Map</button>
            </div>
          </div>
          <iframe id="rider-gmap-iframe" class="gmap-frame" src="${gmapRouteEmbed(firstDel.pickup_address, firstDel.dropoff_address)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Google Maps Delivery Route"></iframe>
        </div>
        <div class="filter-pills">
          <button type="button" class="filter-pill is-active" data-status-filter="ALL">All (${deliveries.length})</button>
          <button type="button" class="filter-pill" data-status-filter="RIDER_ASSIGNED">Assigned (${deliveries.filter((x) => x.status === 'RIDER_ASSIGNED').length})</button>
          <button type="button" class="filter-pill" data-status-filter="PICKED_UP">Picked Up (${deliveries.filter((x) => x.status === 'PICKED_UP').length})</button>
          <button type="button" class="filter-pill" data-status-filter="IN_TRANSIT">In Transit (${deliveries.filter((x) => x.status === 'IN_TRANSIT').length})</button>
        </div>
      ` : '';

      renderShell(user, 'Active Delivery', deliveries.length ? `${summaryBar}${deliveries.map((x) => {
        const step = x.status === 'RIDER_ASSIGNED' ? 1 : x.status === 'PICKED_UP' ? 2 : 3;
        return `<div class="panel" data-delivery-card data-status="${x.status}">
          <div class="panel-head">
            <div>
              <h3>${esc(x.id)} · Delivery Batch</h3>
              <p>${esc(x.pickup_address)} → ${esc(x.dropoff_address)}</p>
              <a class="map-link-inline" href="${gmapDirUrl(x.pickup_address, x.dropoff_address)}" target="_blank" rel="noopener">Open directions in Google Maps ↗</a>
            </div>
            ${badge(x.status)}
          </div>
          ${foodDetailsBlock(x)}
          <p class="sub" style="margin:0 0 12px">Donor: <strong>${esc(x.donor_contact?.org || x.donor_org || '')}</strong> (${esc(x.donor_contact?.name || '')} · ${esc(x.donor_contact?.phone || '')}) · Receiver: <strong>${esc(x.receiver_contact?.org || x.receiver_org || '')}</strong> (${esc(x.receiver_contact?.phone || '')})</p>
          <div class="timeline">
            <div class="t-step is-done"><strong>1. Assigned</strong>Ready</div>
            <div class="t-step ${step >= 2 ? 'is-done' : ''}"><strong>2. Picked Up</strong>Kitchen</div>
            <div class="t-step ${step >= 3 ? 'is-done' : ''}"><strong>3. In Transit</strong>On the way</div>
            <div class="t-step"><strong>4. Delivered</strong>Complete</div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <button type="button" class="btn btn-outline btn-sm" data-gps-share="${x.id}">Share Live GPS</button>
            <button type="button" class="btn btn-outline btn-sm" data-gps-demo="${x.id}">Simulate GPS Move</button>
            ${x.live_location ? `<span class="gps-badge"><i class="gps-dot"></i>Live ${x.live_location.lat.toFixed(4)}, ${x.live_location.lng.toFixed(4)}</span>` : ''}
            ${x.status === 'RIDER_ASSIGNED' ? `<button type="button" class="btn btn-accent btn-sm" data-st="${x.id}" data-next="PICKED_UP">Confirm Pickup</button><button type="button" class="btn btn-outline btn-sm" data-st="${x.id}" data-next="CLAIMED">Return to queue</button>` : ''}
            ${x.status === 'PICKED_UP' ? `<button type="button" class="btn btn-accent btn-sm" data-st="${x.id}" data-next="IN_TRANSIT">Start Transit</button>` : ''}
            ${x.status === 'IN_TRANSIT' ? `
              <div class="handover-verify-bar">
                <div style="flex:1;min-width:180px">
                  <strong style="font-size:0.84rem;display:block">Verify Safe Handover</strong>
                  <span class="sub">Ask receiver for their 6-digit handover code upon arrival</span>
                </div>
                <input type="text" class="handover-input" data-code-for="${x.id}" inputmode="numeric" maxlength="6" placeholder="000000" aria-label="Receiver handover code" />
                <button type="button" class="btn btn-accent btn-sm" data-st="${x.id}" data-next="DELIVERED">Confirm Delivery</button>
              </div>
            ` : ''}
          </div>
        </div>`;
      }).join('')}` : emptyBox('No active deliveries', 'Accept one or more tasks from Pickup Tasks to build your delivery route.', `<a href="/rider/tasks" class="btn btn-accent btn-sm">View Pickup Tasks</a>`, ICON.bike));

      const mapFrame = document.getElementById('rider-gmap-iframe');
      const mapLink = document.getElementById('map-open-link');
      document.querySelectorAll('[data-map-id]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const item = deliveries.find((x) => x.id === chip.dataset.mapId);
          if (!item || !mapFrame) return;
          document.querySelectorAll('[data-map-id]').forEach((c) => c.classList.remove('is-active'));
          chip.classList.add('is-active');
          mapFrame.src = gmapRouteEmbed(item.pickup_address, item.dropoff_address);
          if (mapLink) mapLink.href = gmapDirUrl(item.pickup_address, item.dropoff_address);
        });
      });

      document.getElementById('toggle-map-btn')?.addEventListener('click', (e) => {
        if (!mapFrame) return;
        const hide = mapFrame.style.display !== 'none';
        mapFrame.style.display = hide ? 'none' : 'block';
        e.currentTarget.textContent = hide ? 'Show Map' : 'Hide Map';
      });

      document.querySelectorAll('[data-status-filter]').forEach((pill) => {
        pill.addEventListener('click', () => {
          const f = pill.dataset.statusFilter;
          document.querySelectorAll('[data-status-filter]').forEach((p) => p.classList.toggle('is-active', p === pill));
          document.querySelectorAll('[data-delivery-card]').forEach((card) => {
            card.style.display = f === 'ALL' || card.dataset.status === f ? '' : 'none';
          });
        });
      });

      document.getElementById('pickup-all-btn')?.addEventListener('click', async () => {
        const assigned = deliveries.filter((x) => x.status === 'RIDER_ASSIGNED');
        let ok = 0;
        for (const item of assigned) {
          try {
            await api(`/api/rider/deliveries/${item.id}/status`, { method: 'POST', body: JSON.stringify({ status: 'PICKED_UP' }) });
            ok++;
          } catch { /* continue */ }
        }
        toast(`Marked ${ok} orders as PICKED_UP!`);
        renderRoute(user);
      });

      document.querySelectorAll('[data-gps-share]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.gpsShare;
        if (!navigator.geolocation) {
          toast('Browser geolocation not supported — use Simulate GPS Move.', true);
          return;
        }
        b.disabled = true;
        b.textContent = 'Sharing GPS…';
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const updated = await api(`/api/rider/deliveries/${id}/location`, {
                method: 'POST',
                body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
              });
              toast(`Live GPS updated (${updated.live_location.lat.toFixed(4)}, ${updated.live_location.lng.toFixed(4)})`);
              if (mapFrame) mapFrame.src = gmapPinEmbed(updated.live_location.lat, updated.live_location.lng);
              renderRoute(user);
            } catch (err) { toast(err.message, true); b.disabled = false; b.textContent = 'Share Live GPS'; }
          },
          () => { toast('Location permission denied — use Simulate GPS Move to demo.', true); b.disabled = false; b.textContent = 'Share Live GPS'; },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      }));

      document.querySelectorAll('[data-gps-demo]').forEach((b) => b.addEventListener('click', async () => {
        const id = b.dataset.gpsDemo;
        const item = deliveries.find((x) => x.id === id);
        const baseLat = item?.live_location?.lat ?? 12.9716;
        const baseLng = item?.live_location?.lng ?? 77.6245;
        const nextLat = Number((baseLat + (Math.random() - 0.35) * 0.008).toFixed(6));
        const nextLng = Number((baseLng + (Math.random() - 0.35) * 0.008).toFixed(6));
        try {
          const updated = await api(`/api/rider/deliveries/${id}/location`, {
            method: 'POST',
            body: JSON.stringify({ lat: nextLat, lng: nextLng }),
          });
          toast(`Simulated GPS ping sent (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)}) — Donor, Receiver & Admin updated!`);
          if (mapFrame) mapFrame.src = gmapPinEmbed(updated.live_location.lat, updated.live_location.lng);
          renderRoute(user);
        } catch (err) { toast(err.message, true); }
      }));

      document.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', async () => {
        const next = b.dataset.next;
        const payload = { status: next };
        if (next === 'DELIVERED') {
          const inp = document.querySelector(`[data-code-for="${b.dataset.st}"]`);
          const code = (inp?.value || '').replace(/\D/g, '');
          if (code.length !== 6) {
            toast('Enter the 6-digit delivery code from the receiver.', true);
            inp?.focus();
            return;
          }
          payload.delivery_code = code;
        }
        try {
          await api(`/api/rider/deliveries/${b.dataset.st}/status`, { method: 'POST', body: JSON.stringify(payload) });
          toast(next === 'DELIVERED' ? 'Handover verified & delivered!' : `Updated to ${next}`);
          renderRoute(user);
        } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/rider/history') {
      const d = await api('/api/rider/history');
      renderShell(user, 'Delivery History', `<div class="panel">${donTable(d.history, false, true)}</div>`, false, 'Search history…');
      return;
    }

    if (path === '/rider/profile') return renderProfile(user, '/api/rider/profile', ['name', 'phone', 'address', 'vehicle_type', 'availability']);
    if (path === '/rider/notifications') return renderNotifs(user, '/api/rider/notifications');

    // ==================== ADMIN ====================
    if (path === '/admin/dashboard') {
      const d = await api('/api/admin/dashboard');
      const k = d.kpis;
      renderShell(user, 'Platform Overview', `
        <div class="greeting-row">
          <div><h2>Good day, ${first}</h2><p>Platform-wide visibility across Donors, Receivers, and Riders.</p></div>
          <a href="/admin/donations" class="btn btn-accent">${ICON.shield}<span>Pending Reviews (${k.review_required})</span></a>
        </div>
        <div class="notice"><strong>Operational Note:</strong> ${esc(d.disclaimer)}</div>
        <div class="kpi-grid">
          ${kpiCard('Total Users', k.total_users, `${k.donors} Donors · ${k.receivers} NGOs · ${k.riders} Riders`, ICON.users)}
          ${kpiCard('Pending Reviews', k.review_required, `${k.total_donations} total donations`, ICON.shield)}
          ${kpiCard('Active Deliveries', k.active_deliveries, 'In dispatch pipeline', ICON.bike)}
          ${kpiCard('Food Rescued', `${k.delivered_kg} kg`, 'Completed deliveries', ICON.check)}
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Platform Activity</h3></div>
          ${d.recent_activity.map((a) => `<div class="activity-item"><i class="act-dot"></i><div><strong>${esc(a.title)}</strong> <span class="badge b-ACTIVE">${esc(a.role)}</span><span class="sub">${esc(a.desc)}</span></div></div>`).join('')}
        </div>
      `);
      return;
    }

    if (path === '/admin/users') {
      const d = await api('/api/admin/users');
      renderShell(user, 'Registered Users', `
        <div class="panel"><div class="table-wrap"><table>
          <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${d.users.map((u) => `<tr data-searchable>
            <td><strong>${esc(u.name)}</strong><span class="sub">${esc(u.organization_name || u.vehicle_type || '')}</span></td>
            <td>${esc(u.email)}</td>
            <td><strong>${esc(u.role)}</strong></td>
            <td>${badge(u.status)}</td>
            <td>${u.id !== user.id ? `<button type="button" class="btn btn-outline btn-sm" data-usr="${u.id}" data-next="${u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'}">${u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</button>` : '<span class="sub">Current admin</span>'}</td>
          </tr>`).join('')}</tbody>
        </table></div></div>
      `, false, 'Search users…');
      document.querySelectorAll('[data-usr]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/admin/users/${b.dataset.usr}/status`, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.next }) }); toast(`User set to ${b.dataset.next}`); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/admin/donations') {
      const d = await api('/api/admin/donations');
      renderShell(user, 'Donations & Review', `
        <div class="notice">Admin operational review verifies completeness only and is <strong>not a food safety certification</strong>.</div>
        <div class="panel"><div class="table-wrap"><table>
          <thead><tr><th>Donation</th><th>Parties</th><th>Status</th><th>Review</th></tr></thead>
          <tbody>${d.donations.map((x) => `<tr data-searchable>
            <td><strong>${esc(x.title)}</strong><span class="sub">${esc(x.id)} · ${x.quantity_kg} kg</span></td>
            <td>${esc(x.donor_org)}<span class="sub">→ ${esc(x.receiver_org || 'Unclaimed')}</span></td>
            <td>${badge(x.status)}</td>
            <td>${x.status === 'REVIEW_REQUIRED' ? `<button type="button" class="btn btn-accent btn-sm" data-rev="${x.id}" data-dec="approve">Approve</button> <button type="button" class="btn btn-danger btn-sm" data-rev="${x.id}" data-dec="reject">Reject</button>` : `<span class="sub">${esc(x.flag_reason || '—')}</span>`}</td>
          </tr>`).join('')}</tbody>
        </table></div></div>
      `, false, 'Search donations…');
      document.querySelectorAll('[data-rev]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/admin/donations/${b.dataset.rev}/review`, { method: 'POST', body: JSON.stringify({ decision: b.dataset.dec, note: 'Operational review completed.' }) }); toast(`Donation ${b.dataset.dec}d.`); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/admin/deliveries') {
      const d = await api('/api/admin/tracking');
      const deliveries = d.deliveries || [];
      const sum = d.summary || {};
      const first = deliveries[0];
      const mapSrc = first
        ? (first.live_location ? gmapPinEmbed(first.live_location.lat, first.live_location.lng) : gmapRouteEmbed(first.pickup_address, first.dropoff_address))
        : gmapPlaceEmbed('Bengaluru');

      renderShell(user, 'Live Fleet Tracking', `
        <div class="track-summary-chips">
          <span class="track-chip"><strong>${sum.total || 0}</strong> Total Tracked</span>
          <span class="track-chip"><strong>${sum.claimed || 0}</strong> Claimed</span>
          <span class="track-chip"><strong>${sum.assigned || 0}</strong> Assigned</span>
          <span class="track-chip"><strong>${sum.picked_up || 0}</strong> Picked Up</span>
          <span class="track-chip"><strong>${sum.in_transit || 0}</strong> In Transit</span>
          <span class="track-chip"><strong>${sum.delivered || 0}</strong> Delivered</span>
          <span class="track-chip"><strong>${sum.gps_live || 0}</strong> Drivers GPS Live</span>
        </div>
        <div class="map-panel">
          <div class="map-panel-head">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <strong style="font-size:0.9rem">Admin Live Fleet Map</strong>
              <div class="map-chip-row">
                ${deliveries.slice(0, 8).map((x, idx) => `<button type="button" class="map-chip ${idx === 0 ? 'is-active' : ''}" data-adm-map="${x.id}">${esc(x.id)} · ${esc(x.rider_name ? x.rider_name.split(' ')[0] : x.status)}</button>`).join('')}
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <a id="adm-map-link" href="${first ? (first.live_location ? gmapPinUrl(first.live_location.lat, first.live_location.lng) : gmapDirUrl(first.pickup_address, first.dropoff_address)) : 'https://maps.google.com'}" target="_blank" rel="noopener" class="map-link-inline" style="margin:0">Open in Maps ↗</a>
              <button type="button" class="btn btn-outline btn-sm" id="adm-track-refresh">Refresh</button>
            </div>
          </div>
          <div id="adm-js-map-wrap" style="display:none;height:360px;width:100%"></div>
          <iframe id="adm-gmap-frame" class="gmap-frame" src="${mapSrc}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Admin Fleet Map"></iframe>
        </div>
        <div class="panel">${donTable(deliveries, false, true, true)}</div>
      `, false, 'Search orders, riders, NGOs…');

      const admFrame = document.getElementById('adm-gmap-frame');
      const admJsWrap = document.getElementById('adm-js-map-wrap');
      const admLink = document.getElementById('adm-map-link');
      let focusJsMarker = null;

      // Upgrade to full multi-driver Google Maps JS SDK when GOOGLE_MAPS_API_KEY is configured
      renderAdminFleetJsMap(admJsWrap, deliveries, (fn) => { focusJsMarker = fn; }).then((ok) => {
        if (ok && admJsWrap && admFrame) {
          admJsWrap.style.display = 'block';
          admFrame.style.display = 'none';
        }
      });

      document.querySelectorAll('[data-adm-map]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const item = deliveries.find((x) => x.id === chip.dataset.admMap);
          if (!item) return;
          document.querySelectorAll('[data-adm-map]').forEach((c) => c.classList.remove('is-active'));
          chip.classList.add('is-active');
          if (focusJsMarker) {
            focusJsMarker(item.id);
          } else if (admFrame) {
            admFrame.src = item.live_location ? gmapPinEmbed(item.live_location.lat, item.live_location.lng) : gmapRouteEmbed(item.pickup_address, item.dropoff_address);
          }
          if (admLink) admLink.href = item.live_location ? gmapPinUrl(item.live_location.lat, item.live_location.lng) : gmapDirUrl(item.pickup_address, item.dropoff_address);
        });
      });
      document.getElementById('adm-track-refresh')?.addEventListener('click', () => renderRoute(user));
      document.querySelectorAll('[data-track-don]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.trackDon;
        const item = deliveries.find((x) => x.id === id);
        if (item) openLiveTrackingModal(item, async () => {
          const fresh = await api('/api/admin/tracking');
          return (fresh.deliveries || []).find((x) => x.id === id);
        });
      }));
      return;
    }

    if (path === '/admin/analytics') {
      const d = await api('/api/admin/analytics');
      renderShell(user, 'Platform Analytics', `
        <div class="notice">${esc(d.disclaimer)}</div>
        <div class="kpi-grid">
          ${kpiCard('Total Portions', d.total_portions, 'All statuses', ICON.box)}
          ${kpiCard('Delivered (kg)', `${d.delivered_kg} kg`, 'Completed handoffs', ICON.check)}
          ${kpiCard('Status Buckets', d.status_breakdown.length, 'Tracked states', ICON.chart)}
          ${kpiCard('Categories', d.category_portions.length, 'Indian cuisine groups', ICON.heart)}
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Portions by Category</h3></div>
          ${barChartSvg(d.category_portions.map((c) => c.category.split(' ')[0]), d.category_portions.map((c) => c.portions), null, '#14532d', '#86efac')}
        </div>
      `);
    }
  }

  async function renderProfile(user, endpoint, fields) {
    const prof = await api(endpoint);
    renderShell(user, 'Profile Settings', `
      <div class="panel">
        <div class="panel-head"><div><h3>Account Profile</h3><p>${esc(prof.email)} · Role locked as <strong>${esc(prof.role)}</strong></p></div></div>
        <form id="pf-form" class="form-grid">
          ${fields.map((f) => `<div class="field"><label for="pf-${f}">${esc(f.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()))}</label><input id="pf-${f}" value="${esc(prof[f] ?? '')}" /></div>`).join('')}
          <div><button type="submit" class="btn btn-accent">Save Changes</button></div>
        </form>
      </div>
    `);
    document.getElementById('pf-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {};
      fields.forEach((f) => { const v = document.getElementById(`pf-${f}`).value; body[f] = f === 'capacity_kg' ? Number(v) : v; });
      try {
        const up = await api(endpoint, { method: 'PUT', body: JSON.stringify(body) });
        localStorage.setItem(USER_KEY, JSON.stringify(up));
        toast('Profile updated.');
        renderProfile(up, endpoint, fields);
      } catch (err) { toast(err.message, true); }
    });
  }

  async function renderNotifs(user, endpoint) {
    const d = await api(endpoint);
    renderShell(user, 'Notifications', `
      <div class="panel">
        <div class="panel-head"><div><h3>Your Notifications</h3><p>Private to ${esc(user.email)}</p></div><button type="button" class="btn btn-outline btn-sm" id="mark-all">Mark all read</button></div>
        ${d.notifications.length ? d.notifications.map((n) => `<div class="notif-card ${n.is_read ? '' : 'is-unread'}"><div><strong>${esc(n.title)}</strong><div class="sub">${esc(n.body)}</div></div>${n.is_read ? '<span class="sub">Read</span>' : '<span class="badge b-ACTIVE">New</span>'}</div>`).join('') : emptyBox('All caught up', 'No notifications for your account yet.', '', ICON.bell)}
      </div>
    `);
    document.getElementById('mark-all').addEventListener('click', async () => {
      await api(`${endpoint}/mark-all-read`, { method: 'POST' });
      toast('All marked read.');
      renderNotifs(user, endpoint);
    });
  }

  const LIVE_SYNC_ENDPOINTS = {
    '/donor/dashboard': '/api/donor/dashboard',
    '/donor/donations': '/api/donor/donations',
    '/receiver/dashboard': '/api/receiver/dashboard',
    '/receiver/available-food': '/api/receiver/available-food',
    '/receiver/claims': '/api/receiver/claims',
    '/rider/dashboard': '/api/rider/dashboard',
    '/rider/tasks': '/api/rider/tasks',
    '/rider/active-delivery': '/api/rider/active-delivery',
    '/admin/dashboard': '/api/admin/dashboard',
    '/admin/donations': '/api/admin/donations',
    '/admin/deliveries': '/api/admin/tracking',
  };

  let _syncTimer = null;
  let _lastSyncSig = null;

  function _compactSig(data) {
    try {
      return JSON.stringify(data);
    } catch {
      return '';
    }
  }

  function startLiveSync(user) {
    if (_syncTimer) { clearInterval(_syncTimer); _syncTimer = null; }
    const endpoint = LIVE_SYNC_ENDPOINTS[path];
    if (!endpoint) return;

    // Capture initial baseline signature without blocking UI
    api(endpoint).then((d) => { _lastSyncSig = _compactSig(d); }).catch(() => {});

    _syncTimer = setInterval(async () => {
      if (document.hidden) return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const tm = document.getElementById('task-modal');
      if ((tm && !tm.hidden) || document.getElementById('live-track-modal')) return;
      // Don't interrupt checkboxes selected for multi-order batch pickup
      if (document.querySelector('[data-sel-task]:checked')) return;

      try {
        const fresh = await api(endpoint);
        const sig = _compactSig(fresh);
        if (_lastSyncSig !== null && sig !== _lastSyncSig) {
          _lastSyncSig = sig;
          await renderRoute(user);
          toast('Live update synced!');
        } else {
          _lastSyncSig = sig;
        }
      } catch {
        // Silent background retry next tick
      }
    }, 5000);
  }

  async function boot() {
    if (!getToken()) { window.location.href = expectedLogin(); return; }
    root.innerHTML = `<div style="padding:48px;max-width:1200px;margin:auto"><div class="kpi-grid"><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div></div><div class="skel" style="height:280px"></div></div>`;
    try {
      const user = await api('/api/auth/me');
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      if (path === '/403') return render403(user, document.referrer || '/restricted');
      if (routeRequiredRole && user.role !== routeRequiredRole) return render403(user, path);
      await renderRoute(user);
      startLiveSync(user);
    } catch (err) {
      root.innerHTML = `<div class="denied-wrap"><div class="denied-card"><h1>Session Error</h1><p>${esc(err.message)}</p><a href="/login" class="btn btn-accent">Return to sign in</a></div></div>`;
    }
  }

  boot();
})();

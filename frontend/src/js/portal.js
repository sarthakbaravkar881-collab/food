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
    'South Indian Tiffin': '/assets/bowl-feature.jpg',
    'North Indian Thali': '/assets/prevent-harvest.jpg',
    'Biryani & Rice': '/assets/predict-kitchen.jpg',
    'Sweets & Snacks': '/assets/community-table.jpg',
  };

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

  function donTable(rows, showCancel = false) {
    if (!rows.length) return emptyBox('No donations yet', 'Eligible records will appear here automatically.');
    return `<div class="table-wrap"><table>
      <thead><tr><th>Donation</th><th>Quantity</th><th>Status</th><th>Parties</th>${showCancel ? '<th>Action</th>' : ''}</tr></thead>
      <tbody>${rows.map((d) => `
        <tr data-searchable>
          <td><strong>${esc(d.title)}</strong><span class="sub">${esc(d.id)} · ${esc(d.pickup_window)}</span></td>
          <td><strong>${d.quantity_kg} kg</strong><span class="sub">${d.portions} plates</span></td>
          <td>${badge(d.status)}</td>
          <td>${esc(d.receiver_org || 'Unclaimed')}<span class="sub">${esc(d.rider_name || 'No rider assigned')}</span></td>
          ${showCancel ? `<td>${['PENDING','REVIEW_REQUIRED','AVAILABLE','CLAIMED'].includes(d.status) ? `<button type="button" class="btn btn-danger btn-sm" data-cancel="${d.id}">Cancel</button>` : '<span class="sub">—</span>'}</td>` : ''}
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
          <div class="panel-head"><div><h3>Donation History</h3><p>Cancel eligible listings before pickup begins.</p></div><a href="/donor/donate" class="btn btn-accent btn-sm">${ICON.plus}<span>Donate Food</span></a></div>
          ${donTable(d.donations, true)}
        </div>
      `, false, 'Search donations…');
      document.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/donor/donations/${b.dataset.cancel}/cancel`, { method: 'POST' }); toast('Donation cancelled.'); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/donor/donate') {
      renderShell(user, 'Donate Food', `
        <div class="panel">
          <div class="panel-head"><div><h3>Create a surplus food listing</h3><p>Batches over 80 kg enter Admin operational review automatically.</p></div></div>
          <form id="donate-form" class="form-grid">
            <div class="field"><label for="d-title">Dish / bundle title</label><input id="d-title" placeholder="e.g., Paneer Butter Masala &amp; Rotis" required /></div>
            <div class="row-2">
              <div class="field"><label for="d-cat">Category</label><select id="d-cat"><option>South Indian Tiffin</option><option>North Indian Thali</option><option>Biryani &amp; Rice</option><option>Sweets &amp; Snacks</option></select></div>
              <div class="field"><label for="d-store">Storage required</label><select id="d-store"><option>Hot-Held</option><option>Refrigerated</option><option>Ambient</option><option>Frozen</option></select></div>
            </div>
            <div class="row-2">
              <div class="field"><label for="d-kg">Quantity (kg)</label><input type="number" step="0.5" min="0.5" id="d-kg" value="15" required /></div>
              <div class="field"><label for="d-portions">Estimated plates</label><input type="number" min="1" id="d-portions" value="30" required /></div>
            </div>
            <div class="row-2">
              <div class="field"><label for="d-window">Pickup window</label><input id="d-window" value="19:30 – 20:30" required /></div>
              <div class="field"><label for="d-exp">Expires in (minutes)</label><input type="number" min="15" max="720" id="d-exp" value="120" required /></div>
            </div>
            <div class="field"><label for="d-tags">Dietary tags (comma-separated)</label><input id="d-tags" value="Pure Veg, Nut-Free" /></div>
            <div><button type="submit" class="btn btn-accent">Publish Donation</button></div>
          </form>
        </div>
      `);
      document.getElementById('donate-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const created = await api('/api/donor/donations', {
            method: 'POST',
            body: JSON.stringify({
              title: document.getElementById('d-title').value.trim(),
              category: document.getElementById('d-cat').value,
              storage_required: document.getElementById('d-store').value,
              quantity_kg: Number(document.getElementById('d-kg').value),
              portions: Number(document.getElementById('d-portions').value),
              pickup_window: document.getElementById('d-window').value.trim(),
              expires_in_minutes: Number(document.getElementById('d-exp').value),
              dietary_tags: document.getElementById('d-tags').value.split(',').map((s) => s.trim()).filter(Boolean),
            }),
          });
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
          <div class="panel-head"><div><h3>Your Recent Claims</h3></div><a href="/receiver/claims" class="btn btn-outline btn-sm">Manage claims</a></div>
          ${donTable(d.recent_claims)}
        </div>
      `, k.unread_notifications > 0, 'Search claims…');
      return;
    }

    if (path === '/receiver/available-food') {
      const d = await api('/api/receiver/available-food');
      renderShell(user, 'Available Food', d.donations.length ? `
        <div class="card-grid">
          ${d.donations.map((x) => `
            <article class="food-card" data-searchable>
              <div class="food-thumb">
                <img src="${CAT_IMG[x.category] || '/assets/bowl-feature.jpg'}" alt="${esc(x.title)}" loading="lazy" />
                ${badge(x.status)}
              </div>
              <div class="food-body">
                <h3>${esc(x.title)}</h3>
                <span class="sub">${esc(x.donor_org)} · ${x.quantity_kg} kg (${x.portions} plates)</span>
                <div class="tags">${x.dietary_tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
                <div class="food-foot">
                  <span class="sub">${esc(x.pickup_window)}</span>
                  <button type="button" class="btn btn-accent btn-sm" data-claim="${x.id}">Claim</button>
                </div>
              </div>
            </article>`).join('')}
        </div>
      ` : emptyBox('No available donations right now', 'Check back soon — donors are notified when you need capacity.', '', ICON.heart), false, 'Search available food…');
      document.querySelectorAll('[data-claim]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/receiver/donations/${b.dataset.claim}/claim`, { method: 'POST' }); toast('Claimed! Riders notified.'); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/receiver/claims') {
      const d = await api('/api/receiver/claims');
      renderShell(user, 'My Claims', `
        <div class="panel">
          <div class="panel-head"><div><h3>Organization Claims</h3><p>Confirm receipt once delivery arrives.</p></div></div>
          ${d.claims.length ? `<div class="table-wrap"><table><thead><tr><th>Donation</th><th>Status</th><th>Pickup &amp; Rider</th><th>Action</th></tr></thead><tbody>
            ${d.claims.map((x) => `
              <tr data-searchable>
                <td><strong>${esc(x.title)}</strong><span class="sub">${esc(x.id)} · ${x.quantity_kg} kg</span></td>
                <td>${badge(x.status)}</td>
                <td>${esc(x.pickup_address || '')}<span class="sub">${esc(x.rider_name || 'Awaiting rider')}</span></td>
                <td>
                  ${x.status === 'CLAIMED' ? `<button type="button" class="btn btn-danger btn-sm" data-rel="${x.id}">Release</button>` : ''}
                  ${x.status === 'DELIVERED' && !x.receipt_note ? `<button type="button" class="btn btn-accent btn-sm" data-cfm="${x.id}">Confirm receipt</button>` : ''}
                  ${x.receipt_note ? `<span class="sub">Logged ${x.delivery_temp_c ?? ''}°C</span>` : ''}
                </td>
              </tr>`).join('')}
          </tbody></table></div>` : emptyBox('No claims yet', 'Browse Available Food to claim surplus batches for your organization.', `<a href="/receiver/available-food" class="btn btn-accent btn-sm">Find Available Food</a>`)}
        </div>
      `, false, 'Search claims…');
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
          ${kpiCard('Available Tasks', k.open_tasks, 'Waiting for rider', ICON.bike)}
          ${kpiCard('Active Delivery', k.active_deliveries, 'In progress', ICON.clock)}
          ${kpiCard('Completed Deliveries', k.completed_deliveries, 'Verified drops', ICON.check)}
          ${kpiCard('Food Delivered', `${k.kg_delivered} kg`, 'Total carried', ICON.box)}
        </div>
        <div class="panel">
          <div class="panel-head"><div><h3>Active Delivery Timeline</h3></div><a href="/rider/active-delivery" class="btn btn-outline btn-sm">Open tracker</a></div>
          ${d.active.length ? d.active.map((x) => {
            const step = x.status === 'RIDER_ASSIGNED' ? 1 : x.status === 'PICKED_UP' ? 2 : 3;
            return `<div style="margin-bottom:12px"><strong>${esc(x.id)} · ${esc(x.title)}</strong><div class="timeline">
              <div class="t-step is-done"><strong>1. Assigned</strong>Accepted</div>
              <div class="t-step ${step >= 2 ? 'is-done' : ''}"><strong>2. Picked Up</strong>Kitchen handoff</div>
              <div class="t-step ${step >= 3 ? 'is-done' : ''}"><strong>3. In Transit</strong>En route</div>
              <div class="t-step"><strong>4. Delivered</strong>Drop-off</div>
            </div></div>`;
          }).join('') : emptyBox('No active delivery', 'Accept a pickup task to start live step-by-step tracking.', `<a href="/rider/tasks" class="btn btn-accent btn-sm">View Pickup Tasks</a>`, ICON.bike)}
        </div>
      `, k.unread_notifications > 0);
      return;
    }

    if (path === '/rider/tasks') {
      const d = await api('/api/rider/tasks');
      renderShell(user, 'Pickup Tasks', d.tasks.length ? `
        <div class="card-grid">
          ${d.tasks.map((t) => `
            <article class="food-card" data-searchable>
              <div class="food-body">
                <h3>${esc(t.title)}</h3>
                <span class="sub">${esc(t.pickup_area)} → ${esc(t.dropoff_area)} · ${t.distance_km} km</span>
                <span class="sub">${t.quantity_kg} kg (${t.portions} plates) · ${esc(t.pickup_window)}</span>
                <div class="food-foot">
                  ${badge(t.status)}
                  <button type="button" class="btn btn-accent btn-sm" data-acc="${t.id}">Accept Task</button>
                </div>
              </div>
            </article>`).join('')}
        </div>
      ` : emptyBox('All caught up', 'No unclaimed pickup tasks right now.', '', ICON.bike), false, 'Search tasks…');
      document.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/rider/tasks/${b.dataset.acc}/accept`, { method: 'POST' }); toast('Task accepted!'); window.location.href = '/rider/active-delivery'; } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/rider/active-delivery') {
      const d = await api('/api/rider/active-delivery');
      renderShell(user, 'Active Delivery', d.deliveries.length ? d.deliveries.map((x) => {
        const step = x.status === 'RIDER_ASSIGNED' ? 1 : x.status === 'PICKED_UP' ? 2 : 3;
        return `<div class="panel">
          <div class="panel-head"><div><h3>${esc(x.id)} · ${esc(x.title)}</h3><p>${esc(x.pickup_address)} → ${esc(x.dropoff_address)}</p></div>${badge(x.status)}</div>
          <p class="sub">Donor: ${esc(x.donor_contact?.name || '')} (${esc(x.donor_contact?.phone || '')}) · Receiver: ${esc(x.receiver_contact?.org || '')} (${esc(x.receiver_contact?.phone || '')})</p>
          <div class="timeline">
            <div class="t-step is-done"><strong>1. Assigned</strong>Ready</div>
            <div class="t-step ${step >= 2 ? 'is-done' : ''}"><strong>2. Picked Up</strong>Kitchen</div>
            <div class="t-step ${step >= 3 ? 'is-done' : ''}"><strong>3. In Transit</strong>On the way</div>
            <div class="t-step"><strong>4. Delivered</strong>Complete</div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${x.status === 'RIDER_ASSIGNED' ? `<button type="button" class="btn btn-accent btn-sm" data-st="${x.id}" data-next="PICKED_UP">Confirm Pickup</button><button type="button" class="btn btn-outline btn-sm" data-st="${x.id}" data-next="CLAIMED">Return to queue</button>` : ''}
            ${x.status === 'PICKED_UP' ? `<button type="button" class="btn btn-accent btn-sm" data-st="${x.id}" data-next="IN_TRANSIT">Start Transit</button>` : ''}
            ${x.status === 'IN_TRANSIT' ? `<button type="button" class="btn btn-accent btn-sm" data-st="${x.id}" data-next="DELIVERED">Confirm Delivery</button>` : ''}
          </div>
        </div>`;
      }).join('') : emptyBox('No active deliveries', 'Pick up a task from the Pickup Tasks page to begin.', `<a href="/rider/tasks" class="btn btn-accent btn-sm">View Pickup Tasks</a>`, ICON.bike));
      document.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', async () => {
        try { await api(`/api/rider/deliveries/${b.dataset.st}/status`, { method: 'POST', body: JSON.stringify({ status: b.dataset.next }) }); toast(`Updated to ${b.dataset.next}`); renderRoute(user); } catch (e) { toast(e.message, true); }
      }));
      return;
    }

    if (path === '/rider/history') {
      const d = await api('/api/rider/history');
      renderShell(user, 'Delivery History', `<div class="panel">${donTable(d.history)}</div>`, false, 'Search history…');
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
      const d = await api('/api/admin/deliveries');
      renderShell(user, 'Deliveries Monitor', `<div class="panel">${donTable(d.deliveries)}</div>`, false, 'Search deliveries…');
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

  async function boot() {
    if (!getToken()) { window.location.href = expectedLogin(); return; }
    root.innerHTML = `<div style="padding:48px;max-width:1200px;margin:auto"><div class="kpi-grid"><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div><div class="skel" style="height:120px"></div></div><div class="skel" style="height:280px"></div></div>`;
    try {
      const user = await api('/api/auth/me');
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      if (path === '/403') return render403(user, document.referrer || '/restricted');
      if (routeRequiredRole && user.role !== routeRequiredRole) return render403(user, path);
      await renderRoute(user);
    } catch (err) {
      root.innerHTML = `<div class="denied-wrap"><div class="denied-card"><h1>Session Error</h1><p>${esc(err.message)}</p><a href="/login" class="btn btn-accent">Return to sign in</a></div></div>`;
    }
  }

  boot();
})();

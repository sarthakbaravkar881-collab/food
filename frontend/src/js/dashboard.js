/* ==========================================================================
   RescuePlate AI (India) — Multi-Role SaaS Dashboard Engine
   100% FastAPI + SQLite backed across Donor, Receiver, and Rider roles.
   ========================================================================== */

(() => {
  'use strict';

  const API_BASE =
    window.location.protocol === 'http:' || window.location.protocol === 'https:'
      ? `${window.location.origin}/api`
      : 'http://127.0.0.1:8000/api';

  const ICONS = {
    overview: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><rect x="3" y="3" width="6" height="6" rx="1.6" stroke="currentColor" stroke-width="1.6"/><rect x="11" y="3" width="6" height="6" rx="1.6" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="11" width="6" height="6" rx="1.6" stroke="currentColor" stroke-width="1.6"/><rect x="11" y="11" width="6" height="6" rx="1.6" stroke="currentColor" stroke-width="1.6"/></svg>`,
    box: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M3.5 6.5 10 3l6.5 3.5v7L10 17l-6.5-3.5v-7Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M3.5 6.5 10 10l6.5-3.5M10 10v7" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    spark: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M3.5 14 7.8 9.2l3.2 2.8L16.5 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 6h3.5v3.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    truck: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M2.5 5.5h9.5v8H2.5v-8ZM12 8h3l2.5 3v2.5H12V8Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="6" cy="14.5" r="1.6" fill="currentColor"/><circle cx="14.5" cy="14.5" r="1.6" fill="currentColor"/></svg>`,
    heart: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M10 16s-6-3.7-6-7.6A3.4 3.4 0 0 1 10 6a3.4 3.4 0 0 1 6 2.4C16 12.3 10 16 10 16Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    file: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M5.5 3h6l3 3v11h-9V3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 10h4M8 13h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    clock: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="6.8" stroke="currentColor" stroke-width="1.6"/><path d="M10 6.5v3.8l2.5 1.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    map: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M10 17s5-4.3 5-8.2a5 5 0 0 0-10 0C5 12.7 10 17 10 17Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="8.8" r="1.8" stroke="currentColor" stroke-width="1.5"/></svg>`,
    sliders: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M4 6h12M4 10h12M4 14h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="7" cy="6" r="1.6" fill="var(--bg-surface)" stroke="currentColor" stroke-width="1.5"/><circle cx="13" cy="10" r="1.6" fill="var(--bg-surface)" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="14" r="1.6" fill="var(--bg-surface)" stroke="currentColor" stroke-width="1.5"/></svg>`,
    shield: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M10 2.8 4.2 5.2v4.6c0 3.7 2.4 6.6 5.8 7.5 3.4-.9 5.8-3.8 5.8-7.5V5.2L10 2.8Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m7.7 10.1 1.6 1.6 3.2-3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    leaf: `<svg class="nav-icon" viewBox="0 0 20 20" fill="none"><path d="M16 4c-7 0-11 3.5-11 10 0 .8.2 1.5.5 2C12 16 16 12 16 4Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 15c2-3 4.8-5.5 8-7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  };

  const urlParams = new URLSearchParams(window.location.search);
  const roleAlias = { restaurant: 'donor', donor: 'donor', shelter: 'receiver', receiver: 'receiver', courier: 'rider', rider: 'rider' };
  let currentRole = roleAlias[urlParams.get('role')] || 'donor';
  let currentTab = 'overview';
  let chartRange = '7d';
  let searchQuery = '';
  let activeFilter = 'All';

  // Live snapshot fetched from FastAPI + SQLite
  const store = {
    live: null,
    error: '',
    loading: false,
    donations: [],
    ngos: [],
    activity: [],
    notifications: [],
    analytics: null,
    settings: {
      donor: { name: 'Ananya Nair', initials: 'AN', org: 'Annapurna Udupi Kitchen', role_label: 'Donor Console', monthly_goal: 750 },
      receiver: { name: 'Rajesh Kulkarni', initials: 'RK', org: 'Akshaya Seva Foundation', ngo_id: 'NGO-01', role_label: 'Receiver Console', capacity_total: 140, dietary_prefs: ['Pure Veg', 'Jain', 'Nut-Free'], pickup_window: '5:00 – 9:00 PM' },
      rider: { name: 'Arjun Deshmukh', initials: 'AD', org: 'Indiranagar Hub · Electric Scooter', role_label: 'Rider Console', online: true, vehicle: 'Electric Scooter', max_radius: 5.0, total_hours: 32.5 },
    },
    forecastInput: {
      profile_id: 'annapurna-udupi',
      expected_attendance: 180,
      day_of_week: 'Friday',
      safety_buffer_pct: 5,
      weather: 'Normal',
    },
    forecastResult: null,
    matchInput: {
      quantity_portions: 32,
      storage_required: 'Refrigerated',
      expires_in_minutes: 90,
      pickup_time: '18:30',
      max_distance_km: 12,
      dietary_tags: ['Pure Veg', 'Jain'],
    },
    matchResult: null,
  };

  /* ------------------------------------------------------------------------
     API Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatINR(amount) {
    return `₹${Math.round(Number(amount || 0)).toLocaleString('en-IN')}`;
  }

  const CATEGORY_IMAGES = {
    'South Indian Tiffin': './assets/bowl-feature.jpg',
    'North Indian Thali': './assets/prevent-harvest.jpg',
    'Biryani & Rice': './assets/predict-kitchen.jpg',
    'Sweets & Snacks': './assets/community-table.jpg',
  };

  function emptyStateHtml(title, desc, actionHtml = '', iconSvg = ICONS.box) {
    return `
      <div class="empty-state">
        <div class="empty-icon" aria-hidden="true">${iconSvg}</div>
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(desc)}</p>
        ${actionHtml}
      </div>
    `;
  }

  function renderLoadingSkeleton() {
    const main = document.getElementById('dashboard-main');
    if (!main) return;
    main.innerHTML = `
      <div class="kpi-grid" aria-busy="true" aria-label="Loading dashboard data">
        <div class="skel skel-card"></div>
        <div class="skel skel-card"></div>
        <div class="skel skel-card"></div>
        <div class="skel skel-card"></div>
      </div>
      <div class="grid-charts">
        <div class="skel skel-panel"></div>
        <div class="skel skel-panel"></div>
      </div>
    `;
  }

  function showToast(message, isError = false) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = isError ? 'toast is-error' : 'toast';
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.setAttribute('title', 'Click to dismiss');
    toast.textContent = message;
    const dismiss = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    };
    toast.addEventListener('click', dismiss);
    region.appendChild(toast);
    setTimeout(dismiss, 3800);
  }

  async function api(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        detail = err.detail || detail;
      } catch {
        // fallback text
      }
      throw new Error(detail);
    }
    const ct = res.headers.get('content-type') || '';
    return ct.includes('application/json') ? res.json() : res.text();
  }

  async function syncAll() {
    store.loading = true;
    try {
      const [donRes, ngoRes, actRes, notRes, anaRes, setRes] = await Promise.all([
        api('/donations'),
        api('/ngos'),
        api('/activity?limit=12'),
        api(`/notifications?role=${currentRole}`),
        api(`/analytics?role=${currentRole}&range=${chartRange}`),
        api(`/settings/${currentRole}`),
      ]);
      store.live = true;
      store.error = '';
      store.donations = donRes.donations || [];
      store.ngos = ngoRes.ngos || [];
      store.activity = actRes.activity || [];
      store.notifications = notRes.notifications || [];
      store.analytics = anaRes;
      store.settings[currentRole] = { ...store.settings[currentRole], ...setRes };

      if (currentTab === 'forecast' && !store.forecastResult) {
        store.forecastResult = await api('/forecast', { method: 'POST', body: JSON.stringify(store.forecastInput) });
      }
      if (currentTab === 'matching' && !store.matchResult) {
        store.matchResult = await api('/match-ngos', { method: 'POST', body: JSON.stringify(store.matchInput) });
      }
    } catch (err) {
      store.live = false;
      store.error = 'FastAPI backend is offline. Start it with: python -m uvicorn backend.main:app --reload --port 8000';
    } finally {
      store.loading = false;
      renderAll();
    }
  }

  function statusBadge(status) {
    const map = {
      available: ['badge-available', 'Available'],
      claimed: ['badge-claimed', 'Claimed'],
      assigned: ['badge-assigned', 'Assigned'],
      transit: ['badge-transit', 'In Transit'],
      delivered: ['badge-delivered', 'Delivered'],
      verified: ['badge-verified', 'Verified'],
    };
    const [cls, label] = map[status] || ['badge-slate', status];
    return `<span class="badge ${cls}">${label}</span>`;
  }

  function matchesSearch(item) {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return [item.id, item.title, item.donor, item.category, item.receiver, item.rider, ...(item.tags || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  }

  /* ------------------------------------------------------------------------
     Charts (SVG, Zero CDN Dependency)
     ------------------------------------------------------------------------ */
  function renderAreaChart(seriesA, seriesB, labels, colorMain, colorSub, labelA, labelB) {
    const w = 620, h = 210, padL = 40, padR = 14, padT = 16, padB = 30;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    const maxVal = Math.max(...seriesA, ...seriesB, 10) * 1.15;
    const xAt = (i) => padL + (i / Math.max(labels.length - 1, 1)) * innerW;
    const yAt = (v) => padT + innerH - (v / maxVal) * innerH;
    const buildLine = (arr) => arr.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(' ');
    const lineA = buildLine(seriesA);
    const areaA = `${lineA} L ${xAt(labels.length - 1).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;
    const gradId = `areaGrad-${currentRole}`;

    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const y = padT + innerH - t * innerH;
        return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e4dbcb" stroke-dasharray="3 4"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#66756b" font-family="JetBrains Mono, monospace">${Math.round(t * maxVal)}</text>`;
      })
      .join('');

    const xLbls = labels.map((l, i) => `<text x="${xAt(i)}" y="${h - 8}" text-anchor="middle" font-size="10.5" fill="#66756b" font-family="JetBrains Mono, monospace">${escapeHtml(l)}</text>`).join('');
    const dots = seriesA.map((v, i) => `<circle cx="${xAt(i)}" cy="${yAt(v)}" r="4.2" fill="#fff" stroke="${colorMain}" stroke-width="2.2"><title>${escapeHtml(labels[i])} · ${labelA}: ${v}</title></circle>`).join('');

    return `
      <div class="chart-box">
        <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${labelA} and ${labelB} chart">
          <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${colorMain}" stop-opacity="0.25"/><stop offset="100%" stop-color="${colorMain}" stop-opacity="0.01"/></linearGradient></defs>
          ${grid}
          <path d="${areaA}" fill="url(#${gradId})"/>
          <path d="${buildLine(seriesB)}" fill="none" stroke="${colorSub}" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>
          <path d="${lineA}" fill="none" stroke="${colorMain}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          ${dots}${xLbls}
        </svg>
      </div>
      <div class="chart-legend">
        <span class="legend-item"><i class="legend-dot" style="background:${colorMain}"></i>${labelA}</span>
        <span class="legend-item"><i class="legend-dot" style="background:${colorSub}"></i>${labelB}</span>
      </div>
    `;
  }

  function renderBarChart(values, goalValues, labels, colorMain, colorSub, labelA, labelB) {
    const w = 620, h = 210, padL = 40, padR = 14, padT = 16, padB = 30;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    const maxVal = Math.max(...values, ...goalValues, 10) * 1.15;
    const slotW = innerW / Math.max(labels.length, 1);
    const barW = Math.min(24, slotW * 0.34);

    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const y = padT + innerH - t * innerH;
        return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e4dbcb" stroke-dasharray="3 4"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#66756b" font-family="JetBrains Mono, monospace">${Math.round(t * maxVal)}</text>`;
      })
      .join('');

    const bars = values
      .map((v, i) => {
        const cx = padL + i * slotW + slotW / 2;
        const hA = (v / maxVal) * innerH;
        const hB = (goalValues[i] / maxVal) * innerH;
        return `
          <rect x="${cx - barW - 2}" y="${padT + innerH - hB}" width="${barW}" height="${hB}" rx="5" fill="${colorSub}"><title>${escapeHtml(labels[i])} · ${labelB}: ${goalValues[i]}</title></rect>
          <rect x="${cx + 2}" y="${padT + innerH - hA}" width="${barW}" height="${hA}" rx="5" fill="${colorMain}"><title>${escapeHtml(labels[i])} · ${labelA}: ${v}</title></rect>
          <text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="10.5" fill="#66756b" font-family="JetBrains Mono, monospace">${escapeHtml(labels[i])}</text>
        `;
      })
      .join('');

    return `
      <div class="chart-box"><svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${labelA} vs ${labelB} bar chart">${grid}${bars}</svg></div>
      <div class="chart-legend">
        <span class="legend-item"><i class="legend-dot" style="background:${colorMain}"></i>${labelA}</span>
        <span class="legend-item"><i class="legend-dot" style="background:${colorSub}"></i>${labelB}</span>
      </div>
    `;
  }

  function renderForecastChart(result) {
    const hist = result.chart_series || [];
    const fp = result.forecast_point;
    const allLabels = [...hist.map((h) => h.label), fp.label];
    const prepVals = [...hist.map((h) => h.prepared_qty), fp.suggested_prep_qty];
    const consVals = [...hist.map((h) => h.consumed_qty), fp.predicted_qty];

    const w = 660, h = 235, padL = 42, padR = 14, padT = 18, padB = 34;
    const innerW = w - padL - padR, innerH = h - padT - padB;
    const maxVal = Math.max(...prepVals, ...consVals, 20) * 1.15;
    const slotW = innerW / allLabels.length;
    const barW = Math.min(22, slotW * 0.34);

    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const y = padT + innerH - t * innerH;
        return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e4dbcb" stroke-dasharray="3 4"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#66756b" font-family="JetBrains Mono, monospace">${Math.round(t * maxVal)}</text>`;
      })
      .join('');

    const bars = allLabels
      .map((lbl, i) => {
        const isEst = i === allLabels.length - 1;
        const cx = padL + i * slotW + slotW / 2;
        const hPrep = (prepVals[i] / maxVal) * innerH;
        const hCons = (consVals[i] / maxVal) * innerH;
        const bg = isEst ? `<rect x="${cx - slotW * 0.44}" y="${padT - 4}" width="${slotW * 0.88}" height="${innerH + 8}" rx="8" fill="rgba(30,91,66,0.07)" stroke="#c2dec9" stroke-dasharray="3 3"/>` : '';
        return `
          ${bg}
          <rect x="${cx - barW - 2}" y="${padT + innerH - hPrep}" width="${barW}" height="${hPrep}" rx="4" fill="${isEst ? '#c26d3a' : '#bdd6c4'}"><title>${lbl} · ${isEst ? 'Suggested Prep (Est.)' : 'Prepared'}: ${prepVals[i]}</title></rect>
          <rect x="${cx + 2}" y="${padT + innerH - hCons}" width="${barW}" height="${hCons}" rx="4" fill="${isEst ? '#153226' : '#3b8d63'}"><title>${lbl} · ${isEst ? 'Predicted Demand (Est.)' : 'Consumed'}: ${consVals[i]}</title></rect>
          <text x="${cx}" y="${h - 10}" text-anchor="middle" font-size="10" font-weight="${isEst ? '700' : '400'}" fill="${isEst ? '#153226' : '#66756b'}" font-family="JetBrains Mono, monospace">${escapeHtml(lbl)}</text>
        `;
      })
      .join('');

    return `
      <div class="chart-box"><svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Historical consumption and demand estimate chart">${grid}${bars}</svg></div>
      <div class="chart-legend">
        <span class="legend-item"><i class="legend-dot" style="background:#bdd6c4"></i>Past prepared</span>
        <span class="legend-item"><i class="legend-dot" style="background:#3b8d63"></i>Past consumed</span>
        <span class="legend-item"><i class="legend-dot" style="background:#c26d3a"></i>Suggested prep (Est.)</span>
        <span class="legend-item"><i class="legend-dot" style="background:#153226"></i>Predicted demand (Est.)</span>
      </div>
    `;
  }

  function renderDonut(items, totalVal, totalLabel) {
    const r = 56, c = 2 * Math.PI * r;
    let offset = 0;
    const sum = items.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
    const segs = items
      .map((item) => {
        const len = (Math.max(0, item.value) / sum) * c;
        const s = `<circle cx="76" cy="76" r="${r}" fill="none" stroke="${item.color}" stroke-width="18" stroke-dasharray="${len.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 76 76)"><title>${escapeHtml(item.label)}: ${item.value}</title></circle>`;
        offset += len;
        return s;
      })
      .join('');
    const legend = items
      .map((item) => {
        const pct = Math.round((Math.max(0, item.value) / sum) * 100);
        return `<div class="breakdown-row"><div class="breakdown-top"><span><i class="legend-dot" style="background:${item.color}"></i>${escapeHtml(item.label)}</span><strong>${pct}%</strong></div><div class="breakdown-bar"><span style="width:${pct}%;background:${item.color}"></span></div></div>`;
      })
      .join('');
    return `
      <div class="donut-layout">
        <div class="donut-wrap">
          <svg viewBox="0 0 152 152" width="152" height="152" aria-label="Distribution chart"><circle cx="76" cy="76" r="${r}" fill="none" stroke="#efe9dc" stroke-width="18"/>${segs}</svg>
          <div class="donut-center"><strong>${escapeHtml(totalVal)}</strong><span>${escapeHtml(totalLabel)}</span></div>
        </div>
        <div class="breakdown-list">${legend}</div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Chrome Rendering (Sidebar, Topbar, Notifications)
     ------------------------------------------------------------------------ */
  function getNavItems(role) {
    const avail = store.donations.filter((d) => d.status === 'available').length;
    const claimed = store.donations.filter((d) => d.status === 'claimed').length;
    const incoming = store.donations.filter((d) => ['claimed', 'assigned', 'transit', 'delivered'].includes(d.status)).length;
    const activeRun = store.donations.filter((d) => ['assigned', 'transit'].includes(d.status)).length;

    if (role === 'donor') {
      return [
        { id: 'overview', label: 'Overview', icon: ICONS.overview },
        { id: 'listings', label: 'Surplus Listings', icon: ICONS.box, count: store.donations.length },
        { id: 'forecast', label: 'Demand Forecast', icon: ICONS.spark, count: 'Est' },
        { id: 'matching', label: 'Smart NGO Match', icon: ICONS.heart, count: '100pt' },
        { id: 'pickups', label: 'Pickups & Handoffs', icon: ICONS.truck, count: incoming },
        { id: 'impact', label: '80G & Impact', icon: ICONS.file },
      ];
    }
    if (role === 'receiver') {
      return [
        { id: 'overview', label: 'Overview', icon: ICONS.overview },
        { id: 'browse', label: 'Available Food', icon: ICONS.heart, count: avail },
        { id: 'incoming', label: 'Incoming Deliveries', icon: ICONS.truck, count: incoming },
        { id: 'capacity', label: 'Capacity & Diet', icon: ICONS.sliders },
        { id: 'logs', label: 'FSSAI Safety Logs', icon: ICONS.shield },
      ];
    }
    return [
      { id: 'overview', label: 'Overview', icon: ICONS.overview },
      { id: 'runs', label: 'Open Runs', icon: ICONS.map, count: claimed },
      { id: 'active', label: 'Active Delivery', icon: ICONS.truck, count: activeRun || '' },
      { id: 'history', label: 'Route History', icon: ICONS.clock },
      { id: 'hours', label: 'Hours & Impact', icon: ICONS.leaf },
    ];
  }

  function renderChrome() {
    document.documentElement.setAttribute('data-role', currentRole);
    const profile = store.settings[currentRole];
    const kpis = store.analytics?.kpis || { meals_rescued: 0, open_slots: 0, capacity_total: 140, co2e_kg: 0 };

    document.querySelectorAll('.role-pill').forEach((btn) => {
      const active = btn.dataset.switchRole === currentRole;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const navItems = getNavItems(currentRole);
    const navEl = document.getElementById('sidebar-nav');
    navEl.innerHTML = navItems
      .map((i) => `<button type="button" class="nav-item ${currentTab === i.id ? 'is-active' : ''}" data-nav-tab="${i.id}">${i.icon}<span>${i.label}</span>${i.count !== undefined && i.count !== '' ? `<span class="nav-count">${i.count}</span>` : ''}</button>`)
      .join('');
    navEl.querySelectorAll('[data-nav-tab]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        currentTab = btn.dataset.navTab;
        activeFilter = 'All';
        closeMobileSidebar();
        await syncAll();
      });
    });

    const ssc = document.getElementById('sidebar-status-card');
    if (currentRole === 'donor') {
      const goal = profile.monthly_goal || 750;
      const pct = Math.min(100, Math.round((kpis.meals_rescued / goal) * 100));
      ssc.innerHTML = `
        <div class="ssc-head"><span class="ssc-title">Monthly Seva Goal</span><span class="trend-pill">${pct}%</span></div>
        <p class="ssc-desc">${kpis.meals_rescued} of ${goal} plates rescued this month.</p>
        <div class="ssc-progress"><span style="width:${pct}%"></span></div>
        <span class="ssc-foot">${kpis.co2e_kg} kg CO₂e prevented</span>
      `;
    } else if (currentRole === 'receiver') {
      const used = Math.max(0, kpis.capacity_total - kpis.open_slots);
      const pct = Math.min(100, Math.round((used / Math.max(kpis.capacity_total, 1)) * 100));
      ssc.innerHTML = `
        <div class="ssc-head"><span class="ssc-title">Kitchen Storage Capacity</span><span class="trend-pill">${kpis.open_slots} open</span></div>
        <p class="ssc-desc">${used} of ${kpis.capacity_total} incoming plate slots reserved.</p>
        <div class="ssc-progress"><span style="width:${pct}%"></span></div>
        <span class="ssc-foot">Window: ${escapeHtml(profile.pickup_window || '5:00 – 9:00 PM')}</span>
      `;
    } else {
      const online = Boolean(profile.online);
      ssc.innerHTML = `
        <div class="ssc-head">
          <span class="ssc-title">Rider Status</span>
          <button type="button" class="toggle-btn ${online ? 'is-online' : ''}" id="sidebar-online-toggle"><span class="toggle-dot"></span>${online ? 'Online' : 'Offline'}</button>
        </div>
        <p class="ssc-desc">${online ? 'Receiving Bengaluru pickup alerts within ' + profile.max_radius + ' km.' : 'Paused — switch online to accept runs.'}</p>
        <span class="ssc-foot">${escapeHtml(profile.vehicle)} · ${profile.total_hours} hrs</span>
      `;
      document.getElementById('sidebar-online-toggle')?.addEventListener('click', toggleRiderOnline);
    }

    document.getElementById('user-avatar').textContent = profile.initials || 'RP';
    document.getElementById('user-name').textContent = profile.name;
    document.getElementById('user-org').textContent = profile.org;
    document.getElementById('topbar-avatar').textContent = profile.initials || 'RP';
    document.getElementById('menu-user-name').textContent = profile.name;
    document.getElementById('menu-user-role').textContent = `${profile.role_label} · ${profile.org}`;
    document.getElementById('topbar-role-chip').textContent = profile.role_label;
    const navObj = navItems.find((n) => n.id === currentTab);
    document.getElementById('topbar-title').textContent = navObj ? navObj.label : 'Overview';

    const pBtn = document.getElementById('topbar-primary-btn');
    pBtn.textContent = currentRole === 'donor' ? '+ Post surplus' : currentRole === 'receiver' ? 'Browse food' : profile.online ? 'Go offline' : 'Go online';

    renderNotifications();
  }

  function renderNotifications() {
    const list = store.notifications || [];
    const unread = list.filter((n) => !n.read).length;
    const badge = document.getElementById('notif-badge');
    badge.textContent = String(unread);
    badge.classList.toggle('is-zero', unread === 0);
    document.getElementById('notif-unread-label').textContent = `${unread} unread`;

    const el = document.getElementById('notif-list');
    if (!list.length) {
      el.innerHTML = `<div style="padding:24px;text-align:center;color:var(--ink-muted);font-size:0.84rem;">You’re all caught up!</div>`;
      return;
    }
    el.innerHTML = list
      .map((n) => `<button type="button" class="notif-item ${n.read ? '' : 'is-unread'}" data-notif-id="${n.id}" data-notif-tab="${n.tab || 'overview'}"><span class="notif-unread-dot"></span><span><strong class="notif-title">${escapeHtml(n.title)}</strong><span class="notif-body">${escapeHtml(n.body)}</span><span class="notif-time">${escapeHtml(n.time)}</span></span></button>`)
      .join('');
    el.querySelectorAll('[data-notif-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try { await api(`/notifications/${btn.dataset.notifId}/read`, { method: 'POST' }); } catch {}
        currentTab = btn.dataset.notifTab;
        closeDropdowns();
        await syncAll();
      });
    });
  }

  /* ------------------------------------------------------------------------
     API Banner Helper
     ------------------------------------------------------------------------ */
  function apiStatusChip() {
    if (store.live === true) return `<span class="api-status is-live"><span class="api-dot"></span>FastAPI + SQLite Live</span>`;
    if (store.live === false) return `<span class="api-status"><span class="api-dot"></span>API Offline</span>`;
    return `<span class="api-status"><span class="api-dot"></span>Connecting…</span>`;
  }

  /* ------------------------------------------------------------------------
     DONOR Views (Green)
     ------------------------------------------------------------------------ */
  function renderDonorView(main) {
    const k = store.analytics?.kpis || { meals_rescued: 0, active_listings: 0, available_count: 0, co2e_kg: 0, total_weight_kg: 0, tax_value_inr: 0, total_listed_meals: 0, water_litres: 0 };
    const ch = store.analytics?.chart || { labels: ['Mon'], primary: [0], secondary: [0] };
    const cats = (store.analytics?.categories || []).map((c, i) => ({ ...c, color: ['#1e5b42', '#4b9f72', '#8bc39c', '#c26d3a'][i % 4] }));
    const filtered = store.donations.filter(matchesSearch);

    if (currentTab === 'overview') {
      main.innerHTML = `
        <div class="welcome-banner">
          <div class="welcome-copy">
            <h2>Namaste, Ananya</h2>
            <p>${k.available_count} Indian surplus listings open in Bengaluru · Run a demand estimate or rule-based NGO match.</p>
          </div>
          <div class="quick-actions-row">
            ${apiStatusChip()}
            <button type="button" class="btn btn-accent" data-action="open-post">+ Post surplus</button>
            <button type="button" class="btn btn-secondary" data-action="goto-forecast">Demand forecast</button>
            <button type="button" class="btn btn-secondary" data-action="goto-matching">Match NGOs</button>
          </div>
        </div>
        ${store.error ? `<div class="api-error-banner">${escapeHtml(store.error)}</div>` : ''}
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Plates Rescued</span><span class="kpi-icon">${ICONS.leaf}</span></div><div class="kpi-value">${k.meals_rescued.toLocaleString('en-IN')}</div><div class="kpi-foot"><span class="trend-pill">Live SQLite</span><span>including baseline</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Active Listings</span><span class="kpi-icon">${ICONS.box}</span></div><div class="kpi-value">${k.active_listings}</div><div class="kpi-foot"><span class="trend-pill">${k.available_count} open</span><span>for NGOs</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">CO₂e Prevented</span><span class="kpi-icon">${ICONS.spark}</span></div><div class="kpi-value">${k.co2e_kg} kg</div><div class="kpi-foot"><span class="trend-pill">${k.total_weight_kg} kg</span><span>food diverted</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Est. 80G &amp; Value</span><span class="kpi-icon">${ICONS.file}</span></div><div class="kpi-value">${formatINR(k.tax_value_inr)}</div><div class="kpi-foot"><span class="trend-pill">₹120/plate</span><span>illustrative</span></div></div>
        </div>
        <div class="grid-charts">
          <section class="panel">
            <div class="panel-head">
              <div><h3 class="panel-title">Surplus Estimate vs. Plates Rescued</h3><p class="panel-subtitle">Sample Bengaluru trend + live SQLite deliveries</p></div>
              <div class="seg-group">${['7d', '30d', '90d'].map((r) => `<button type="button" class="seg-btn ${chartRange === r ? 'is-active' : ''}" data-range="${r}">${r.toUpperCase()}</button>`).join('')}</div>
            </div>
            ${renderAreaChart(ch.primary, ch.secondary, ch.labels, '#1e5b42', '#9fb8a8', 'Plates rescued', 'Estimated surplus')}
          </section>
          <section class="panel">
            <div class="panel-head"><div><h3 class="panel-title">Cuisine Breakdown</h3><p class="panel-subtitle">Live share of posted plates</p></div></div>
            ${renderDonut(cats, String(k.total_listed_meals), 'plates now')}
          </section>
        </div>
        <div class="grid-bottom">
          <section class="panel">
            <div class="panel-head"><div><h3 class="panel-title">Recent Surplus Listings</h3><p class="panel-subtitle">Live status synced with NGOs &amp; Riders</p></div><button type="button" class="btn btn-secondary btn-sm" data-action="goto-listings">View all</button></div>
            ${renderDonorTable(filtered.slice(0, 5))}
          </section>
          <section class="panel">
            <div class="panel-head"><div><h3 class="panel-title">Recent Activity</h3><p class="panel-subtitle">Persisted cross-role audit feed</p></div></div>
            ${renderActivityList(store.activity.slice(0, 6))}
          </section>
        </div>
      `;
    } else if (currentTab === 'listings') {
      const filters = ['All', 'available', 'claimed', 'assigned', 'transit', 'delivered', 'verified'];
      const list = filtered.filter((d) => activeFilter === 'All' || d.status === activeFilter);
      main.innerHTML = `
        <section class="panel">
          <div class="panel-head">
            <div><h3 class="panel-title">All Surplus Listings</h3><p class="panel-subtitle">Edit, toggle Golden Hour −40%, or withdraw unclaimed batches.</p></div>
            <button type="button" class="btn btn-accent" data-action="open-post">+ Post surplus</button>
          </div>
          <div class="filter-bar"><div class="filter-chips">${filters.map((f) => `<button type="button" class="filter-chip ${activeFilter === f ? 'is-active' : ''}" data-filter="${f}">${f === 'All' ? 'All statuses' : f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div></div>
          ${renderDonorTable(list)}
        </section>
      `;
    } else if (currentTab === 'forecast') {
      const inp = store.forecastInput;
      const res = store.forecastResult;
      main.innerHTML = `
        <div class="intel-banner">
          <div class="intel-banner-left"><span class="intel-tag">Estimate · Explainable Model</span><p>Recency-weighted moving average using Indian historical plates consumed, attendance &amp; leftovers (synthetic data).</p></div>
          ${apiStatusChip()}
        </div>
        ${store.error ? `<div class="api-error-banner">${escapeHtml(store.error)}</div>` : ''}
        <div class="forecast-layout">
          <section class="panel">
            <div class="panel-head"><div><h3 class="panel-title">Shift Inputs</h3><p class="panel-subtitle">Adjust parameters &amp; calculate estimate</p></div></div>
            <form id="forecast-api-form" class="forecast-form">
              <div class="field"><label for="fc-profile">Kitchen dataset (Bengaluru)</label>
                <select id="fc-profile">
                  <option value="annapurna-udupi" ${inp.profile_id === 'annapurna-udupi' ? 'selected' : ''}>Annapurna Udupi Kitchen (Tiffin)</option>
                  <option value="spice-route" ${inp.profile_id === 'spice-route' ? 'selected' : ''}>Spice Route Bhojanalaya (Thali)</option>
                  <option value="vidyapeeth-mess" ${inp.profile_id === 'vidyapeeth-mess' ? 'selected' : ''}>Vidyapeeth Annadanam Mess (Hostel)</option>
                </select>
              </div>
              <div class="field"><label for="fc-attendance">Expected attendance (guests)</label>
                <div class="range-pair"><input type="range" id="fc-attendance-range" min="30" max="400" step="5" value="${inp.expected_attendance}"/><span class="range-val" id="fc-attendance-val">${inp.expected_attendance}</span></div>
                <input type="number" id="fc-attendance" min="10" max="2000" value="${inp.expected_attendance}" required/>
              </div>
              <div class="field-row">
                <div class="field"><label for="fc-day">Day of week</label><select id="fc-day">${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((d) => `<option value="${d}" ${inp.day_of_week === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
                <div class="field"><label for="fc-weather">Weather assumption</label><select id="fc-weather"><option value="Normal" ${inp.weather === 'Normal' ? 'selected' : ''}>Normal (1.00×)</option><option value="Monsoon" ${inp.weather === 'Monsoon' ? 'selected' : ''}>Monsoon (0.94×)</option><option value="Summer" ${inp.weather === 'Summer' ? 'selected' : ''}>Summer (0.97×)</option></select></div>
              </div>
              <div class="field"><label for="fc-buffer">Safety prep buffer (%)</label><div class="range-pair"><input type="range" id="fc-buffer" min="0" max="20" step="1" value="${inp.safety_buffer_pct}"/><span class="range-val" id="fc-buffer-val">+${inp.safety_buffer_pct}%</span></div></div>
              <button type="submit" class="btn btn-accent">Calculate demand estimate</button>
              ${res ? `<button type="button" class="btn btn-secondary" id="post-est-surplus-btn">Post est. surplus (${res.estimated_surplus_qty} plates)</button>` : ''}
            </form>
          </section>
          <div>
            ${res ? `
              <div class="forecast-kpis">
                <div class="fkpi-card is-highlight"><span class="fkpi-label">Predicted Demand (Estimate)</span><div class="fkpi-val">${res.predicted_qty} <span style="font-size:1rem">plates</span></div><span class="fkpi-sub">For ${res.inputs.expected_attendance} expected guests</span></div>
                <div class="fkpi-card"><span class="fkpi-label">Suggested Prep Quantity</span><div class="fkpi-val">${res.suggested_prep_qty} <span style="font-size:1rem">plates</span></div><span class="fkpi-sub">Includes +${res.inputs.safety_buffer_pct}% safety buffer</span></div>
                <div class="fkpi-card"><span class="fkpi-label">Estimated Surplus</span><div class="fkpi-val">${res.estimated_surplus_qty} <span style="font-size:1rem">plates</span></div><span class="fkpi-sub">vs. ${res.comparison.historical_habit_surplus_qty} habitual leftover</span></div>
              </div>
              <section class="panel" style="margin-bottom:18px">
                <div class="panel-head"><div><h3 class="panel-title">Historical Shifts vs. Estimate</h3><p class="panel-subtitle">${escapeHtml(res.profile?.name || '')} · ${escapeHtml(res.disclaimer)}</p></div></div>
                ${renderForecastChart(res)}
              </section>
              <section class="panel">
                <div class="panel-head"><div><h3 class="panel-title">How this estimate was calculated</h3><p class="panel-subtitle">Step-by-step explainable Python math</p></div></div>
                <ul class="explain-list">${res.explanation.map((s, i) => `<li data-step="${i + 1}">${escapeHtml(s)}</li>`).join('')}</ul>
                <div class="formula-chips">
                  <span class="formula-chip">Plates/guest: ${res.components.base_per_guest}</span>
                  <span class="formula-chip">Day factor: ${res.components.dow_factor}×</span>
                  <span class="formula-chip">Weather: ${res.components.weather_factor}×</span>
                  <span class="formula-chip">Avg leftover: ${res.components.avg_leftover_rate_pct}%</span>
                  <span class="formula-chip">Avoided over-prep: ${res.comparison.potential_waste_reduction_qty} plates</span>
                </div>
              </section>
            ` : `<section class="panel"><div class="empty-state"><strong>Ready to calculate estimate</strong><p>Submit the form to run the explainable FastAPI weighted moving-average forecast.</p></div></section>`}
          </div>
        </div>
      `;
    } else if (currentTab === 'matching') {
      const inp = store.matchInput;
      const res = store.matchResult;
      main.innerHTML = `
        <div class="intel-banner">
          <div>
            <div class="intel-banner-left"><span class="intel-tag">Rule-Based Recommendations</span><p>Scored out of 100 using an explicit weighted rubric over live Bengaluru SQLite NGO capacities.</p></div>
            <div class="rubric-bar"><span class="rubric-pill">Capacity · 25</span><span class="rubric-pill">Distance · 20</span><span class="rubric-pill">Availability · 20</span><span class="rubric-pill">Storage · 20</span><span class="rubric-pill">Time · 15</span></div>
          </div>
          ${apiStatusChip()}
        </div>
        ${store.error ? `<div class="api-error-banner">${escapeHtml(store.error)}</div>` : ''}
        <div class="forecast-layout">
          <section class="panel">
            <div class="panel-head"><div><h3 class="panel-title">Surplus Batch Details</h3><p class="panel-subtitle">Re-rank Indian NGO partners live</p></div></div>
            <form id="match-api-form" class="forecast-form">
              <div class="field-row">
                <div class="field"><label for="mt-qty">Quantity (plates)</label><input type="number" id="mt-qty" min="1" max="500" value="${inp.quantity_portions}" required/></div>
                <div class="field"><label for="mt-storage">Storage required</label><select id="mt-storage">${['Refrigerated','Ambient','Hot-Held','Frozen'].map((s) => `<option value="${s}" ${inp.storage_required === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
              </div>
              <div class="field-row">
                <div class="field"><label for="mt-expires">Expires in (min)</label><input type="number" id="mt-expires" min="15" max="720" value="${inp.expires_in_minutes}" required/></div>
                <div class="field"><label for="mt-pickup">Pickup time</label><input type="time" id="mt-pickup" value="${inp.pickup_time}" required/></div>
              </div>
              <div class="field"><label for="mt-dist">Max preferred distance (km)</label><div class="range-pair"><input type="range" id="mt-dist" min="2" max="20" step="1" value="${inp.max_distance_km}"/><span class="range-val" id="mt-dist-val">${inp.max_distance_km} km</span></div></div>
              <div class="field"><label>Dietary tags</label><div class="tag-checkbox-row" id="mt-tags">${['Pure Veg','Jain','Vegan','Halal','Nut-Free','Gluten-Free'].map((t) => `<label class="tag-check"><input type="checkbox" value="${t}" ${inp.dietary_tags.includes(t) ? 'checked' : ''}/> ${t}</label>`).join('')}</div></div>
              <button type="submit" class="btn btn-accent">Find best NGO matches</button>
            </form>
          </section>
          <div class="match-grid">
            ${res && res.recommendations ? res.recommendations.map((ngo, idx) => {
              const bd = ngo.breakdown;
              const ringCls = ngo.score >= 80 ? '' : ngo.score >= 60 ? 'is-mid' : 'is-low';
              const tierCls = ngo.score >= 80 ? 'badge-available' : ngo.score >= 60 ? 'badge-claimed' : ngo.score >= 40 ? 'badge-soon' : 'badge-slate';
              const crit = [['Capacity', bd.capacity.earned, bd.capacity.max], ['Distance', bd.distance.earned, bd.distance.max], ['Avail.', bd.availability.earned, bd.availability.max], ['Storage', bd.storage.earned, bd.storage.max], ['Time', bd.time.earned, bd.time.max]];
              return `
                <article class="match-card ${idx === 0 && ngo.score >= 60 ? 'is-best' : ''}">
                  <div class="match-card-head">
                    <div>
                      <div class="match-title-row"><h4>#${idx + 1} ${escapeHtml(ngo.name)}</h4><span class="badge ${tierCls}">${escapeHtml(ngo.tier)}</span></div>
                      <div class="match-meta">${escapeHtml(ngo.neighborhood)} · ${ngo.distance_km} km (~${ngo.estimated_arrival_min} min) · ${ngo.available_slots}/${ngo.capacity_total} open slots · Open ${escapeHtml(ngo.open_hours)}</div>
                    </div>
                    <div class="score-box"><div class="score-ring ${ringCls}"><strong>${ngo.score}</strong><span>/ 100</span></div></div>
                  </div>
                  <div class="breakdown-grid">${crit.map(([l,e,m]) => `<div class="bd-cell"><span>${l}<strong>${e}/${m}</strong></span><div class="bd-track"><i style="width:${Math.round((e/m)*100)}%"></i></div></div>`).join('')}</div>
                  <div class="reasons-grid">
                    <ul class="reason-list">${ngo.reasons.map((r) => `<li class="is-good">✓ ${escapeHtml(r)}</li>`).join('')}${ngo.warnings.map((w) => `<li class="is-warn">! ${escapeHtml(w)}</li>`).join('')}</ul>
                    <button type="button" class="btn ${idx === 0 && ngo.score >= 60 ? 'btn-accent' : 'btn-secondary'} btn-sm" data-assign-ngo="${ngo.id}">Assign to NGO</button>
                  </div>
                </article>`;
            }).join('') : `<section class="panel"><div class="empty-state"><strong>Ready to rank NGOs</strong><p>Click “Find best NGO matches” to score partners out of 100.</p></div></section>`}
          </div>
        </div>
      `;
    } else if (currentTab === 'pickups') {
      const list = filtered.filter((d) => ['claimed','assigned','transit','delivered','verified'].includes(d.status));
      main.innerHTML = `<section class="panel"><div class="panel-head"><div><h3 class="panel-title">Scheduled Pickups &amp; Handoffs</h3><p class="panel-subtitle">Synced with Akshaya Seva &amp; Bengaluru scooter riders</p></div></div>${renderDonorTable(list)}</section>`;
    } else if (currentTab === 'impact') {
      main.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Annualized Plates</span></div><div class="kpi-value">${(k.meals_rescued * 12).toLocaleString('en-IN')}</div><div class="kpi-foot"><span class="trend-pill">Projected</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Water Saved</span></div><div class="kpi-value">${Math.round(k.water_litres / 1000).toLocaleString('en-IN')}k L</div><div class="kpi-foot"><span class="trend-pill">Modeled</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">FSSAI Logs</span></div><div class="kpi-value">${store.donations.filter((d) => d.status === 'verified').length}</div><div class="kpi-foot"><span class="trend-pill">Temp verified</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Est. 80G Value</span></div><div class="kpi-value">${formatINR(k.tax_value_inr)}</div><div class="kpi-foot"><span class="trend-pill">INR</span></div></div>
        </div>
        <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Monthly Seva &amp; 80G Impact Summary</h3><p class="panel-subtitle">Download real CSV export directly from FastAPI SQLite database.</p></div><button type="button" class="btn btn-accent" data-action="export-csv">Download CSV report</button></div>${renderBarChart([360, 412, k.meals_rescued], [350, 400, 480], ['Oct','Nov','Dec'], '#1e5b42', '#b9d6c2', 'Plates rescued', 'Target goal')}</section>
      `;
    }
  }

  function renderDonorTable(list) {
    if (!list.length) return emptyStateHtml('No matching surplus listings', 'Post a new Indian surplus batch or adjust your search query.', `<button type="button" class="btn btn-accent btn-sm" data-action="open-post">+ Post surplus</button>`, ICONS.box);
    return `
      <div class="table-wrap"><table class="saas-table">
        <thead><tr><th>Surplus Dish</th><th>Plates</th><th>Status</th><th>Window / NGO</th><th style="text-align:right">Actions</th></tr></thead>
        <tbody>${list.map((d) => `
          <tr>
            <td><span class="item-primary">${escapeHtml(d.title)}</span><span class="item-sub">${escapeHtml(d.id)} · ${escapeHtml(d.category)} · ${d.temp_c}°C ${d.golden_hour ? '· <strong>Golden Hour −40%</strong>' : ''}</span></td>
            <td><strong>${d.portions}</strong><span class="item-sub">${d.weight_kg} kg</span></td>
            <td>${statusBadge(d.status)} ${d.urgency === 'Soon' && d.status === 'available' ? '<span class="badge badge-soon">Expiring soon</span>' : ''}</td>
            <td>${escapeHtml(d.window)}<span class="item-sub">${escapeHtml(d.receiver || 'Unclaimed')}</span></td>
            <td><div class="table-actions">${d.status === 'available' ? `<button type="button" class="btn btn-soft btn-sm" data-toggle-golden="${d.id}">${d.golden_hour ? 'Standard' : 'Golden Hr'}</button><button type="button" class="btn btn-secondary btn-sm" data-edit-don="${d.id}">Edit</button><button type="button" class="btn btn-danger-ghost btn-sm" data-delete-don="${d.id}">Remove</button>` : `<span class="item-sub" style="padding:4px 8px">${d.rider ? escapeHtml(d.rider) : 'Awaiting rider'}</span>`}</div></td>
          </tr>`).join('')}</tbody>
      </table></div>
    `;
  }

  /* ------------------------------------------------------------------------
     RECEIVER Views (Orange)
     ------------------------------------------------------------------------ */
  function renderReceiverView(main) {
    const k = store.analytics?.kpis || { available_count: 0, incoming_count: 0, open_slots: 0, capacity_total: 140, verified_meals: 0 };
    const available = store.donations.filter((d) => d.status === 'available' && matchesSearch(d));
    const incoming = store.donations.filter((d) => ['claimed','assigned','transit','delivered'].includes(d.status) && matchesSearch(d));
    const verified = store.donations.filter((d) => d.status === 'verified' && matchesSearch(d));
    const prefs = store.settings.receiver.dietary_prefs || [];

    if (currentTab === 'overview') {
      const ch = store.analytics?.chart || { labels: ['Mon'], primary: [0], secondary: [0] };
      main.innerHTML = `
        <div class="welcome-banner">
          <div class="welcome-copy"><h2>Namaste, Rajesh</h2><p>${available.length} fresh Indian food batches nearby · ${k.open_slots} plate slots open at Akshaya Seva.</p></div>
          <div class="quick-actions-row">${apiStatusChip()}<button type="button" class="btn btn-accent" data-action="goto-browse">Claim food</button><button type="button" class="btn btn-secondary" data-action="goto-incoming">Verify deliveries</button></div>
        </div>
        ${store.error ? `<div class="api-error-banner">${escapeHtml(store.error)}</div>` : ''}
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Available Nearby</span><span class="kpi-icon">${ICONS.heart}</span></div><div class="kpi-value">${available.length}</div><div class="kpi-foot"><span class="trend-pill">${available.reduce((s,d)=>s+d.portions,0)} plates</span><span>ready to claim</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Incoming Tonight</span><span class="kpi-icon">${ICONS.truck}</span></div><div class="kpi-value">${incoming.length}</div><div class="kpi-foot"><span class="trend-pill">${incoming.reduce((s,d)=>s+d.portions,0)} plates</span><span>reserved</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Verified Received</span><span class="kpi-icon">${ICONS.box}</span></div><div class="kpi-value">${k.verified_meals + 142}</div><div class="kpi-foot"><span class="trend-pill">FSSAI</span><span>logged safely</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Open Storage Slots</span><span class="kpi-icon">${ICONS.sliders}</span></div><div class="kpi-value">${k.open_slots}</div><div class="kpi-foot"><span class="trend-pill">${k.capacity_total} max</span><span>capacity</span></div></div>
        </div>
        <div class="grid-charts">
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Plates Received vs. Target</h3><p class="panel-subtitle">Bengaluru dinner &amp; tiffin coverage</p></div><div class="seg-group">${['7d','30d','90d'].map((r) => `<button type="button" class="seg-btn ${chartRange === r ? 'is-active' : ''}" data-range="${r}">${r.toUpperCase()}</button>`).join('')}</div></div>${renderBarChart(ch.primary, ch.secondary, ch.labels, '#c45d27', '#f0cfb9', 'Received', 'Target')}</section>
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Dietary Preference Mix</h3><p class="panel-subtitle">Indian kitchen safety tags</p></div></div>${renderDonut([{label:'Pure Veg',value:54,color:'#c45d27'},{label:'Jain',value:20,color:'#e68c53'},{label:'Halal',value:16,color:'#f1c29f'},{label:'Gluten-Free',value:10,color:'#8c3d14'}], '100%', 'tagged')}</section>
        </div>
        <div class="grid-bottom">
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Incoming &amp; Pending Verification</h3><p class="panel-subtitle">Log FSSAI arrival temp after drop-off</p></div></div>${renderReceiverTable(incoming)}</section>
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Recent Activity</h3><p class="panel-subtitle">Live SQLite updates</p></div></div>${renderActivityList(store.activity.slice(0, 5))}</section>
        </div>
      `;
    } else if (currentTab === 'browse') {
      const filters = ['All','Pure Veg','Jain','Vegan','Halal','Nut-Free','Gluten-Free'];
      const list = available.filter((d) => activeFilter === 'All' || (d.tags || []).includes(activeFilter));
      main.innerHTML = `
        <div class="filter-bar"><div class="filter-chips">${filters.map((f) => `<button type="button" class="filter-chip ${activeFilter === f ? 'is-active' : ''}" data-filter="${f}">${f}</button>`).join('')}</div><span class="badge badge-available">${k.open_slots} open slots</span></div>
        ${list.length ? `<div class="card-grid">${list.map((d) => {
          const thumb = CATEGORY_IMAGES[d.category] || './assets/bowl-feature.jpg';
          return `
          <article class="listing-card has-thumb">
            <div class="lc-thumb">
              <img src="${thumb}" alt="${escapeHtml(d.title)}" loading="lazy" />
              <span class="lc-thumb-badge">${d.urgency === 'Soon' ? '<span class="badge badge-soon">Expiring soon</span>' : '<span class="badge badge-available">Fresh batch</span>'}</span>
              <span class="lc-thumb-cat">${escapeHtml(d.category)}</span>
            </div>
            <div class="lc-body">
              <div class="lc-head"><div><h3 class="lc-title">${escapeHtml(d.title)}</h3><span class="lc-meta">${escapeHtml(d.donor)} · ${d.distance_km} km away</span></div></div>
              <div class="chip-list">${(d.tags || []).map((t) => `<span class="diet-chip">${escapeHtml(t)}</span>`).join('')}</div>
              <div class="lc-stats"><div><strong>${d.portions}</strong><span>Plates</span></div><div><strong>${d.weight_kg} kg</strong><span>Weight</span></div><div><strong>${d.temp_c}°C</strong><span>Temp</span></div></div>
              <div class="lc-foot"><span class="lc-meta">${escapeHtml(d.window)}</span><button type="button" class="btn btn-accent btn-sm" data-claim-don="${d.id}">Claim batch</button></div>
            </div>
          </article>`;
        }).join('')}</div>` : emptyStateHtml(`No available listings match "${activeFilter}"`, 'Switch to Donor to post Indian surplus food or reset your filter.', `<button type="button" class="btn btn-secondary btn-sm" data-filter="All">Show all batches</button>`, ICONS.heart)}
      `;
    } else if (currentTab === 'incoming') {
      main.innerHTML = `<section class="panel"><div class="panel-head"><div><h3 class="panel-title">Incoming Deliveries</h3><p class="panel-subtitle">Release unassigned claims or verify arrival temp.</p></div></div>${renderReceiverTable(incoming)}</section>`;
    } else if (currentTab === 'capacity') {
      const used = Math.max(0, k.capacity_total - k.open_slots);
      main.innerHTML = `
        <div class="grid-2">
          <section class="panel">
            <div class="panel-head"><div><h3 class="panel-title">Storage &amp; Receiving Window</h3><p class="panel-subtitle">Saved directly to SQLite (syncs NGO matching scores!)</p></div></div>
            <form id="capacity-form" class="settings-form">
              <div class="field-row"><div class="field"><label for="cap-total">Daily plate capacity</label><input type="number" id="cap-total" min="20" max="1000" value="${store.settings.receiver.capacity_total}" required/></div><div class="field"><label for="cap-window">Receiving window</label><input type="text" id="cap-window" value="${escapeHtml(store.settings.receiver.pickup_window)}" required/></div></div>
              <div class="field"><label>Accepted dietary tags</label><div class="tag-checkbox-row" id="cap-prefs">${['Pure Veg','Jain','Vegan','Halal','Nut-Free','Gluten-Free'].map((t) => `<label class="tag-check"><input type="checkbox" value="${t}" ${prefs.includes(t) ? 'checked' : ''}/> ${t}</label>`).join('')}</div></div>
              <div><button type="submit" class="btn btn-accent">Save preferences</button></div>
            </form>
          </section>
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Live Utilization</h3><p class="panel-subtitle">Reserved vs. free slots</p></div></div>${renderDonut([{label:'Reserved',value:used||1,color:'#c45d27'},{label:'Open slots',value:k.open_slots||1,color:'#f1ccb3'}], String(k.open_slots), 'slots free')}</section>
        </div>
      `;
    } else if (currentTab === 'logs') {
      main.innerHTML = `<section class="panel"><div class="panel-head"><div><h3 class="panel-title">FSSAI Verified Safety Logs</h3><p class="panel-subtitle">Complete temperature-checked audit trail</p></div><button type="button" class="btn btn-secondary btn-sm" data-action="export-csv">Export CSV</button></div>${renderReceiverTable(verified, true)}</section>`;
    }
  }

  function renderReceiverTable(list, isHistory = false) {
    if (!list.length) return emptyStateHtml(isHistory ? 'No verified FSSAI logs yet' : 'No incoming deliveries', isHistory ? 'Verify a delivered batch to populate your FSSAI safety audit trail.' : 'Claim fresh Indian surplus batches from the Available Food tab.', isHistory ? '' : `<button type="button" class="btn btn-accent btn-sm" data-action="goto-browse">Browse available food</button>`, isHistory ? ICONS.shield : ICONS.truck);
    return `
      <div class="table-wrap"><table class="saas-table">
        <thead><tr><th>Dish Batch</th><th>Plates</th><th>Status</th><th>Temp / Rider</th><th style="text-align:right">Actions</th></tr></thead>
        <tbody>${list.map((d) => `
          <tr>
            <td><span class="item-primary">${escapeHtml(d.title)}</span><span class="item-sub">${escapeHtml(d.donor)} · ${escapeHtml(d.id)}</span></td>
            <td><strong>${d.portions}</strong><span class="item-sub">${d.weight_kg} kg</span></td>
            <td>${statusBadge(d.status)}</td>
            <td>${d.temp_c}°C<span class="item-sub">${escapeHtml(d.rider || 'Waiting for rider')}</span></td>
            <td><div class="table-actions">${d.status === 'delivered' ? `<button type="button" class="btn btn-accent btn-sm" data-open-verify="${d.id}">Verify receipt</button>` : d.status === 'claimed' ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-release-don="${d.id}">Release</button>` : `<span class="item-sub" style="padding:4px 8px">${d.status === 'verified' ? 'FSSAI logged' : `ETA ${d.eta_min}m`}</span>`}</div></td>
          </tr>`).join('')}</tbody>
      </table></div>
    `;
  }

  /* ------------------------------------------------------------------------
     RIDER Views (Blue)
     ------------------------------------------------------------------------ */
  function renderRiderView(main) {
    const k = store.analytics?.kpis || { completed_runs: 0, rider_hours: 32.5, co2e_kg: 0 };
    const openRuns = store.donations.filter((d) => d.status === 'claimed' && matchesSearch(d));
    const activeRun = store.donations.find((d) => ['assigned','transit'].includes(d.status));
    const completed = store.donations.filter((d) => ['delivered','verified'].includes(d.status) && matchesSearch(d));
    const rp = store.settings.rider;

    if (currentTab === 'overview') {
      main.innerHTML = `
        <div class="welcome-banner">
          <div class="welcome-copy"><h2>Hey Arjun, ready for a seva run?</h2><p>${openRuns.length} Bengaluru pickups waiting · Status: <strong>${rp.online ? 'Online' : 'Offline'}</strong></p></div>
          <div class="quick-actions-row">${apiStatusChip()}<button type="button" class="btn btn-accent" data-action="goto-runs">View ${openRuns.length} open runs</button><button type="button" class="btn btn-secondary" data-action="toggle-online">${rp.online ? 'Pause alerts' : 'Go online'}</button></div>
        </div>
        ${store.error ? `<div class="api-error-banner">${escapeHtml(store.error)}</div>` : ''}
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Open Runs</span><span class="kpi-icon">${ICONS.map}</span></div><div class="kpi-value">${openRuns.length}</div><div class="kpi-foot"><span class="trend-pill">${rp.max_radius} km</span><span>radius</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Completed Runs</span><span class="kpi-icon">${ICONS.truck}</span></div><div class="kpi-value">${k.completed_runs + 44}</div><div class="kpi-foot"><span class="trend-pill">Live</span><span>verified drops</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Volunteer Hours</span><span class="kpi-icon">${ICONS.clock}</span></div><div class="kpi-value">${rp.total_hours}h</div><div class="kpi-foot"><span class="trend-pill">${escapeHtml(rp.vehicle)}</span></div></div>
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">CO₂e Prevented</span><span class="kpi-icon">${ICONS.leaf}</span></div><div class="kpi-value">${k.co2e_kg} kg</div><div class="kpi-foot"><span class="trend-pill">Hub total</span></div></div>
        </div>
        ${activeRun ? renderActiveDeliveryHero(activeRun) : ''}
        <div class="grid-charts">
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Weekly Runs &amp; Est. Transit Time</h3><p class="panel-subtitle">Indiranagar &amp; Koramangala scooter corridor</p></div></div>${renderAreaChart([2,3,2,4,3,5,Math.max(1,completed.length)], [12,11,13,10,11,9,11], ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], '#1d5f8a', '#8fbdd9', 'Completed runs', 'Est. ETA (mins)')}</section>
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Recent Activity</h3><p class="panel-subtitle">Live dispatch timeline</p></div></div>${renderActivityList(store.activity.slice(0, 5))}</section>
        </div>
      `;
    } else if (currentTab === 'runs') {
      main.innerHTML = openRuns.length ? `<div class="card-grid">${openRuns.map((d) => `
        <article class="listing-card">
          <div class="lc-head"><div><h3 class="lc-title">${escapeHtml(d.title)}</h3><span class="lc-meta">${escapeHtml(d.donor)} → ${escapeHtml(d.receiver || 'NGO')}</span></div><span class="badge badge-claimed">Ready</span></div>
          <div class="lc-stats"><div><strong>${d.distance_km} km</strong><span>Distance</span></div><div><strong>${d.portions}</strong><span>Plates</span></div><div><strong>${d.eta_min}m</strong><span>Est. trip</span></div></div>
          <div class="lc-foot"><span class="lc-meta">${escapeHtml(d.window)}</span><button type="button" class="btn btn-accent btn-sm" data-accept-run="${d.id}">Accept run</button></div>
        </article>`).join('')}</div>` : emptyStateHtml('No open pickup runs right now', 'Claim a donation as Receiver (Akshaya Seva) to queue a new Bengaluru pickup run.', `<button type="button" class="btn btn-secondary btn-sm" data-action="switch-to-receiver">Switch to Receiver</button>`, ICONS.map);
    } else if (currentTab === 'active') {
      const actives = store.donations.filter((d) => ['assigned','transit'].includes(d.status));
      main.innerHTML = actives.length ? actives.map(renderActiveDeliveryHero).join('') : emptyStateHtml('No active delivery right now', 'Accept an open pickup run from Open Runs to begin step-by-step live tracking.', `<button type="button" class="btn btn-accent btn-sm" data-action="goto-runs">Browse open runs</button>`, ICONS.truck);
    } else if (currentTab === 'history') {
      main.innerHTML = `<section class="panel"><div class="panel-head"><div><h3 class="panel-title">Completed Route History</h3><p class="panel-subtitle">Delivered &amp; FSSAI-verified Bengaluru runs</p></div><button type="button" class="btn btn-secondary btn-sm" data-action="export-csv">Export CSV</button></div><div class="table-wrap"><table class="saas-table"><thead><tr><th>Run</th><th>Route</th><th>Plates</th><th>Status</th><th>Logged</th></tr></thead><tbody>${completed.map((d) => `<tr><td><span class="item-primary">${escapeHtml(d.title)}</span><span class="item-sub">${escapeHtml(d.id)}</span></td><td>${escapeHtml(d.donor)}<span class="item-sub">→ ${escapeHtml(d.receiver || '')}</span></td><td><strong>${d.portions}</strong><span class="item-sub">${d.distance_km} km</span></td><td>${statusBadge(d.status)}</td><td>${escapeHtml(d.created_at)}</td></tr>`).join('')}</tbody></table></div></section>`;
    } else if (currentTab === 'hours') {
      main.innerHTML = `
        <div class="grid-2">
          <section class="panel">
            <div class="panel-head"><div><h3 class="panel-title">Rider Alert Preferences</h3><p class="panel-subtitle">Persisted to SQLite</p></div></div>
            <form id="rider-pref-form" class="settings-form">
              <div class="field-row">
                <div class="field"><label for="rider-vehicle">Vehicle</label><select id="rider-vehicle">${['Electric Scooter','Cargo E-Bike','Auto / Van','Cycle'].map((v) => `<option ${rp.vehicle === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
                <div class="field"><label for="rider-radius">Max radius (km)</label><input type="number" step="0.5" min="1" max="25" id="rider-radius" value="${rp.max_radius}"/></div>
              </div>
              <div><button type="submit" class="btn btn-accent">Save settings</button></div>
            </form>
          </section>
          <section class="panel"><div class="panel-head"><div><h3 class="panel-title">Category Breakdown</h3><p class="panel-subtitle">Volunteer delivery mix</p></div></div>${renderDonut([{label:'North Indian Thali',value:40,color:'#1d5f8a'},{label:'South Indian Tiffin',value:34,color:'#4f97c6'},{label:'Biryani & Rice',value:26,color:'#9fc8e2'}], `${rp.total_hours}h`, 'logged')}</section>
        </div>
      `;
    }
  }

  function renderActiveDeliveryHero(run) {
    const isTransit = run.status === 'transit';
    return `
      <div class="delivery-hero">
        <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff">${isTransit ? 'In Transit' : 'Assigned to You'} · ${escapeHtml(run.id)}</span>
        <h3>${escapeHtml(run.title)}</h3>
        <p>Pickup: <strong>${escapeHtml(run.donor)}</strong> → Drop-off: <strong>${escapeHtml(run.receiver || 'NGO')}</strong> · ${run.portions} plates (${run.weight_kg} kg) · ${run.temp_c}°C</p>
        <div class="route-stepper">
          <div class="route-step is-done"><strong>01 Accepted</strong><span>Confirmed</span></div>
          <div class="route-step ${isTransit ? 'is-done' : 'is-current'}"><strong>02 Pickup</strong><span>${isTransit ? 'Verified' : 'Head to kitchen'}</span></div>
          <div class="route-step ${isTransit ? 'is-current' : ''}"><strong>03 In Transit</strong><span>${isTransit ? 'ETA ' + run.eta_min + ' mins' : 'Pending'}</span></div>
          <div class="route-step"><strong>04 Delivered</strong><span>FSSAI handoff</span></div>
        </div>
        <div class="delivery-hero-actions">
          ${!isTransit ? `<button type="button" class="btn btn-white" data-pickup-run="${run.id}">Confirm pickup &amp; start transit</button>` : `<button type="button" class="btn btn-white" data-deliver-run="${run.id}">Mark delivered</button>`}
          <button type="button" class="btn btn-glass" data-return-run="${run.id}">Return to queue</button>
        </div>
      </div>
    `;
  }

  function renderActivityList(items) {
    return `<div class="activity-list">${items.map((a) => `<div class="activity-item"><span class="act-icon act-${a.role}">${a.role === 'donor' ? 'D' : a.role === 'receiver' ? 'R' : 'C'}</span><div class="act-body"><strong>${escapeHtml(a.title)}</strong><span>${escapeHtml(a.desc)}</span><span class="act-time">${escapeHtml(a.time)}</span></div></div>`).join('')}</div>`;
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  function bindMainEvents() {
    const main = document.getElementById('dashboard-main');

    main.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => { chartRange = b.dataset.range; syncAll(); }));
    main.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => { activeFilter = b.dataset.filter; renderAll(); }));

    main.querySelectorAll('[data-action]').forEach((b) => {
      b.addEventListener('click', async () => {
        const a = b.dataset.action;
        if (a === 'open-post') openDonationModal();
        if (a === 'export-csv') window.open(`${API_BASE}/export/csv`, '_blank');
        if (a === 'goto-listings') { currentTab = 'listings'; syncAll(); }
        if (a === 'goto-forecast') { currentTab = 'forecast'; syncAll(); }
        if (a === 'goto-matching') { currentTab = 'matching'; syncAll(); }
        if (a === 'goto-browse') { currentTab = 'browse'; syncAll(); }
        if (a === 'goto-incoming') { currentTab = 'incoming'; syncAll(); }
        if (a === 'goto-runs') { currentTab = 'runs'; syncAll(); }
        if (a === 'toggle-online') toggleRiderOnline();
        if (a === 'switch-to-receiver') switchRole('receiver', 'browse');
      });
    });

    // Forecast sliders + submit
    const ar = document.getElementById('fc-attendance-range');
    const ai = document.getElementById('fc-attendance');
    const av = document.getElementById('fc-attendance-val');
    if (ar && ai && av) {
      ar.addEventListener('input', () => { ai.value = ar.value; av.textContent = ar.value; });
      ai.addEventListener('input', () => { ar.value = Math.min(400, Math.max(30, Number(ai.value) || 30)); av.textContent = ai.value; });
    }
    const br = document.getElementById('fc-buffer');
    const bv = document.getElementById('fc-buffer-val');
    if (br && bv) br.addEventListener('input', () => { bv.textContent = `+${br.value}%`; });

    document.getElementById('forecast-api-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      store.forecastInput = {
        profile_id: document.getElementById('fc-profile').value,
        expected_attendance: Number(document.getElementById('fc-attendance').value) || 180,
        day_of_week: document.getElementById('fc-day').value,
        weather: document.getElementById('fc-weather').value,
        safety_buffer_pct: Number(document.getElementById('fc-buffer').value) || 0,
      };
      try {
        store.forecastResult = await api('/forecast', { method: 'POST', body: JSON.stringify(store.forecastInput) });
        store.live = true;
        renderAll();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.getElementById('post-est-surplus-btn')?.addEventListener('click', () => {
      const est = store.forecastResult;
      if (!est) return;
      openDonationModal();
      document.getElementById('don-title').value = `${est.profile?.name || 'Kitchen'} Surplus (${est.inputs.day_of_week})`;
      document.getElementById('don-portions').value = Math.max(1, est.estimated_surplus_qty);
      document.getElementById('don-weight').value = Math.max(0.5, Number((est.estimated_surplus_qty * 0.55).toFixed(1)));
    });

    // Matching slider + submit
    const md = document.getElementById('mt-dist');
    const mv = document.getElementById('mt-dist-val');
    if (md && mv) md.addEventListener('input', () => { mv.textContent = `${md.value} km`; });

    document.getElementById('match-api-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      store.matchInput = {
        quantity_portions: Number(document.getElementById('mt-qty').value) || 32,
        storage_required: document.getElementById('mt-storage').value,
        expires_in_minutes: Number(document.getElementById('mt-expires').value) || 90,
        pickup_time: document.getElementById('mt-pickup').value || '18:30',
        max_distance_km: Number(document.getElementById('mt-dist').value) || 12,
        dietary_tags: Array.from(document.querySelectorAll('#mt-tags input:checked')).map((c) => c.value),
      };
      try {
        store.matchResult = await api('/match-ngos', { method: 'POST', body: JSON.stringify(store.matchInput) });
        store.live = true;
        renderAll();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    main.querySelectorAll('[data-assign-ngo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const created = await api('/donations/assign-matched', {
            method: 'POST',
            body: JSON.stringify({
              ngo_id: btn.dataset.assignNgo,
              quantity_portions: store.matchInput.quantity_portions,
              storage_required: store.matchInput.storage_required,
              pickup_time: store.matchInput.pickup_time,
              expires_in_minutes: store.matchInput.expires_in_minutes,
              dietary_tags: store.matchInput.dietary_tags,
            }),
          });
          showToast(`Assigned ${created.id} to ${created.receiver}! Rider notified.`);
          store.matchResult = null;
          currentTab = 'pickups';
          await syncAll();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    // Donor CRUD
    main.querySelectorAll('[data-toggle-golden]').forEach((btn) => btn.addEventListener('click', async () => {
      const item = store.donations.find((d) => d.id === btn.dataset.toggleGolden);
      if (!item) return;
      try {
        await api(`/donations/${item.id}`, { method: 'PATCH', body: JSON.stringify({ golden_hour: !item.golden_hour }) });
        showToast(!item.golden_hour ? `Golden Hour −40% enabled for ${item.id}` : `Restored standard mode for ${item.id}`);
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));
    main.querySelectorAll('[data-edit-don]').forEach((btn) => btn.addEventListener('click', () => openDonationModal(btn.dataset.editDon)));
    main.querySelectorAll('[data-delete-don]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await api(`/donations/${btn.dataset.deleteDon}`, { method: 'DELETE' });
        showToast(`Removed ${btn.dataset.deleteDon}`);
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));

    // Receiver actions
    main.querySelectorAll('[data-claim-don]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        const res = await api(`/donations/${btn.dataset.claimDon}/claim`, {
          method: 'POST',
          body: JSON.stringify({ receiver_id: store.settings.receiver.ngo_id || 'NGO-01', receiver_name: store.settings.receiver.org }),
        });
        showToast(`Claimed ${res.id}! Queued for Bengaluru riders.`);
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));
    main.querySelectorAll('[data-release-don]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await api(`/donations/${btn.dataset.releaseDon}/release`, { method: 'POST' });
        showToast(`Released ${btn.dataset.releaseDon} back to available pool.`);
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));
    main.querySelectorAll('[data-open-verify]').forEach((btn) => btn.addEventListener('click', () => {
      const item = store.donations.find((d) => d.id === btn.dataset.openVerify);
      if (!item) return;
      document.getElementById('verify-item-id').value = item.id;
      document.getElementById('verify-temp').value = item.temp_c;
      document.getElementById('verify-modal-desc').textContent = `Log arrival temperature for ${item.title} (${item.portions} plates).`;
      document.getElementById('verify-modal').hidden = false;
    }));

    // Rider actions
    main.querySelectorAll('[data-accept-run]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await api(`/donations/${btn.dataset.acceptRun}/accept`, { method: 'POST', body: JSON.stringify({ rider_name: store.settings.rider.name }) });
        showToast(`Accepted run ${btn.dataset.acceptRun}!`);
        currentTab = 'active';
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));
    main.querySelectorAll('[data-pickup-run]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await api(`/donations/${btn.dataset.pickupRun}/pickup`, { method: 'POST', body: JSON.stringify({}) });
        showToast(`Pickup confirmed — ${btn.dataset.pickupRun} is In Transit!`);
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));
    main.querySelectorAll('[data-deliver-run]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await api(`/donations/${btn.dataset.deliverRun}/deliver`, { method: 'POST' });
        showToast(`Delivered ${btn.dataset.deliverRun}! +0.3 volunteer hrs logged.`);
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));
    main.querySelectorAll('[data-return-run]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await api(`/donations/${btn.dataset.returnRun}/return`, { method: 'POST' });
        showToast(`Returned ${btn.dataset.returnRun} to Open Runs.`);
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    }));

    // Settings
    document.getElementById('capacity-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/settings/receiver', {
          method: 'PUT',
          body: JSON.stringify({
            capacity_total: Number(document.getElementById('cap-total').value) || 140,
            pickup_window: document.getElementById('cap-window').value.trim(),
            dietary_prefs: Array.from(document.querySelectorAll('#cap-prefs input:checked')).map((i) => i.value),
          }),
        });
        showToast('Saved storage capacity & dietary preferences to SQLite.');
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    });
    document.getElementById('rider-pref-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const vehicle = document.getElementById('rider-vehicle').value;
      try {
        await api('/settings/rider', {
          method: 'PUT',
          body: JSON.stringify({ vehicle, max_radius: Number(document.getElementById('rider-radius').value) || 5, org: `Indiranagar Hub · ${vehicle}` }),
        });
        showToast('Saved rider alert preferences.');
        await syncAll();
      } catch (err) { showToast(err.message, true); }
    });
  }

  /* ------------------------------------------------------------------------
     Shell Controls & Modals
     ------------------------------------------------------------------------ */
  function openDonationModal(editId = null) {
    const modal = document.getElementById('donation-modal');
    const editInput = document.getElementById('don-edit-id');
    if (editId) {
      const item = store.donations.find((d) => d.id === editId);
      if (!item) return;
      editInput.value = item.id;
      document.getElementById('donation-modal-title').textContent = `Edit ${item.id}`;
      document.getElementById('donation-submit-btn').textContent = 'Save changes';
      document.getElementById('don-title').value = item.title;
      document.getElementById('don-category').value = item.category;
      document.getElementById('don-temp').value = item.temp_c;
      document.getElementById('don-portions').value = item.portions;
      document.getElementById('don-weight').value = item.weight_kg;
      document.getElementById('don-window').value = item.window;
      document.getElementById('don-urgency').value = item.urgency;
      document.querySelectorAll('#don-tags input').forEach((cb) => { cb.checked = (item.tags || []).includes(cb.value); });
    } else {
      editInput.value = '';
      document.getElementById('donation-modal-title').textContent = 'Post Indian surplus food';
      document.getElementById('donation-submit-btn').textContent = 'Publish surplus';
      document.getElementById('donation-form').reset();
      document.getElementById('don-temp').value = '58.0';
      document.getElementById('don-portions').value = '25';
      document.getElementById('don-weight').value = '13';
      document.getElementById('don-window').value = '7:15 – 8:15 PM';
    }
    modal.hidden = false;
  }

  function closeModals() { document.querySelectorAll('.modal-backdrop').forEach((m) => (m.hidden = true)); }
  function closeDropdowns() {
    document.getElementById('notif-menu').hidden = true;
    document.getElementById('notif-toggle').setAttribute('aria-expanded', 'false');
    document.getElementById('profile-menu').hidden = true;
    document.getElementById('profile-toggle').setAttribute('aria-expanded', 'false');
  }
  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-scrim').hidden = true;
    document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', 'false');
  }

  async function toggleRiderOnline() {
    try {
      await api('/settings/rider', { method: 'PUT', body: JSON.stringify({ online: !store.settings.rider.online }) });
      showToast(!store.settings.rider.online ? 'You are now Online!' : 'You are now Offline.');
      await syncAll();
    } catch (err) { showToast(err.message, true); }
  }

  async function switchRole(role, tab = 'overview') {
    currentRole = role;
    currentTab = tab;
    activeFilter = 'All';
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('role', role);
    window.history.replaceState({}, '', nextUrl.toString());
    closeDropdowns();
    closeMobileSidebar();
    await syncAll();
  }

  function renderAll() {
    renderChrome();
    const main = document.getElementById('dashboard-main');
    if (currentRole === 'donor') renderDonorView(main);
    else if (currentRole === 'receiver') renderReceiverView(main);
    else renderRiderView(main);
    bindMainEvents();
  }

  document.querySelectorAll('.role-pill[data-switch-role]').forEach((b) => b.addEventListener('click', () => switchRole(b.dataset.switchRole)));
  document.getElementById('topbar-primary-btn').addEventListener('click', () => {
    if (currentRole === 'donor') openDonationModal();
    else if (currentRole === 'receiver') { currentTab = 'browse'; syncAll(); }
    else toggleRiderOnline();
  });
  document.getElementById('global-search').addEventListener('input', (e) => { searchQuery = e.target.value; renderAll(); });

  document.getElementById('notif-toggle').addEventListener('click', (e) => {
    e.stopPropagation();
    const m = document.getElementById('notif-menu');
    const open = m.hidden;
    closeDropdowns();
    m.hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  document.getElementById('mark-all-read').addEventListener('click', async () => {
    try { await api(`/notifications/mark-all-read?role=${currentRole}`, { method: 'POST' }); await syncAll(); } catch (err) { showToast(err.message, true); }
  });
  document.getElementById('clear-read-notifs').addEventListener('click', async () => {
    try { await api(`/notifications/clear-read?role=${currentRole}`, { method: 'DELETE' }); await syncAll(); } catch (err) { showToast(err.message, true); }
  });

  document.getElementById('profile-toggle').addEventListener('click', (e) => {
    e.stopPropagation();
    const m = document.getElementById('profile-menu');
    const open = m.hidden;
    closeDropdowns();
    m.hidden = !open;
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  document.getElementById('menu-export-csv').addEventListener('click', () => { closeDropdowns(); window.open(`${API_BASE}/export/csv`, '_blank'); });
  document.getElementById('menu-switch-donor').addEventListener('click', () => switchRole('donor'));
  document.getElementById('menu-switch-receiver').addEventListener('click', () => switchRole('receiver'));
  document.getElementById('menu-switch-rider').addEventListener('click', () => switchRole('rider'));
  document.getElementById('menu-reset-demo').addEventListener('click', async () => {
    try {
      await api('/demo/reset', { method: 'POST' });
      store.forecastResult = null;
      store.matchResult = null;
      closeDropdowns();
      showToast('Indian demo data reset in SQLite.');
      await syncAll();
    } catch (err) { showToast(err.message, true); }
  });

  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('is-open');
    document.getElementById('sidebar-scrim').hidden = false;
    document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', 'true');
  });
  document.getElementById('sidebar-close').addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-scrim').addEventListener('click', closeMobileSidebar);

  document.addEventListener('click', (e) => { if (!e.target.closest('.dropdown-wrap')) closeDropdowns(); });
  document.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModals));
  document.querySelectorAll('.modal-backdrop').forEach((bd) => bd.addEventListener('click', (e) => { if (e.target === bd) closeModals(); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModals(); closeDropdowns(); closeMobileSidebar(); } });

  document.getElementById('donation-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('don-edit-id').value;
    const payload = {
      title: document.getElementById('don-title').value.trim(),
      category: document.getElementById('don-category').value,
      temp_c: Number(document.getElementById('don-temp').value),
      portions: Number(document.getElementById('don-portions').value),
      weight_kg: Number(document.getElementById('don-weight').value),
      window: document.getElementById('don-window').value.trim(),
      urgency: document.getElementById('don-urgency').value,
      tags: Array.from(document.querySelectorAll('#don-tags input:checked')).map((c) => c.value),
    };
    if (!payload.title || payload.portions < 1 || payload.weight_kg <= 0 || !payload.window) {
      showToast('Please enter dish name, plates, weight, and pickup window.', true);
      return;
    }
    try {
      if (editId) {
        await api(`/donations/${editId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        showToast(`Updated ${editId} in SQLite.`);
      } else {
        const created = await api('/donations', { method: 'POST', body: JSON.stringify(payload) });
        showToast(`Published ${created.id}! Visible in Receiver dashboard.`);
      }
      closeModals();
      await syncAll();
    } catch (err) { showToast(err.message, true); }
  });

  document.getElementById('verify-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('verify-item-id').value;
    const temp_c = Number(document.getElementById('verify-temp').value);
    const note = document.getElementById('verify-note').value.trim();
    try {
      await api(`/donations/${id}/verify`, { method: 'POST', body: JSON.stringify({ temp_c, note }) });
      closeModals();
      showToast(`Verified ${id} at ${temp_c}°C! FSSAI log updated.`);
      await syncAll();
    } catch (err) { showToast(err.message, true); }
  });

  // Boot with smooth skeleton while FastAPI hydrates SQLite state
  renderLoadingSkeleton();
  syncAll();
})();

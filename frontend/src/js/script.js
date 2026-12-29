/* ==========================================================================
   RescuePlate AI — Interactive Behaviors, Accessibility & Micro-interactions
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Helpers: Toasts & Email Validation
     ------------------------------------------------------------------------ */
  const toastRegion = document.getElementById('toast-region');

  function showToast(message, isError = false) {
    if (!toastRegion) return;
    const toast = document.createElement('div');
    toast.className = isError ? 'toast toast-error' : 'toast';
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.textContent = message;
    toastRegion.appendChild(toast);

    window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      window.setTimeout(() => toast.remove(), 260);
    }, 4200);
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || '').trim());
  }

  /* ------------------------------------------------------------------------
     Sticky Header Scroll State & Active Nav Highlighting
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  const navLinks = Array.from(document.querySelectorAll('.desktop-nav .nav-link'));
  const observedSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  function updateHeaderScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 18);
  }

  window.addEventListener('scroll', updateHeaderScroll, { passive: true });
  updateHeaderScroll();

  if ('IntersectionObserver' in window && observedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    observedSections.forEach((section) => navObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  function setMobileMenu(open) {
    if (!mobileToggle || !mobileDrawer) return;
    mobileToggle.setAttribute('aria-expanded', String(open));
    mobileToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileDrawer.hidden = !open;
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = mobileToggle.getAttribute('aria-expanded') === 'true';
      setMobileMenu(!isOpen);
    });

    mobileDrawer.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => setMobileMenu(false));
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1060) setMobileMenu(false);
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Reveal Animations
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     Impact Statistics Animated Counters
     ------------------------------------------------------------------------ */
  const statNumbers = Array.from(document.querySelectorAll('.stat-number[data-count]'));

  function animateCounter(el) {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || '';
    if (!Number.isFinite(target) || target <= 0) return;

    if (prefersReducedMotion) {
      el.textContent = `${target.toLocaleString()}${suffix}`;
      return;
    }

    const duration = 1250;
    const startTime = performance.now();

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      el.textContent = `${current.toLocaleString()}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  }

  if (statNumbers.length && 'IntersectionObserver' in window) {
    const statsObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          statNumbers.forEach(animateCounter);
          observer.disconnect();
        });
      },
      { threshold: 0.25 }
    );
    const impactBand = document.getElementById('impact');
    if (impactBand) statsObserver.observe(impactBand);
  }

  /* ------------------------------------------------------------------------
     Interactive Impact Estimator Slider
     ------------------------------------------------------------------------ */
  const slider = document.getElementById('meals-slider');
  const mealsOut = document.getElementById('meals-output');
  const estMeals = document.getElementById('est-meals');
  const estCo2 = document.getElementById('est-co2');
  const estWater = document.getElementById('est-water');
  const estSavings = document.getElementById('est-savings');

  function updateEstimator() {
    if (!slider) return;
    const weekly = Number(slider.value);
    const min = Number(slider.min);
    const max = Number(slider.max);
    const pct = ((weekly - min) / (max - min)) * 100;
    slider.style.setProperty('--slider-pct', `${pct}%`);

    const annualMeals = weekly * 52;
    const co2Tonnes = (annualMeals * 0.76) / 1000;
    const waterMillions = (annualMeals * 620) / 1_000_000;
    const savingsInr = annualMeals * 120;

    if (mealsOut) mealsOut.textContent = `${weekly.toLocaleString('en-IN')} plates / week`;
    if (estMeals) estMeals.textContent = annualMeals.toLocaleString('en-IN');
    if (estCo2) estCo2.textContent = `${co2Tonnes.toFixed(1)} t`;
    if (estWater) estWater.textContent = `${waterMillions.toFixed(1)}M L`;
    if (estSavings) estSavings.textContent = `₹${Math.round(savingsInr).toLocaleString('en-IN')}`;
  }

  if (slider) {
    slider.addEventListener('input', updateEstimator);
    updateEstimator();
  }

  /* ------------------------------------------------------------------------
     Predict -> Prevent -> Rescue Interactive Workflow Tabs
     ------------------------------------------------------------------------ */
  const stepTabs = Array.from(document.querySelectorAll('.step-tab[data-step]'));
  const stepPanels = {
    predict: document.getElementById('panel-predict'),
    prevent: document.getElementById('panel-prevent'),
    rescue: document.getElementById('panel-rescue'),
  };

  function activateStep(stepKey, focusTab = false) {
    stepTabs.forEach((tab) => {
      const isActive = tab.dataset.step === stepKey;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
      tab.setAttribute('tabindex', isActive ? '0' : '-1');
      if (isActive && focusTab) tab.focus();
    });

    Object.entries(stepPanels).forEach(([key, panel]) => {
      if (!panel) return;
      const show = key === stepKey;
      panel.hidden = !show;
      if (show) {
        panel.style.animation = 'none';
        void panel.offsetWidth;
        panel.style.animation = '';
      }
    });
  }

  stepTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateStep(tab.dataset.step));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const next = stepTabs[(index + 1) % stepTabs.length];
        activateStep(next.dataset.step, true);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = stepTabs[(index - 1 + stepTabs.length) % stepTabs.length];
        activateStep(prev.dataset.step, true);
      }
    });
  });

  document.querySelectorAll('[data-next-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activateStep(btn.dataset.nextStep, true);
    });
  });

  /* ------------------------------------------------------------------------
     Bento Forecasting Mini-Chart Profile Switcher
     ------------------------------------------------------------------------ */
  const forecastProfiles = {
    bistro: {
      desc: 'Learns tiffin rush rhythms, monsoon dips, and festival demand — illustrated here with sample Bengaluru weighted moving-average estimates.',
      stat: 'Illustrative weekly leftover cut: <strong>42 kg</strong>',
      days: [
        { d: 'Mon', p: 58, a: 54 },
        { d: 'Tue', p: 64, a: 62 },
        { d: 'Wed', p: 72, a: 68 },
        { d: 'Thu', p: 80, a: 77 },
        { d: 'Fri', p: 94, a: 91 },
        { d: 'Sat', p: 98, a: 96 },
        { d: 'Sun', p: 76, a: 72 },
      ],
    },
    bakery: {
      desc: 'Tracks dinner thali covers across Spice Route Bhojanalaya shifts — balancing dal, paneer, and roti batch prep calmly.',
      stat: 'Illustrative weekly leftover cut: <strong>58 kg</strong>',
      days: [
        { d: 'Mon', p: 70, a: 66 },
        { d: 'Tue', p: 74, a: 71 },
        { d: 'Wed', p: 76, a: 73 },
        { d: 'Thu', p: 82, a: 80 },
        { d: 'Fri', p: 90, a: 87 },
        { d: 'Sat', p: 100, a: 98 },
        { d: 'Sun', p: 88, a: 85 },
      ],
    },
    buffet: {
      desc: 'Models Vidyapeeth hostel mess headcounts across weekday lectures and weekend departures — cutting unnecessary over-prep.',
      stat: 'Illustrative weekly leftover cut: <strong>118 kg</strong>',
      days: [
        { d: 'Mon', p: 84, a: 79 },
        { d: 'Tue', p: 88, a: 85 },
        { d: 'Wed', p: 92, a: 89 },
        { d: 'Thu', p: 86, a: 84 },
        { d: 'Fri', p: 78, a: 75 },
        { d: 'Sat', p: 68, a: 66 },
        { d: 'Sun', p: 72, a: 70 },
      ],
    },
  };

  const barsContainer = document.getElementById('forecast-bars');
  const forecastDesc = document.getElementById('forecast-desc');
  const forecastStat = document.getElementById('forecast-stat');
  const segButtons = Array.from(document.querySelectorAll('.seg-btn[data-profile]'));

  function renderForecastProfile(profileKey) {
    const profile = forecastProfiles[profileKey];
    if (!profile || !barsContainer) return;

    if (forecastDesc) forecastDesc.innerHTML = profile.desc;
    if (forecastStat) forecastStat.innerHTML = profile.stat;

    barsContainer.innerHTML = profile.days
      .map(
        (item) => `
        <div class="bar-day">
          <div class="bar-pair">
            <span class="bar-col bar-pred" style="height: ${item.p}%" title="Predicted ${item.p}%"></span>
            <span class="bar-col bar-act" style="height: ${item.a}%" title="Actual ${item.a}%"></span>
          </div>
          <span class="bar-lbl">${item.d}</span>
        </div>
      `
      )
      .join('');
  }

  segButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      segButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderForecastProfile(btn.dataset.profile);
    });
  });
  renderForecastProfile('bistro');

  /* ------------------------------------------------------------------------
     Role Selection Interactive Spotlight
     ------------------------------------------------------------------------ */
  const rolesData = {
    restaurant: {
      eyebrow: 'For Restaurants & Bakeries',
      headline: 'Turn unpredictable dinner rushes into lower food costs and lasting goodwill.',
      summary:
        'Connect your POS in under 10 minutes. RescuePlate AI watches demand signals, alerts your kitchen to excess prep early, sells Golden Hour bundles, and arranges tax-deductible shelter pickups automatically.',
      benefits: [
        'Estimate dish-level surplus using historical attendance and leftover trends',
        'Recover lost revenue via Golden Hour bundles with zero commission friction',
        'Automated tax receipts and monthly ESG impact cards sent to your inbox',
      ],
      cta: 'Continue as Restaurant',
      snapLabel: 'KITCHEN SNAPSHOT · THIS MONTH',
      snapBadge: '38% waste drop',
      kpis: [
        ['₹51,360', 'Margin & 80G value saved'],
        ['612', 'Fresh meals rescued'],
        ['4 min', 'Daily staff time'],
      ],
      quote:
        '“It paid for itself in the first two weeks — and our cooks finally feel proud of where extra loaves go at night.”',
    },
    shelter: {
      eyebrow: 'For Shelters & NGOs',
      headline: 'Predictable, nutritious, dignified meals delivered before dinner service.',
      summary:
        'Stop juggling unpredictable late-night drop-offs. Set your fridge space, meal counts, and dietary rules once — RescuePlate AI matches your pantry with fresh, vetted local kitchens every day, free forever.',
      benefits: [
        'Advance afternoon visibility into incoming trays, counts, and allergens',
        'Automated cold-chain safety logs and digital receiving confirmations',
        'Zero software cost forever for registered Indian NGOs, trusts, and community kitchens',
      ],
      cta: 'Continue as Shelter / NGO',
      snapLabel: 'PANTRY SNAPSHOT · THIS WEEK',
      snapBadge: 'Free forever',
      kpis: [
        ['185', 'Neighbors served weekly'],
        ['100%', 'Temp-verified handoffs'],
        ['5:15 PM', 'Avg. confirmed arrival'],
      ],
      quote:
        '“Knowing exact meal trays and dietary tags by 3 PM transformed how our volunteers plan dignified family dinners.”',
    },
    courier: {
      eyebrow: 'For Volunteer Couriers',
      headline: 'Turn a 15-minute neighborhood trip into dozens of warm shared meals.',
      summary:
        'Accept nearby rescue runs that match your commute by bike, car, or on foot. Smart routing bundles pickups cleanly, provides insulated bag guidelines, and tracks your personal climate impact.',
      benefits: [
        'One-tap shift acceptance with exact pickup windows and parking notes',
        'Clear food safety checklists and instant drop-off confirmation codes',
        'Verified volunteer service hours and CO₂e impact milestones',
      ],
      cta: 'Continue as Volunteer Courier',
      snapLabel: 'COURIER SNAPSHOT · THIS SEASON',
      snapBadge: '15-min avg. trip',
      kpis: [
        ['48', 'Rescue runs completed'],
        ['840', 'Meals carried safely'],
        ['638 kg', 'CO₂e prevented'],
      ],
      quote:
        '“I pick up sourdough and soup trays six minutes from my apartment on the bike ride home. It’s the best hour of my week.”',
    },
    diner: {
      eyebrow: 'For Conscious Diners',
      headline: 'Discover chef-crafted surplus meals from your favorite spots at up to 60% off.',
      summary:
        'Reserve Golden Hour Surplus Dabbas directly from neighborhood Udupi kitchens, bhojanalayas, and sweet shops before closing.',
      benefits: [
        'Smart alerts when favorite kitchens list fresh Golden Hour bundles',
        'Dietary filters for vegetarian, vegan, gluten-free, and halal-friendly picks',
        'Personal impact tracker showing meals rescued and money saved each month',
      ],
      cta: 'Continue as Conscious Diner',
      snapLabel: 'DINER SNAPSHOT · THIS YEAR',
      snapBadge: 'Up to 60% off',
      kpis: [
        ['₹14,400', 'Saved on local meals'],
        ['34', 'Rescue bags enjoyed'],
        ['26 kg', 'CO₂e avoided'],
      ],
      quote:
        '“Our Thursday sourdough and grain bowl pickup became a neighborhood ritual — delicious food that would’ve otherwise gone to waste.”',
    },
  };

  const roleCards = Array.from(document.querySelectorAll('.role-card[data-role]'));
  const roleCtaBtn = document.getElementById('role-cta-btn');

  function selectRole(roleKey, focusCard = false) {
    const data = rolesData[roleKey];
    if (!data) return;

    roleCards.forEach((card) => {
      const active = card.dataset.role === roleKey;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-selected', String(active));
      card.setAttribute('tabindex', active ? '0' : '-1');
      if (active && focusCard) card.focus();
    });

    const eyebrow = document.getElementById('role-eyebrow');
    const headline = document.getElementById('role-headline');
    const summary = document.getElementById('role-summary');
    const benefits = document.getElementById('role-benefits');
    const snapLabel = document.getElementById('role-snap-label');
    const snapBadge = document.getElementById('role-snap-badge');
    const quote = document.getElementById('role-mini-quote');

    if (eyebrow) eyebrow.textContent = data.eyebrow;
    if (headline) headline.textContent = data.headline;
    if (summary) summary.textContent = data.summary;
    if (benefits) {
      benefits.innerHTML = data.benefits.map((item) => `<li>${item}</li>`).join('');
    }
    if (snapLabel) snapLabel.textContent = data.snapLabel;
    if (snapBadge) snapBadge.textContent = data.snapBadge;
    if (quote) quote.textContent = data.quote;

    data.kpis.forEach(([val, lbl], idx) => {
      const v = document.getElementById(`role-kpi-${idx + 1}-val`);
      const l = document.getElementById(`role-kpi-${idx + 1}-lbl`);
      if (v) v.textContent = val;
      if (l) l.textContent = lbl;
    });

    if (roleCtaBtn) {
      roleCtaBtn.dataset.rolePreset = roleKey;
      const iconSvg = roleCtaBtn.querySelector('svg');
      roleCtaBtn.textContent = `${data.cta} `;
      if (iconSvg) roleCtaBtn.appendChild(iconSvg);
    }

    const dashLink = document.getElementById('role-dashboard-link');
    if (dashLink) {
      const roleMap = { restaurant: 'donor', shelter: 'receiver', courier: 'rider', diner: 'donor' };
      const rKey = roleMap[roleKey] || 'donor';
      dashLink.href = `/${rKey}/login`;
      dashLink.textContent = `Open ${rKey[0].toUpperCase() + rKey.slice(1)} Portal →`;
    }
  }

  roleCards.forEach((card, index) => {
    card.addEventListener('click', () => selectRole(card.dataset.role));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const next = roleCards[(index + 1) % roleCards.length];
        selectRole(next.dataset.role, true);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = roleCards[(index - 1 + roleCards.length) % roleCards.length];
        selectRole(prev.dataset.role, true);
      }
    });
  });

  // Footer links that jump to Roles & pre-select a role
  document.querySelectorAll('[data-select-role]').forEach((link) => {
    link.addEventListener('click', () => {
      selectRole(link.dataset.selectRole);
    });
  });

  /* ------------------------------------------------------------------------
     FAQ Accordion
     ------------------------------------------------------------------------ */
  const faqTriggers = Array.from(document.querySelectorAll('.faq-trigger'));

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;

      // Close sibling items for a calm editorial rhythm
      faqTriggers.forEach((other) => {
        if (other === trigger) return;
        other.setAttribute('aria-expanded', 'false');
        const otherPanel = document.getElementById(other.getAttribute('aria-controls'));
        if (otherPanel) otherPanel.hidden = true;
      });

      trigger.setAttribute('aria-expanded', String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });

  /* ------------------------------------------------------------------------
     Interactive Product Demo Tour Modal Content
     ------------------------------------------------------------------------ */
  const demoSteps = [
    {
      time: '10:00 AM · Morning Forecast',
      title: 'Predict surplus hours before close',
      desc: 'A rain forecast softens evening patio demand by 14%. RescuePlate flags 18 kg of projected sourdough and soup surplus so the kitchen adjusts batch prep calmly.',
      metricVal: 'Explainable estimate · 18 kg flagged',
      metricLbl: 'Synced automatically with POS & local weather',
      image: './assets/predict-kitchen.jpg',
    },
    {
      time: '3:15 PM · Prevention Nudge',
      title: 'Right-size prep and list Golden Hour bags',
      desc: 'The kitchen accepts a one-tap prep trim and publishes 12 Harvest Grain Bowl rescue bundles to nearby conscious diners for pickup after 7:30 PM.',
      metricVal: '₹18,400 recovered before dinner',
      metricLbl: '89% average Golden Hour sell-through rate',
      image: './assets/prevent-harvest.jpg',
    },
    {
      time: '7:45 PM · Community Rescue',
      title: 'Safe, dignified delivery in 14 minutes',
      desc: 'Remaining warm biryani and dal trays are matched with Akshaya Seva Foundation using our 100-point rule-based rubric, with a volunteer scooter rider arriving in 11 minutes.',
      metricVal: '32 warm meals · 24.6 kg CO₂e saved',
      metricLbl: 'Temp-verified handoff & automatic tax receipt issued',
      image: './assets/community-table.jpg',
    },
  ];

  let currentDemoIndex = 0;

  function renderDemoStep(idx) {
    currentDemoIndex = (idx + demoSteps.length) % demoSteps.length;
    const step = demoSteps[currentDemoIndex];
    const img = document.getElementById('demo-image');
    const time = document.getElementById('demo-time');
    const title = document.getElementById('demo-step-title');
    const desc = document.getElementById('demo-step-desc');
    const metricVal = document.getElementById('demo-metric-val');
    const metricLbl = document.getElementById('demo-metric-lbl');
    const counter = document.getElementById('demo-counter');
    const nextBtn = document.getElementById('demo-next');

    if (img) img.src = step.image;
    if (time) time.textContent = step.time;
    if (title) title.textContent = step.title;
    if (desc) desc.textContent = step.desc;
    if (metricVal) metricVal.textContent = step.metricVal;
    if (metricLbl) metricLbl.textContent = step.metricLbl;
    if (counter) counter.textContent = `Step ${currentDemoIndex + 1} of ${demoSteps.length}`;
    if (nextBtn) {
      nextBtn.textContent =
        currentDemoIndex === demoSteps.length - 1 ? 'Start rescuing →' : 'Next step';
    }

    document.querySelectorAll('.demo-dot').forEach((dot, i) => {
      dot.classList.toggle('is-active', i === currentDemoIndex);
    });
  }

  document.getElementById('demo-prev')?.addEventListener('click', () => {
    renderDemoStep(currentDemoIndex - 1);
  });

  document.getElementById('demo-next')?.addEventListener('click', () => {
    if (currentDemoIndex === demoSteps.length - 1) {
      closeAllModals();
      openModal('onboarding-modal');
    } else {
      renderDemoStep(currentDemoIndex + 1);
    }
  });

  document.querySelectorAll('.demo-dot[data-demo-dot]').forEach((dot) => {
    dot.addEventListener('click', () => renderDemoStep(Number(dot.dataset.demoDot)));
  });

  /* ------------------------------------------------------------------------
     Modal Management (with Escape, Backdrop Close & Focus Restore)
     ------------------------------------------------------------------------ */
  let lastFocusedEl = null;

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    lastFocusedEl = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    const firstFocusable = modal.querySelector(
      'input, select, textarea, button:not(.modal-close)'
    );
    window.setTimeout(() => firstFocusable?.focus(), 40);
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((modal) => {
      modal.hidden = true;
    });
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.openModal;
      if (btn.dataset.rolePreset) {
        const select = document.getElementById('onboard-role');
        if (select) select.value = btn.dataset.rolePreset;
      }
      if (btn.dataset.demoStep !== undefined) {
        renderDemoStep(Number(btn.dataset.demoStep));
      } else if (targetId === 'demo-modal') {
        renderDemoStep(0);
      }
      openModal(targetId);
    });
  });

  document.querySelectorAll('[data-switch-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextId = btn.dataset.switchModal;
      document.querySelectorAll('.modal-backdrop').forEach((m) => (m.hidden = true));
      openModal(nextId);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) closeAllModals();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAllModals();
      setMobileMenu(false);
    }
  });

  /* ------------------------------------------------------------------------
     Legal / Charter Info Modal Content
     ------------------------------------------------------------------------ */
  const infoContent = {
    privacy: {
      title: 'Privacy Commitment',
      body: `<p>RescuePlate AI collects only the operational data required to forecast surplus, coordinate safe pickups, and generate verified impact statements.</p><p>We never sell kitchen sales histories, volunteer routes, or diner preferences to third-party advertisers. All data is encrypted in transit and at rest.</p>`,
    },
    terms: {
      title: 'Terms of Participation',
      body: `<p>Partner kitchens agree to list surplus items that are wholesome, properly stored, and within freshness windows. Volunteer couriers follow our insulated transport checklist during every run.</p><p>Shelters and nonprofit community kitchens remain free forever on RescuePlate AI.</p>`,
    },
    safety: {
      title: 'Food Safety Charter',
      body: `<p>Every rescue run logs pickup time, drop-off time, temperature checkpoints, and dietary tags — aligned with FSSAI Save Food Share Food protocols.</p><p>Meals are flagged automatically if a holding-temperature threshold or pickup window is at risk so only fresh, dignified food reaches neighbors.</p>`,
    },
    accessibility: {
      title: 'Accessibility Statement',
      body: `<p>RescuePlate AI is built to meet WCAG 2.1 AA standards: high-contrast warm cream and deep green surfaces, full keyboard navigation for tabs and dialogs, semantic landmarks, screen-reader announcements, and reduced-motion support.</p>`,
    },
  };

  document.querySelectorAll('[data-info-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const entry = infoContent[btn.dataset.infoModal];
      if (!entry) return;
      const title = document.getElementById('info-title');
      const body = document.getElementById('info-body');
      if (title) title.textContent = entry.title;
      if (body) body.innerHTML = entry.body;
      openModal('info-modal');
    });
  });

  /* ------------------------------------------------------------------------
     Download Sample Impact Summary
     ------------------------------------------------------------------------ */
  document.getElementById('download-sample-btn')?.addEventListener('click', () => {
    const text = [
      'RescuePlate AI — Sample Monthly ESG & Tax Receipt',
      '==================================================',
      'Partner: Annapurna Udupi Kitchen (Bengaluru)',
      'Period: December 2026',
      'Plates Rescued: 612 plates',
      'Surplus Diverted: 348.5 kg',
      'CO2e Avoided: 465 kg',
      'Estimated 80G Donation Value: INR 73,440',
      'Verified NGO: Akshaya Seva Foundation (80G Registered)',
      'Safety Verification: FSSAI temperature-logged handoffs',
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'RescuePlate-Sample-Impact-Report.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Sample impact summary downloaded.');
  });

  /* ------------------------------------------------------------------------
     Form Submissions (Validation + Friendly Confirmations)
     ------------------------------------------------------------------------ */
  const LANDING_API =
    window.location.protocol === 'http:' || window.location.protocol === 'https:'
      ? `${window.location.origin}/api`
      : 'http://127.0.0.1:8000/api';

  async function postLandingForm(path, payload) {
    const res = await fetch(`${LANDING_API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error (${res.status})`);
    }
    return res.json();
  }

  document.getElementById('onboarding-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const roleSelect = document.getElementById('onboard-role');
    const name = document.getElementById('onboard-name')?.value.trim();
    const city = document.getElementById('onboard-city')?.value.trim();
    const email = document.getElementById('onboard-email')?.value.trim();
    const roleLabel = roleSelect?.options[roleSelect.selectedIndex]?.text || 'member';
    const selectedRole = roleSelect?.value || 'restaurant';
    const roleMap = { restaurant: 'donor', shelter: 'receiver', courier: 'rider', diner: 'donor' };
    const destRole = roleMap[selectedRole] || 'donor';

    if (!name || !city || !isValidEmail(email)) {
      showToast('Please enter your name, city, and a valid email address.', true);
      return;
    }

    try {
      await postLandingForm('/auth/register', { role: selectedRole, name, city, email });
    } catch {
      // Allow demo navigation even if opened statically via file://
    }

    event.target.reset();
    closeAllModals();
    showToast(`Welcome aboard, ${name}! Opening ${roleLabel} Portal…`);
    window.setTimeout(() => {
      window.location.href = `/${destRole}/login`;
    }, 650);
  });

  document.getElementById('signin-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.getElementById('signin-email')?.value.trim();
    const password = document.getElementById('signin-password')?.value;

    if (!isValidEmail(email) || !password || password.length < 4) {
      showToast('Please enter a valid email and password.', true);
      return;
    }

    try {
      await postLandingForm('/auth/signin', { email, password });
    } catch {
      // Graceful fallback for static preview
    }

    event.target.reset();
    closeAllModals();
    showToast(`Signed in as ${email}. Redirecting to portal selection…`);
    window.setTimeout(() => {
      window.location.href = '/login';
    }, 650);
  });

  document.getElementById('walkthrough-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = document.getElementById('wt-name')?.value.trim();
    const org = document.getElementById('wt-org')?.value.trim();
    const email = document.getElementById('wt-email')?.value.trim();
    const note = document.getElementById('wt-note')?.value.trim() || '';

    if (!name || !org || !isValidEmail(email)) {
      showToast('Please complete your name, organization, and valid email.', true);
      return;
    }

    try {
      await postLandingForm('/walkthrough', { name, org, email, note });
      showToast(`Saved! Our Bengaluru team will reach out to ${email} about ${org}.`);
    } catch {
      showToast(`Thanks, ${name}! Request noted for ${org} (start FastAPI to persist).`);
    }

    event.target.reset();
    closeAllModals();
  });

  document.getElementById('cta-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = document.getElementById('cta-email');
    const feedback = document.getElementById('cta-feedback');
    const email = input?.value.trim();

    if (!isValidEmail(email)) {
      if (feedback) {
        feedback.textContent = 'Please enter a valid email address to get started.';
        feedback.style.color = '#f5cbb2';
      }
      input?.focus();
      return;
    }

    try {
      await postLandingForm('/newsletter', { email });
      if (feedback) {
        feedback.textContent = `Welcome! We saved ${email} to our Bengaluru onboarding list.`;
        feedback.style.color = '#8bc39c';
      }
    } catch {
      if (feedback) {
        feedback.textContent = `Welcome! Quick-start invite ready for ${email}.`;
        feedback.style.color = '#8bc39c';
      }
    }
    input.value = '';
    showToast('Saved! Check your inbox to pick your role.');
  });

  document.getElementById('footer-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = document.getElementById('footer-email');
    const email = input?.value.trim();
    if (!isValidEmail(email)) {
      showToast('Please enter a valid email for Field Notes.', true);
      input?.focus();
      return;
    }
    try {
      await postLandingForm('/newsletter', { email });
      showToast(`Subscribed ${email} to monthly Field Notes (saved to SQLite).`);
    } catch {
      showToast(`Subscribed ${email} to monthly Field Notes.`);
    }
    input.value = '';
  });
})();

/* Subtle scroll progress bar at top of landing page */
(function initScrollProgress() {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);

  const onScroll = () => {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    bar.style.width = `${Math.min(100, (window.scrollY / max) * 100)}%`;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

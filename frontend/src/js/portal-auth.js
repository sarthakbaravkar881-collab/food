/* ==========================================================================
   RescuePlate AI — Reusable Auth Components & 4-Step Registration Flows
   Components: Icons · AuthLayout · RoleCard · LoginForm · RegistrationForm
   ========================================================================== */

(() => {
  'use strict';

  const TOKEN_KEY = 'rp_auth_token';
  const USER_KEY = 'rp_auth_user';

  /* Crisp Lucide-style inline SVG icons (zero CDN dependency) */
  const ICON = {
    leafPlate: `<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="19.5" r="8.5" stroke="currentColor" stroke-width="2.1"/><path d="M18 9.2c4.1.6 7 3.3 7.3 7.3-4.1-.3-7-3-7.3-7.3Z" fill="currentColor" fill-opacity="0.85"/><path d="M14 19.6c1.8 2.4 4.2 3.6 7.5 2.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    utensils: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`,
    handHeart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z"/></svg>`,
    bike: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>`,
    shieldCheck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    googleG: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.5h3.3c1.9-1.8 3-4.4 3-7.4Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.9v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.3 13.9a6 6 0 0 1 0-3.8V7.5H2.9a10 10 0 0 0 0 9l3.4-2.6Z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.9 7.5l3.4 2.6C7.1 7.7 9.4 5.9 12 5.9Z"/></svg>`,
  };

  /* Real Firebase Google Sign-In loader (reads public config from /api/auth/firebase-config) */
  let _fbAuthPromise = null;
  async function loadFirebaseBrowserAuth() {
    if (_fbAuthPromise) return _fbAuthPromise;
    _fbAuthPromise = (async () => {
      const cfgRes = await fetch('/api/auth/firebase-config');
      const cfgBody = await cfgRes.json().catch(() => ({}));
      if (!cfgBody.configured || !cfgBody.config?.apiKey) {
        throw new Error('Firebase Web config is missing in frontend/.env.');
      }
      const { initializeApp, getApps, getApp } = await import('https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js');
      const fbAuth = await import('https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js');
      const app = getApps().length ? getApp() : initializeApp(cfgBody.config);
      const auth = fbAuth.getAuth(app);
      return { auth, fbAuth };
    })();
    return _fbAuthPromise;
  }

  async function handleGoogleSignIn(expectedRole, alertEl, btnEl) {
    if (alertEl) alertEl.hidden = true;
    const origHtml = btnEl.innerHTML;
    btnEl.disabled = true;
    btnEl.innerHTML = `<span class="spinner" style="border-color:rgba(31,41,55,0.2);border-top-color:#1f2937"></span><span>Opening Google…</span>`;
    try {
      const { auth, fbAuth } = await loadFirebaseBrowserAuth();
      const provider = new fbAuth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await fbAuth.signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();

      const res = await fetch('/api/auth/firebase/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ expected_role: expectedRole, auto_create: expectedRole !== 'ADMIN' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.detail || 'Google sign-in failed.');
      saveSession(body);
      window.location.href = body.redirect_url;
    } catch (err) {
      let msg = err.message || 'Google sign-in failed.';
      if (err.code === 'auth/operation-not-allowed') {
        msg = 'Google Sign-In is not enabled yet. Enable Google in Firebase Console → Authentication → Sign-in method.';
      } else if (err.code === 'auth/unauthorized-domain') {
        msg = `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`;
      } else if (err.code === 'auth/popup-closed-by-user') {
        msg = 'Google sign-in popup was closed before completing.';
      }
      if (alertEl) {
        alertEl.textContent = msg;
        alertEl.hidden = false;
      }
      btnEl.disabled = false;
      btnEl.innerHTML = origHtml;
    }
  }

  function mapPhoneAuthError(err) {
    switch (err?.code) {
      case 'auth/operation-not-allowed':
        return 'Phone Sign-In is not enabled yet. Enable Phone in Firebase Console → Authentication → Sign-in method.';
      case 'auth/unauthorized-domain':
        return `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`;
      case 'auth/invalid-phone-number':
      case 'auth/missing-phone-number':
        return 'Enter a valid mobile number with country code (e.g. +91 98765 43210).';
      case 'auth/invalid-verification-code':
        return 'Incorrect OTP. Please check the 6-digit code and try again.';
      case 'auth/code-expired':
        return 'OTP has expired. Please request a new code.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a few minutes before trying again.';
      case 'auth/captcha-check-failed':
      case 'auth/invalid-app-credential':
        return 'reCAPTCHA verification failed. Refresh the page and try again.';
      default:
        return err?.message || 'Mobile sign-in failed.';
    }
  }

  function initPhoneAuthUI(expectedRole, alertEl, okEl) {
    const toggleBtn = document.getElementById('phone-toggle-btn');
    const loginForm = document.getElementById('login-form');
    const oauthDivider = document.getElementById('oauth-divider');
    const googleBtn = document.getElementById('google-login-btn');
    const panel = document.getElementById('phone-auth-panel');
    const stepNumber = document.getElementById('phone-step-number');
    const stepOtp = document.getElementById('phone-step-otp');
    const ccEl = document.getElementById('phone-country-code');
    const numEl = document.getElementById('phone-number');
    const sendBtn = document.getElementById('phone-send-btn');
    const otpEl = document.getElementById('phone-otp-code');
    const verifyBtn = document.getElementById('phone-verify-btn');
    const resendBtn = document.getElementById('phone-resend-btn');
    const changeBtn = document.getElementById('phone-change-btn');
    const backEmailBtn = document.getElementById('phone-back-email-btn');
    const sentLabel = document.getElementById('phone-sent-label');
    const recaptchaHost = document.getElementById('phone-recaptcha-container');

    if (!toggleBtn || !panel) return;

    let confirmationResult = null;
    let recaptchaVerifier = null;
    let lastE164 = '';

    function clearAlerts() {
      if (alertEl) alertEl.hidden = true;
      if (okEl) okEl.hidden = true;
    }

    function showError(msg) {
      if (okEl) okEl.hidden = true;
      if (alertEl) {
        alertEl.textContent = msg;
        alertEl.hidden = false;
      }
    }

    function showSuccess(msg) {
      if (alertEl) alertEl.hidden = true;
      if (okEl) {
        okEl.textContent = msg;
        okEl.hidden = false;
      }
    }

    function resetRecaptcha() {
      if (recaptchaVerifier) {
        try { recaptchaVerifier.clear(); } catch (_err) { /* ignore */ }
        recaptchaVerifier = null;
      }
      if (recaptchaHost) recaptchaHost.innerHTML = '';
    }

    function setPhoneMode(active) {
      clearAlerts();
      if (loginForm) loginForm.hidden = active;
      if (oauthDivider) oauthDivider.hidden = active;
      if (googleBtn) googleBtn.hidden = active;
      toggleBtn.hidden = active;
      panel.hidden = !active;
      if (active) {
        stepNumber.hidden = false;
        stepOtp.hidden = true;
        numEl.focus();
      } else {
        resetRecaptcha();
        confirmationResult = null;
      }
    }

    async function sendOtp(triggerBtn) {
      clearAlerts();
      const digits = numEl.value.replace(/\D/g, '');
      const cc = (ccEl.value || '+91').trim();
      if (digits.length < 8 || digits.length > 15) {
        showError('Enter a valid mobile number (e.g. 98765 43210).');
        numEl.focus();
        return;
      }
      const e164 = `${cc}${digits}`;
      const origHtml = triggerBtn.innerHTML;
      triggerBtn.disabled = true;
      triggerBtn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Sending OTP…</span>`;

      try {
        const { auth, fbAuth } = await loadFirebaseBrowserAuth();
        resetRecaptcha();
        const container = document.createElement('div');
        container.id = 'rp-recaptcha-slot';
        recaptchaHost.appendChild(container);
        recaptchaVerifier = new fbAuth.RecaptchaVerifier(auth, container, { size: 'invisible' });
        confirmationResult = await fbAuth.signInWithPhoneNumber(auth, e164, recaptchaVerifier);
        lastE164 = e164;
        sentLabel.textContent = e164;
        stepNumber.hidden = true;
        stepOtp.hidden = false;
        otpEl.value = '';
        showSuccess(`OTP sent to ${e164}. Enter the 6-digit code below.`);
        otpEl.focus();
      } catch (err) {
        resetRecaptcha();
        showError(mapPhoneAuthError(err));
      } finally {
        triggerBtn.disabled = false;
        triggerBtn.innerHTML = origHtml;
      }
    }

    async function verifyOtp() {
      clearAlerts();
      const code = otpEl.value.replace(/\D/g, '');
      if (code.length !== 6) {
        showError('Enter the 6-digit OTP sent to your mobile number.');
        otpEl.focus();
        return;
      }
      if (!confirmationResult) {
        showError('Please request an OTP code first.');
        stepNumber.hidden = false;
        stepOtp.hidden = true;
        return;
      }
      const origHtml = verifyBtn.innerHTML;
      verifyBtn.disabled = true;
      verifyBtn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Verifying…</span>`;

      try {
        const cred = await confirmationResult.confirm(code);
        const idToken = await cred.user.getIdToken();
        const res = await fetch('/api/auth/firebase/phone', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ expected_role: expectedRole, auto_create: expectedRole !== 'ADMIN' }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.detail || 'Mobile sign-in failed.');
        saveSession(body);
        window.location.href = body.redirect_url;
      } catch (err) {
        showError(mapPhoneAuthError(err));
        verifyBtn.disabled = false;
        verifyBtn.innerHTML = origHtml;
      }
    }

    toggleBtn.addEventListener('click', () => setPhoneMode(true));
    backEmailBtn?.addEventListener('click', () => setPhoneMode(false));
    changeBtn?.addEventListener('click', () => {
      clearAlerts();
      stepOtp.hidden = true;
      stepNumber.hidden = false;
      numEl.focus();
    });
    sendBtn?.addEventListener('click', () => sendOtp(sendBtn));
    resendBtn?.addEventListener('click', () => {
      if (lastE164) sendOtp(resendBtn);
    });
    verifyBtn?.addEventListener('click', verifyOtp);
    numEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendOtp(sendBtn);
      }
    });
    otpEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        verifyOtp();
      }
    });
  }

  const ROLE_CONFIG = {
    donor: {
      role: 'DONOR',
      portalTitle: 'Donor Portal',
      cardTitle: 'Donate Food',
      cardSub: 'Hotels, restaurants, events and college messes',
      headline: 'Turn surplus into smiles.',
      desc: 'Give good food a second chance and make a difference in your community.',
      tagline: 'Donor Portal · Predict & Prevent',
      image: '/assets/indian-kitchen-donor.jpg',
      icon: ICON.utensils,
      loginUrl: '/donor/login',
      registerUrl: '/donor/register',
      canRegister: true,
    },
    receiver: {
      role: 'RECEIVER',
      portalTitle: 'Receiver Portal',
      cardTitle: 'Receive Food',
      cardSub: 'NGOs, orphanages and community shelters',
      headline: 'Bring nourishment to those who need it.',
      desc: 'Discover available food donations and support your community.',
      tagline: 'Receiver Portal · Dignified Access',
      image: '/assets/indian-ngo-community.jpg',
      icon: ICON.handHeart,
      loginUrl: '/receiver/login',
      registerUrl: '/receiver/register',
      canRegister: true,
    },
    rider: {
      role: 'RIDER',
      portalTitle: 'Rider Portal',
      cardTitle: 'Deliver Food',
      cardSub: 'Volunteer riders and delivery partners',
      headline: 'Be the reason food reaches someone today.',
      desc: 'Every pickup and every delivery creates a meaningful impact.',
      tagline: 'Rider Portal · Rapid Dispatch',
      image: '/assets/indian-delivery-rider.jpg',
      icon: ICON.bike,
      loginUrl: '/rider/login',
      registerUrl: '/rider/register',
      canRegister: true,
    },
    admin: {
      role: 'ADMIN',
      portalTitle: 'Admin Portal',
      cardTitle: 'Admin Portal',
      cardSub: 'Manage and monitor platform operations',
      headline: 'Manage impact. Create change.',
      desc: 'Monitor donations, deliveries and community impact from one place.',
      tagline: 'Platform Governance · Oversight',
      image: null, // Abstract operations visual
      icon: ICON.shieldCheck,
      loginUrl: '/admin/login',
      registerUrl: null,
      canRegister: false,
    },
  };

  /* Helper */
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  function saveSession(data) {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }

  function passwordStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['#cbd5e1', '#dc2626', '#f59e0b', '#2563eb', '#2e7d32'];
    return { score, label: labels[score], color: colors[score] };
  }

  /* ========================================================================
     Component 1: AuthLayout (Two-Column Split Screen)
     ======================================================================== */
  function AuthLayout({ portalKey, image, tagline, headline, desc, backHref, backLabel, contentHtml, wide = false }) {
    document.documentElement.setAttribute('data-portal', portalKey);
    const isAbstract = !image;

    const visualMedia = isAbstract
      ? `<div class="admin-pattern" aria-hidden="true"></div>
         <svg class="admin-grid-svg" viewBox="0 0 600 800" fill="none" aria-hidden="true">
           <defs><pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" stroke="#8BC39C" stroke-width="0.8"/></pattern></defs>
           <rect width="600" height="800" fill="url(#grid)"/>
           <circle cx="420" cy="210" r="140" stroke="#8BC39C" stroke-width="1.4"/>
           <circle cx="420" cy="210" r="90" stroke="#8BC39C" stroke-width="1"/>
           <path d="M80 620 C 200 540, 320 650, 520 430" stroke="#8BC39C" stroke-width="2" stroke-dasharray="6 6"/>
         </svg>`
      : `<img class="visual-bg-img" src="${image}" alt="RescuePlate AI food sharing" />
         <div class="visual-overlay" aria-hidden="true"></div>`;

    return `
      <div class="split-layout">
        <aside class="split-visual">
          ${visualMedia}
          <a href="/" class="visual-brand brand-lockup">
            <span class="brand-mark">${ICON.leafPlate}</span>
            <span class="brand-name">RescuePlate<span class="brand-ai">AI</span></span>
          </a>

          <div class="visual-copy">
            <span class="visual-tagline">${esc(tagline)}</span>
            <h1 class="visual-title">${headline}</h1>
            <p class="visual-desc">${esc(desc)}</p>
          </div>

          <div class="visual-foot">
            <span><strong>Bengaluru Hub</strong> · Zero-waste food rescue network</span>
            <span>Predict · Prevent · Rescue</span>
          </div>
        </aside>

        <section class="split-panel">
          <div class="panel-topbar">
            <a href="/" class="mobile-brand brand-lockup">
              <span class="brand-mark brand-mark-dark" style="color:#fff">${ICON.leafPlate}</span>
              <span class="brand-name" style="color:#14532d">RescuePlate<span class="brand-ai brand-ai-dark">AI</span></span>
            </a>
            <a href="${backHref}" class="back-link">${ICON.arrowLeft}<span>${esc(backLabel)}</span></a>
          </div>

          <div class="panel-center ${wide ? 'is-wide' : ''}">
            ${contentHtml}
          </div>

          <footer class="panel-footer">
            <span>© 2026 RescuePlate AI · Social-Impact Platform</span>
            <span>Role-Isolated Access Control</span>
          </footer>
        </section>
      </div>
    `;
  }

  /* ========================================================================
     Component 2: RoleCard
     ======================================================================== */
  function RoleCard(key, cfg) {
    return `
      <a href="${cfg.loginUrl}" class="role-card rc-${key}" data-role-card="${key}">
        <span class="rc-icon" aria-hidden="true">${cfg.icon}</span>
        <span class="rc-text">
          <strong>${esc(cfg.cardTitle)}</strong>
          <span>${esc(cfg.cardSub)}</span>
        </span>
        <span class="rc-arrow" aria-hidden="true">${ICON.arrowRight}</span>
      </a>
    `;
  }

  /* ========================================================================
     Component 3: LoginForm
     ======================================================================== */
  function renderLoginPage(root, key) {
    const cfg = ROLE_CONFIG[key];
    document.title = `${cfg.portalTitle} — Sign In · RescuePlate AI`;

    const content = `
      <span class="role-badge"><i class="role-badge-dot"></i>${esc(cfg.portalTitle)}</span>
      <h2 class="form-heading">Welcome back</h2>
      <p class="form-subtitle">Sign in with your ${esc(key)} account to access your isolated workspace.</p>

      <div class="form-card-surface">
        <div class="form-alert" id="login-alert" role="alert" hidden></div>
        <div class="form-alert" id="login-success" role="status" style="background:#e8f5e9;border-color:#a5d6a7;color:#1b5e20" hidden></div>

        <form id="login-form" class="auth-form" novalidate>
          <div class="field">
            <label for="email">Email address</label>
            <div class="input-wrap">
              <span class="input-icon">${ICON.mail}</span>
              <input type="email" id="email" name="email" placeholder="name@organization.in" autocomplete="email" required />
            </div>
            <span class="field-err" id="err-email" hidden></span>
          </div>

          <div class="field">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <label for="password">Password</label>
              <button type="button" id="forgot-pw-btn" style="border:0;background:transparent;padding:0;font-size:0.78rem;font-weight:600;color:var(--accent)">Forgot password?</button>
            </div>
            <div class="input-wrap has-toggle">
              <span class="input-icon">${ICON.lock}</span>
              <input type="password" id="password" name="password" placeholder="Enter your password" autocomplete="current-password" required />
              <button type="button" class="pw-toggle" id="pw-toggle" aria-label="Show password">${ICON.eye}</button>
            </div>
            <span class="field-err" id="err-password" hidden></span>
          </div>

          <button type="submit" class="btn-primary" id="login-submit">
            <span id="login-btn-label">Sign in to ${esc(cfg.portalTitle)}</span>
          </button>
        </form>

        <div class="oauth-divider" id="oauth-divider"><span>or continue with</span></div>
        <div class="oauth-stack">
          <button type="button" class="btn-google" id="google-login-btn">
            ${ICON.googleG}
            <span>Continue with Google</span>
          </button>
          <button type="button" class="btn-google btn-phone" id="phone-toggle-btn">
            ${ICON.phone}
            <span>Continue with Mobile Number</span>
          </button>
        </div>

        <div class="phone-auth-panel" id="phone-auth-panel" hidden>
          <div id="phone-step-number" class="auth-form">
            <div class="field">
              <label for="phone-number">Mobile number</label>
              <div class="phone-input-row">
                <select id="phone-country-code" aria-label="Country code">
                  <option value="+91" selected>IN +91</option>
                  <option value="+1">US +1</option>
                  <option value="+44">UK +44</option>
                  <option value="+65">SG +65</option>
                  <option value="+971">AE +971</option>
                </select>
                <div class="input-wrap">
                  <span class="input-icon">${ICON.phone}</span>
                  <input type="tel" id="phone-number" inputmode="tel" autocomplete="tel-national" placeholder="98765 43210" />
                </div>
              </div>
              <span class="phone-helper">We'll send a 6-digit one-time password via Firebase SMS.</span>
            </div>
            <div id="phone-recaptcha-container"></div>
            <button type="button" class="btn-primary" id="phone-send-btn">
              <span>Send OTP</span>
            </button>
          </div>

          <div id="phone-step-otp" class="auth-form" hidden>
            <div class="field">
              <label for="phone-otp-code">Enter 6-digit OTP</label>
              <p class="phone-helper" style="margin:0 0 6px">Code sent to <strong id="phone-sent-label"></strong></p>
              <input type="text" id="phone-otp-code" class="otp-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="• • • • • •" />
            </div>
            <button type="button" class="btn-primary" id="phone-verify-btn">
              <span>Verify & Sign in</span>
            </button>
            <div class="phone-inline-actions">
              <button type="button" class="phone-text-btn" id="phone-change-btn">Change number</button>
              <button type="button" class="phone-text-btn" id="phone-resend-btn">Resend OTP</button>
            </div>
          </div>

          <button type="button" class="phone-back-link" id="phone-back-email-btn">
            ${ICON.arrowLeft}
            <span>Back to email &amp; Google sign-in</span>
          </button>
        </div>
      </div>

      <p class="form-switch-foot">
        ${
          cfg.canRegister
            ? `New to RescuePlate AI? <a href="${cfg.registerUrl}">Create ${key} account</a>`
            : `Admin accounts are provisioned securely by platform leadership.`
        }
      </p>
    `;

    root.innerHTML = AuthLayout({
      portalKey: key,
      image: cfg.image,
      tagline: cfg.tagline,
      headline: cfg.headline,
      desc: cfg.desc,
      backHref: '/login',
      backLabel: 'All portals',
      contentHtml: content,
    });

    // Show / hide password toggle
    const pwInput = document.getElementById('password');
    const pwBtn = document.getElementById('pw-toggle');
    pwBtn.addEventListener('click', () => {
      const show = pwInput.type === 'password';
      pwInput.type = show ? 'text' : 'password';
      pwBtn.innerHTML = show ? ICON.eyeOff : ICON.eye;
      pwBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });

    // Google Sign-In button
    document.getElementById('google-login-btn')?.addEventListener('click', (e) => {
      handleGoogleSignIn(cfg.role, document.getElementById('login-alert'), e.currentTarget);
    });

    // Mobile Number OTP Sign-In flow
    initPhoneAuthUI(
      cfg.role,
      document.getElementById('login-alert'),
      document.getElementById('login-success')
    );

    // Working Forgot Password (calls FastAPI / Firebase Admin reset flow)
    document.getElementById('forgot-pw-btn')?.addEventListener('click', async () => {
      const emailEl = document.getElementById('email');
      const alertEl = document.getElementById('login-alert');
      const okEl = document.getElementById('login-success');
      alertEl.hidden = true;
      okEl.hidden = true;
      const email = emailEl.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        alertEl.textContent = 'Enter your email address above first, then click Forgot password.';
        alertEl.hidden = false;
        emailEl.focus();
        return;
      }
      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.detail || 'Could not trigger password reset.');
        okEl.textContent = body.message;
        okEl.hidden = false;
      } catch (err) {
        alertEl.textContent = err.message;
        alertEl.hidden = false;
      }
    });

    // Submit with inline validation & loading state
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailEl = document.getElementById('email');
      const alertEl = document.getElementById('login-alert');
      const errEmail = document.getElementById('err-email');
      const errPw = document.getElementById('err-password');
      const btn = document.getElementById('login-submit');

      alertEl.hidden = true;
      errEmail.hidden = true;
      errPw.hidden = true;
      emailEl.classList.remove('is-invalid');
      pwInput.classList.remove('is-invalid');

      const email = emailEl.value.trim();
      const password = pwInput.value;
      let valid = true;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        errEmail.textContent = 'Please enter a valid email address.';
        errEmail.hidden = false;
        emailEl.classList.add('is-invalid');
        valid = false;
      }
      if (!password) {
        errPw.textContent = 'Please enter your password.';
        errPw.hidden = false;
        pwInput.classList.add('is-invalid');
        valid = false;
      }
      if (!valid) return;

      btn.disabled = true;
      btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Signing in…</span>`;

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, expected_role: cfg.role }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.detail || 'Invalid email or password.');
        saveSession(body);
        window.location.href = body.redirect_url;
      } catch (err) {
        alertEl.textContent = err.message;
        alertEl.hidden = false;
        btn.disabled = false;
        btn.innerHTML = `<span>Sign in to ${esc(cfg.portalTitle)}</span>`;
      }
    });
  }

  /* ========================================================================
     Component 4: Step-by-Step RegistrationForm (4 Steps, Preserves State!)
     ======================================================================== */
  function renderRegisterPage(root, key) {
    const cfg = ROLE_CONFIG[key];
    document.title = `Register · ${cfg.portalTitle} — RescuePlate AI`;

    const state = {
      step: 1,
      name: '',
      organization_name: '',
      organization_type: 'Restaurant',
      email: '',
      phone: '',
      address: '',
      capacity_kg: 80,
      operating_hours: '09:00 – 21:00',
      storage_capabilities: ['Ambient', 'Refrigerated'],
      vehicle_type: 'Electric Scooter',
      availability: 'AVAILABLE',
      password: '',
      confirm_password: '',
    };

    const stepLabels = ['Identity', 'Contact', 'Details', 'Security'];

    function draw(errorMsg = '', successUser = null) {
      if (successUser) {
        root.innerHTML = AuthLayout({
          portalKey: key,
          image: cfg.image,
          tagline: cfg.tagline,
          headline: cfg.headline,
          desc: cfg.desc,
          backHref: '/login',
          backLabel: 'All portals',
          contentHtml: `
            <div class="form-card-surface success-state">
              <div class="success-circle">${ICON.check}</div>
              <h2 class="form-heading">Account created</h2>
              <p class="form-subtitle">Welcome, ${esc(successUser.name)}. Redirecting you to your ${esc(cfg.portalTitle)}…</p>
              <a href="/${key}/dashboard" class="btn-primary">Open ${esc(cfg.portalTitle)}</a>
            </div>
          `,
        });
        setTimeout(() => { window.location.href = `/${key}/dashboard`; }, 900);
        return;
      }

      const stepperHtml = `
        <div class="reg-stepper" aria-label="Registration progress">
          ${stepLabels
            .map(
              (lbl, idx) => `
            <div class="reg-step-bar ${idx + 1 < state.step ? 'is-done' : idx + 1 === state.step ? 'is-active' : ''}">
              <span class="reg-step-line"></span>
              <span class="reg-step-label">${idx + 1}. ${lbl}</span>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      let stepBody = '';
      if (state.step === 1) {
        stepBody = `
          <h3 class="step-title">${key === 'rider' ? 'Personal information' : 'Organization & contact'}</h3>
          <p class="step-sub">Tell us who will manage this ${key} workspace.</p>
          ${
            key !== 'rider'
              ? `<div class="field"><label for="organization_name">${key === 'donor' ? 'Organization name' : 'NGO or orphanage name'}</label><input id="organization_name" value="${esc(state.organization_name)}" placeholder="${key === 'donor' ? 'Annapurna Udupi Kitchen' : 'Seva Kiran Foundation'}" required /></div>`
              : ''
          }
          <div class="field"><label for="name">${key === 'rider' ? 'Full name' : 'Owner or contact person'}</label><input id="name" value="${esc(state.name)}" placeholder="${key === 'rider' ? 'Arjun Deshmukh' : 'Ananya Nair'}" required /></div>
        `;
      } else if (state.step === 2) {
        stepBody = `
          <h3 class="step-title">Contact & location</h3>
          <p class="step-sub">Used strictly for authorized pickup and delivery coordination.</p>
          <div class="field-grid">
            <div class="field"><label for="email">Email address</label><input type="email" id="email" value="${esc(state.email)}" placeholder="name@domain.in" required /></div>
            <div class="field"><label for="phone">Phone number</label><input type="tel" id="phone" value="${esc(state.phone)}" placeholder="+91 98450 12345" required /></div>
          </div>
          <div class="field"><label for="address">Full address</label><input id="address" value="${esc(state.address)}" placeholder="Street, Area, Bengaluru" required /></div>
        `;
      } else if (state.step === 3) {
        if (key === 'donor') {
          stepBody = `
            <h3 class="step-title">Kitchen details</h3>
            <p class="step-sub">Helps tailor surplus listings and demand estimates.</p>
            <div class="field">
              <label for="organization_type">Organization type</label>
              <select id="organization_type">
                ${['Restaurant', 'Hotel / Banquet', 'Udupi / Tiffin Hub', 'Bakery / Café', 'College Hostel Mess', 'Event Caterer']
                  .map((t) => `<option ${state.organization_type === t ? 'selected' : ''}>${t}</option>`)
                  .join('')}
              </select>
            </div>
          `;
        } else if (key === 'receiver') {
          stepBody = `
            <h3 class="step-title">Receiving capabilities</h3>
            <p class="step-sub">Powers rule-based NGO matching recommendations.</p>
            <div class="field-grid">
              <div class="field"><label for="capacity_kg">Receiving capacity (kg)</label><input type="number" id="capacity_kg" min="5" max="2000" value="${state.capacity_kg}" required /></div>
              <div class="field"><label for="operating_hours">Operating hours</label><input id="operating_hours" value="${esc(state.operating_hours)}" placeholder="09:00 – 21:00" required /></div>
            </div>
            <div class="field">
              <label>Storage capabilities</label>
              <div class="check-grid" id="storage_capabilities">
                ${['Ambient', 'Refrigerated', 'Hot-Held', 'Frozen']
                  .map(
                    (s) =>
                      `<label class="check-chip"><input type="checkbox" value="${s}" ${state.storage_capabilities.includes(s) ? 'checked' : ''} />${s}</label>`
                  )
                  .join('')}
              </div>
            </div>
          `;
        } else {
          stepBody = `
            <h3 class="step-title">Delivery preferences</h3>
            <p class="step-sub">Match pickup tasks to your vehicle and schedule.</p>
            <div class="field-grid">
              <div class="field"><label for="vehicle_type">Vehicle type</label>
                <select id="vehicle_type">
                  ${['Electric Scooter', 'Cargo E-Bike', 'Motorbike', 'Auto / Van', 'Bicycle']
                    .map((v) => `<option ${state.vehicle_type === v ? 'selected' : ''}>${v}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="field"><label for="availability">Initial availability</label>
                <select id="availability">
                  <option value="AVAILABLE" ${state.availability === 'AVAILABLE' ? 'selected' : ''}>Available for pickups</option>
                  <option value="OFFLINE" ${state.availability === 'OFFLINE' ? 'selected' : ''}>Offline for now</option>
                </select>
              </div>
            </div>
          `;
        }
      } else {
        const st = passwordStrength(state.password);
        stepBody = `
          <h3 class="step-title">Account security & confirm</h3>
          <p class="step-sub">Your role will be assigned automatically as <strong>${cfg.role}</strong>.</p>
          <div class="field-grid">
            <div class="field">
              <label for="password">Password (min 8 chars)</label>
              <input type="password" id="password" value="${esc(state.password)}" placeholder="Create a strong password" required />
              <div class="pw-meter">
                <div class="pw-bars">${[1, 2, 3, 4].map((i) => `<i style="background:${i <= st.score ? st.color : ''}"></i>`).join('')}</div>
                <span class="pw-label" id="pw-label">${state.password ? st.label : 'Use uppercase, numbers & symbols'}</span>
              </div>
            </div>
            <div class="field">
              <label for="confirm_password">Confirm password</label>
              <input type="password" id="confirm_password" value="${esc(state.confirm_password)}" placeholder="Repeat password" required />
            </div>
          </div>
          <div class="summary-box">
            <div><span>Role</span><strong>${cfg.role}</strong></div>
            <div><span>Name</span><strong>${esc(state.name)}</strong></div>
            ${key !== 'rider' ? `<div><span>Organization</span><strong>${esc(state.organization_name)}</strong></div>` : ''}
            <div><span>Email</span><strong>${esc(state.email)}</strong></div>
          </div>
        `;
      }

      const content = `
        <span class="role-badge"><i class="role-badge-dot"></i>Register · ${esc(cfg.portalTitle)}</span>
        <h2 class="form-heading">Create your account</h2>
        <p class="form-subtitle">Step ${state.step} of 4 — takes less than a minute.</p>

        <div class="form-card-surface">
          ${stepperHtml}
          ${errorMsg ? `<div class="form-alert" role="alert">${esc(errorMsg)}</div>` : ''}
          <form id="step-form" class="auth-form" novalidate>
            ${stepBody}
            <div class="${state.step > 1 ? 'btn-row' : ''}">
              ${state.step > 1 ? `<button type="button" class="btn-secondary" id="step-back">Back</button>` : ''}
              <button type="submit" class="btn-primary" id="step-next">${state.step < 4 ? 'Continue' : `Create ${cfg.portalTitle} account`}</button>
            </div>
          </form>
        </div>

        <p class="form-switch-foot">Already have an account? <a href="${cfg.loginUrl}">Sign in</a></p>
      `;

      root.innerHTML = AuthLayout({
        portalKey: key,
        image: cfg.image,
        tagline: cfg.tagline,
        headline: cfg.headline,
        desc: cfg.desc,
        backHref: '/login',
        backLabel: 'All portals',
        contentHtml: content,
        wide: true,
      });

      // Live password meter
      const pwEl = document.getElementById('password');
      if (pwEl) {
        pwEl.addEventListener('input', () => {
          state.password = pwEl.value;
          const st = passwordStrength(state.password);
          const bars = document.querySelectorAll('.pw-bars i');
          bars.forEach((b, i) => { b.style.background = i < st.score ? st.color : ''; });
          const lbl = document.getElementById('pw-label');
          if (lbl) lbl.textContent = state.password ? st.label : 'Use uppercase, numbers & symbols';
        });
      }

      function captureStep() {
        ['name', 'organization_name', 'organization_type', 'email', 'phone', 'address', 'operating_hours', 'vehicle_type', 'availability', 'password', 'confirm_password'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) state[id] = el.value;
        });
        const capEl = document.getElementById('capacity_kg');
        if (capEl) state.capacity_kg = Number(capEl.value);
        const checks = document.querySelectorAll('#storage_capabilities input');
        if (checks.length) {
          state.storage_capabilities = Array.from(checks).filter((c) => c.checked).map((c) => c.value);
        }
      }

      document.getElementById('step-back')?.addEventListener('click', () => {
        captureStep();
        state.step = Math.max(1, state.step - 1);
        draw();
      });

      document.getElementById('step-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        captureStep();

        if (state.step === 1) {
          if (key !== 'rider' && state.organization_name.trim().length < 2) return draw('Please enter your organization name.');
          if (state.name.trim().length < 2) return draw('Please enter a valid contact name.');
          state.step = 2;
          return draw();
        }
        if (state.step === 2) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(state.email.trim())) return draw('Please enter a valid email address.');
          if (state.phone.replace(/\D/g, '').length < 10) return draw('Please enter a phone number with at least 10 digits.');
          if (state.address.trim().length < 5) return draw('Please enter your complete address.');
          state.step = 3;
          return draw();
        }
        if (state.step === 3) {
          if (key === 'receiver') {
            if (!state.capacity_kg || state.capacity_kg < 5) return draw('Receiving capacity must be at least 5 kg.');
            if (!state.storage_capabilities.length) return draw('Select at least one storage capability.');
          }
          state.step = 4;
          return draw();
        }

        // Step 4 submit
        if (state.password.length < 8) return draw('Password must be at least 8 characters long.');
        if (state.password !== state.confirm_password) return draw('Passwords do not match.');

        const btn = document.getElementById('step-next');
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Creating account…</span>`;

        const payload = {
          name: state.name.trim(),
          email: state.email.trim(),
          phone: state.phone.trim(),
          address: state.address.trim(),
          password: state.password,
          confirm_password: state.confirm_password,
        };
        if (key === 'donor') {
          payload.organization_name = state.organization_name.trim();
          payload.organization_type = state.organization_type;
        } else if (key === 'receiver') {
          payload.organization_name = state.organization_name.trim();
          payload.capacity_kg = state.capacity_kg;
          payload.operating_hours = state.operating_hours.trim();
          payload.storage_capabilities = state.storage_capabilities;
        } else {
          payload.vehicle_type = state.vehicle_type;
          payload.availability = state.availability;
        }

        try {
          const res = await fetch(`/api/auth/register/${key}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) {
            const msg = Array.isArray(body.detail) ? body.detail.map((x) => x.msg).join(' · ') : body.detail || 'Registration failed.';
            throw new Error(msg);
          }
          saveSession(body);
          draw('', body.user);
        } catch (err) {
          draw(err.message);
        }
      });
    }

    draw();
  }

  /* ========================================================================
     Router Dispatch
     ======================================================================== */
  const root = document.getElementById('auth-root');
  const path = window.location.pathname.replace(/\/+$/, '') || '/login';

  if (path === '/login') {
    document.title = 'Welcome — Choose Your Portal · RescuePlate AI';
    const publicRoles = Object.entries(ROLE_CONFIG).filter(([k]) => k !== 'admin');
    root.innerHTML = AuthLayout({
      portalKey: 'donor',
      image: '/assets/hero-indian-feast.jpg',
      tagline: 'Predict. Prevent. Rescue.',
      headline: 'Good food deserves a <em>second chance.</em>',
      desc: 'Connecting Indian kitchens, NGOs, and volunteer riders through calm, secure, role-isolated workflows.',
      backHref: '/',
      backLabel: 'Back to Home',
      contentHtml: `
        <h2 class="select-heading">Welcome to RescuePlate</h2>
        <p class="select-subtitle">Choose how you want to make a difference today.</p>
        <div class="role-list" id="role-list">
          ${publicRoles.map(([k, c]) => RoleCard(k, c)).join('')}
        </div>
        <div class="admin-gate">
          <button type="button" class="admin-gate-toggle" id="admin-gate-toggle" aria-expanded="false" aria-controls="admin-gate-form">
            ${ICON.lock}
            <span>Have an admin access code?</span>
          </button>
          <form class="admin-gate-form" id="admin-gate-form" hidden novalidate>
            <div class="admin-gate-row">
              <input type="password" id="admin-access-code" placeholder="Enter access code" autocomplete="off" aria-label="Admin access code" />
              <button type="submit" class="btn-primary admin-gate-btn" id="admin-gate-submit">Unlock</button>
            </div>
            <span class="field-err" id="admin-gate-err" hidden></span>
            <span class="admin-gate-ok" id="admin-gate-ok" hidden></span>
          </form>
        </div>
        <p class="select-meta-note">
          ${ICON.shieldCheck}
          <span>Each portal uses strict JWT authentication and isolated role permissions.</span>
        </p>
      `,
    });

    const gateToggle = document.getElementById('admin-gate-toggle');
    const gateForm = document.getElementById('admin-gate-form');
    const gateInput = document.getElementById('admin-access-code');
    const gateErr = document.getElementById('admin-gate-err');
    const gateOk = document.getElementById('admin-gate-ok');
    const gateSubmit = document.getElementById('admin-gate-submit');
    const roleList = document.getElementById('role-list');
    let adminUnlocked = false;

    gateToggle?.addEventListener('click', () => {
      const opening = gateForm.hidden;
      gateForm.hidden = !opening;
      gateToggle.setAttribute('aria-expanded', String(opening));
      if (opening) gateInput?.focus();
    });

    gateForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (gateErr) gateErr.hidden = true;
      if (gateOk) gateOk.hidden = true;
      const code = gateInput?.value || '';
      if (!code.trim()) {
        if (gateErr) {
          gateErr.textContent = 'Please enter your access code.';
          gateErr.hidden = false;
        }
        gateInput?.focus();
        return;
      }

      gateSubmit.disabled = true;
      gateSubmit.textContent = 'Checking…';
      try {
        const res = await fetch('/api/auth/admin-access/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !body.unlocked) {
          throw new Error(body.detail || 'Invalid access code.');
        }
        if (!adminUnlocked && roleList) {
          roleList.insertAdjacentHTML('beforeend', RoleCard('admin', ROLE_CONFIG.admin));
          adminUnlocked = true;
        }
        gateInput.value = '';
        if (gateOk) {
          gateOk.textContent = 'Admin Portal unlocked above.';
          gateOk.hidden = false;
        }
        gateToggle.hidden = true;
        roleList.querySelector('[data-role-card="admin"]')?.focus();
      } catch (err) {
        if (gateErr) {
          gateErr.textContent = err.message || 'Invalid access code.';
          gateErr.hidden = false;
        }
        gateInput?.select();
      } finally {
        gateSubmit.disabled = false;
        gateSubmit.textContent = 'Unlock';
      }
    });
    return;
  }

  const loginMatch = path.match(/^\/(donor|receiver|rider|admin)\/login$/);
  if (loginMatch) {
    renderLoginPage(root, loginMatch[1]);
    return;
  }

  const regMatch = path.match(/^\/(donor|receiver|rider)\/register$/);
  if (regMatch) {
    renderRegisterPage(root, regMatch[1]);
    return;
  }
})();

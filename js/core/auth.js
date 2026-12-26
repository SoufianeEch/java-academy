/* ==========================================================================
   Academy Core — Authentification Email OTP (Supabase via backend Railway)
   La lecture des cours reste 100 % libre ; seule l'exécution cloud / LSP
   demande une vérification rapide par email (code à 6 chiffres, sans mot de passe).
   ========================================================================== */
(function (JA) {
  'use strict';

  const STORAGE_KEY = 'academy:auth:v1';
  let session = loadSession();
  let modalEl = null;
  let pendingResolver = null;
  let currentEmail = '';

  function apiUrl(p) {
    return JA.env && typeof JA.env.apiUrl === 'function' ? JA.env.apiUrl(p) : p;
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = JSON.parse(raw || 'null');
      if (parsed && parsed.access_token && parsed.user && parsed.user.email) {
        return parsed;
      }
    } catch (_e) { /* ignore */ }
    return null;
  }

  function saveSession(next) {
    session = next || null;
    try {
      if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(STORAGE_KEY);
    } catch (_e) { /* ignore */ }
    syncAccountUI();
  }

  function getAccessToken() {
    return (session && session.access_token) || '';
  }

  function getUser() {
    return (session && session.user) || null;
  }

  function isSignedIn() {
    return Boolean(getAccessToken());
  }

  async function refreshIfNeeded() {
    if (!session || !session.refresh_token) return getAccessToken();
    const now = Date.now();
    if (session.expires_at && session.expires_at - now > 120 * 1000) {
      return session.access_token;
    }
    try {
      const res = await fetch(apiUrl('/api/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      if (!res.ok) {
        saveSession(null);
        return '';
      }
      const data = await res.json();
      if (data && data.access_token) {
        saveSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token || session.refresh_token,
          expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
          user: data.user || session.user
        });
        return session.access_token;
      }
    } catch (_e) { /* keep existing token if network blip */ }
    return getAccessToken();
  }

  function syncAccountUI() {
    const btn = document.getElementById('btn-auth-account');
    if (!btn) return;
    const label = btn.querySelector('span');
    const user = getUser();
    if (user && user.email) {
      if (label) label.textContent = 'Déconnexion';
      btn.title = 'Connecté : ' + user.email + ' (cliquer pour se déconnecter)';
    } else {
      if (label) label.textContent = 'Connexion';
      btn.title = 'Se connecter par email pour exécuter le code Java';
    }
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    const backdrop = document.createElement('div');
    backdrop.id = 'auth-modal';
    backdrop.className = 'auth-modal-backdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'auth-modal-title');

    backdrop.innerHTML =
      '<div class="auth-modal">' +
        '<div class="auth-modal-head">' +
          '<h2 id="auth-modal-title" class="auth-modal-title">Connexion par email</h2>' +
          '<button type="button" class="icon-btn xs" id="auth-modal-close" aria-label="Fermer">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
          '</button>' +
        '</div>' +
        '<p class="auth-modal-lead">La lecture du cours est libre. Vérifiez votre email une fois (code à 6 chiffres, sans mot de passe) pour exécuter du code Java.</p>' +
        '<form id="auth-step-email" class="auth-form">' +
          '<label class="auth-label" for="auth-email-input">Adresse email</label>' +
          '<input id="auth-email-input" class="auth-input" type="email" required autocomplete="email" placeholder="vous@exemple.com">' +
          '<div class="auth-actions">' +
            '<button id="auth-send-btn" class="auth-primary-btn" type="submit">Recevoir le code</button>' +
          '</div>' +
        '</form>' +
        '<form id="auth-step-code" class="auth-form" hidden>' +
          '<p class="auth-sent-note">Code envoyé à <strong id="auth-sent-email"></strong></p>' +
          '<label class="auth-label" for="auth-code-input">Code à 6 chiffres</label>' +
          '<input id="auth-code-input" class="auth-input auth-code-input" type="text" inputmode="numeric" maxlength="8" required autocomplete="one-time-code" placeholder="123456">' +
          '<div class="auth-actions">' +
            '<button id="auth-verify-btn" class="auth-primary-btn" type="submit">Vérifier et exécuter</button>' +
            '<button id="auth-back-btn" class="auth-ghost-btn" type="button">Changer d’email</button>' +
          '</div>' +
        '</form>' +
        '<div id="auth-status" class="auth-status" role="status" aria-live="polite" hidden></div>' +
      '</div>';

    document.body.appendChild(backdrop);
    modalEl = backdrop;

    const closeBtn = backdrop.querySelector('#auth-modal-close');
    const stepEmail = backdrop.querySelector('#auth-step-email');
    const stepCode = backdrop.querySelector('#auth-step-code');
    const emailInput = backdrop.querySelector('#auth-email-input');
    const codeInput = backdrop.querySelector('#auth-code-input');
    const sentEmailEl = backdrop.querySelector('#auth-sent-email');
    const sendBtn = backdrop.querySelector('#auth-send-btn');
    const verifyBtn = backdrop.querySelector('#auth-verify-btn');
    const backBtn = backdrop.querySelector('#auth-back-btn');
    const statusEl = backdrop.querySelector('#auth-status');

    function setStatus(msg, isErr) {
      statusEl.hidden = !msg;
      statusEl.textContent = msg || '';
      statusEl.className = 'auth-status' + (isErr ? ' is-error' : ' is-success');
    }

    function closeModal(ok) {
      backdrop.hidden = true;
      setStatus('', false);
      if (pendingResolver) {
        const res = pendingResolver;
        pendingResolver = null;
        res(Boolean(ok));
      }
    }

    closeBtn.addEventListener('click', function () { closeModal(false); });
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !backdrop.hidden) closeModal(false);
    });

    backBtn.addEventListener('click', function () {
      stepCode.hidden = true;
      stepEmail.hidden = false;
      setStatus('', false);
      emailInput.focus();
    });

    stepEmail.addEventListener('submit', async function (e) {
      e.preventDefault();
      setStatus('', false);
      const email = emailInput.value.trim().toLowerCase();
      if (!email) return;
      sendBtn.disabled = true;
      sendBtn.textContent = 'Envoi…';
      try {
        const res = await fetch(apiUrl('/api/auth/request-otp'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email })
        });
        const data = await res.json().catch(function () { return {}; });
        if (!res.ok) throw new Error(data.error || ('Erreur (' + res.status + ')'));
        currentEmail = email;
        sentEmailEl.textContent = email;
        stepEmail.hidden = true;
        stepCode.hidden = false;
        codeInput.value = '';
        codeInput.focus();
        setStatus('Vérifiez votre boîte mail (et les spams) puis saisissez le code reçu.', false);
      } catch (err) {
        setStatus(err && err.message ? err.message : String(err), true);
      } finally {
        sendBtn.disabled = false;
        sendBtn.textContent = 'Recevoir le code';
      }
    });

    stepCode.addEventListener('submit', async function (e) {
      e.preventDefault();
      setStatus('', false);
      const token = codeInput.value.trim().replace(/\s+/g, '');
      if (!token) return;
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Vérification…';
      try {
        const res = await fetch(apiUrl('/api/auth/verify-otp'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: currentEmail, token: token })
        });
        const data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.access_token) throw new Error(data.error || 'Code invalide.');
        saveSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token || '',
          expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
          user: data.user || { email: currentEmail }
        });
        if (JA.toast) JA.toast('Connecté : ' + (data.user && data.user.email ? data.user.email : currentEmail));
        if (JA.initLsp) JA.initLsp();
        closeModal(true);
      } catch (err) {
        setStatus(err && err.message ? err.message : String(err), true);
      } finally {
        verifyBtn.disabled = false;
        verifyBtn.textContent = 'Vérifier et exécuter';
      }
    });

    return backdrop;
  }

  function openLoginModal() {
    const el = ensureModal();
    const stepEmail = el.querySelector('#auth-step-email');
    const stepCode = el.querySelector('#auth-step-code');
    const emailInput = el.querySelector('#auth-email-input');
    stepEmail.hidden = false;
    stepCode.hidden = true;
    el.hidden = false;
    setTimeout(function () { if (emailInput) emailInput.focus(); }, 40);
    return new Promise(function (resolve) {
      pendingResolver = resolve;
    });
  }

  async function ensureSignedIn() {
    const token = await refreshIfNeeded();
    if (token) return true;
    return openLoginModal();
  }

  function signOut() {
    saveSession(null);
    if (JA.LSP && JA.LSP.disconnect) JA.LSP.disconnect();
    if (JA.toast) JA.toast('Déconnecté.');
  }

  function initAuthUI() {
    syncAccountUI();
    const btn = document.getElementById('btn-auth-account');
    if (btn) {
      btn.addEventListener('click', function () {
        if (isSignedIn()) signOut();
        else openLoginModal();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuthUI);
  } else {
    initAuthUI();
  }

  JA.auth = {
    getAccessToken: getAccessToken,
    refreshIfNeeded: refreshIfNeeded,
    getUser: getUser,
    isSignedIn: isSignedIn,
    ensureSignedIn: ensureSignedIn,
    openLoginModal: openLoginModal,
    signOut: signOut
  };
})(window.JA = window.JA || {});

/* ==========================================================================
   Recherche Opérationnelle — Hydratation KaTeX, Curseurs PL 2D & Lightbox PDF
   ========================================================================== */
(function (JA) {
  'use strict';

  let lbItems = [];
  let lbIndex = 0;

  function hydrateKatex(root) {
    if (!window.katex || typeof window.katex.renderToString !== 'function') return;
    const container = root || document;
    const nodes = container.querySelectorAll('.ro-math-fallback[data-tex]');
    nodes.forEach(function (el) {
      const tex = el.getAttribute('data-tex');
      const displayMode = el.getAttribute('data-display') === '1';
      if (!tex) return;
      try {
        el.innerHTML = window.katex.renderToString(tex, {
          displayMode: displayMode,
          throwOnError: false,
          strict: false
        });
        el.classList.remove('ro-math-fallback');
        el.classList.add('is-katex');
      } catch (_e) { /* keep fallback */ }
    });
  }

  function enhanceLesson() {
    const lesson = JA.$('#lesson');
    if (!lesson) return;
    hydrateKatex(lesson);
    if (window.ROVisuals && typeof window.ROVisuals.bindInteractive === 'function') {
      window.ROVisuals.bindInteractive(lesson);
    }
  }

  // Enveloppe JA.renderCourse pour ré-hydrater KaTeX & les graphes interactifs
  if (typeof JA.renderCourse === 'function') {
    const origRenderCourse = JA.renderCourse;
    JA.renderCourse = function () {
      const res = origRenderCourse.apply(this, arguments);
      enhanceLesson();
      return res;
    };
  }

  // Hydrate également si KaTeX arrive après le premier rendu (script defer)
  window.addEventListener('load', function () {
    hydrateKatex(document);
  });

  // Lightbox pour les captures d'extraits PDF
  function openLightbox(items, startIdx) {
    const modal = JA.$('#ro-lightbox');
    if (!modal || !items.length) return;
    lbItems = items;
    lbIndex = Math.max(0, Math.min(items.length - 1, startIdx || 0));
    renderLightbox();
    modal.hidden = false;
  }

  function closeLightbox() {
    const modal = JA.$('#ro-lightbox');
    if (modal) modal.hidden = true;
  }

  function getLightboxImg() {
    const stage = JA.$('#ro-lightbox-stage');
    if (!stage) return null;
    let img = JA.$('#ro-lightbox-img', stage);
    if (!img) {
      img = document.createElement('img');
      img.id = 'ro-lightbox-img';
      img.alt = 'Extrait PDF officiel';
      img.addEventListener('click', function () { img.classList.toggle('is-zoomed'); });
      stage.appendChild(img);
    }
    return img;
  }

  function renderLightbox() {
    const item = lbItems[lbIndex];
    if (!item) return;
    const img = getLightboxImg();
    const srcEl = JA.$('#ro-lightbox-source');
    const capEl = JA.$('#ro-lightbox-caption');
    const prevBtn = JA.$('#ro-lb-prev');
    const nextBtn = JA.$('#ro-lb-next');
    const counter = JA.$('#ro-lb-counter');

    if (img) {
      img.src = item.src;
      img.alt = item.caption || 'Extrait officiel PDF';
      img.classList.remove('is-zoomed');
    }
    if (JA.track) {
      JA.track('source.lightbox', 'open', { meta: String(item.src || '').split('/').pop() });
    }
    if (srcEl) srcEl.textContent = item.source || 'Support officiel PDF';
    if (capEl) capEl.textContent = item.caption || '';
    if (prevBtn) prevBtn.disabled = lbIndex <= 0;
    if (nextBtn) nextBtn.disabled = lbIndex >= lbItems.length - 1;
    if (counter) counter.textContent = lbItems.length > 1 ? ((lbIndex + 1) + ' / ' + lbItems.length) : '';
  }

  function initLightbox() {
    const modal = JA.$('#ro-lightbox');
    if (!modal) return;

    document.addEventListener('click', function (ev) {
      const trigger = ev.target.closest('[data-ro-zoom-img]');
      if (!trigger) return;
      const scope = trigger.closest('.topic-section') || document;
      const allTriggers = Array.from(scope.querySelectorAll('[data-ro-zoom-img]'));
      const items = allTriggers.map(function (btn) {
        return {
          src: btn.getAttribute('data-ro-zoom-img') || '',
          caption: btn.getAttribute('data-ro-zoom-caption') || '',
          source: btn.getAttribute('data-ro-zoom-source') || ''
        };
      });
      const idx = Math.max(0, allTriggers.indexOf(trigger));
      openLightbox(items, idx);
    });

    const closeBtn = JA.$('#ro-lb-close');
    const prevBtn = JA.$('#ro-lb-prev');
    const nextBtn = JA.$('#ro-lb-next');

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', function () { if (lbIndex > 0) { lbIndex--; renderLightbox(); } });
    if (nextBtn) nextBtn.addEventListener('click', function () { if (lbIndex < lbItems.length - 1) { lbIndex++; renderLightbox(); } });

    modal.addEventListener('click', function (ev) {
      if (ev.target === modal || ev.target.id === 'ro-lightbox-stage') closeLightbox();
    });

    document.addEventListener('keydown', function (ev) {
      if (modal.hidden) return;
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeLightbox(); }
      else if (ev.key === 'ArrowLeft' && lbIndex > 0) { ev.preventDefault(); lbIndex--; renderLightbox(); }
      else if (ev.key === 'ArrowRight' && lbIndex < lbItems.length - 1) { ev.preventDefault(); lbIndex++; renderLightbox(); }
    }, true);
  }

  JA.RO = {
    hydrateKatex: hydrateKatex,
    enhanceLesson: enhanceLesson
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLightbox);
  } else {
    initLightbox();
  }
})(window.JA = window.JA || {});

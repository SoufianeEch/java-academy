/* ==========================================================================
   Java Academy — Exécuteur GUI Swing/AWT en WebAssembly (CheerpJ 5.1 · OpenJDK 17)
   Compile via /api/compile-jar (JDK 21 --release 17) puis exécute le vrai .jar
   dans un bac à sable iframe isolé (gui-sandbox.html).
   ========================================================================== */
(function (JA) {
  'use strict';

  function isSwingGuiProject(files) {
    if (!Array.isArray(files)) return false;
    return files.some(function (f) {
      if (!f || !f.path || !f.path.endsWith('.java')) return false;
      const src = String(f.content || '');
      // Strip comments/strings quickly? No, require real import or Swing/AWT API usage
      return /^\s*import\s+(?:static\s+)?javax\.swing\b/m.test(src) ||
        /\b(?:javax\.swing\.J(?:Frame|Dialog|Panel|OptionPane|Window)|new\s+J(?:Frame|Dialog)\s*\(|JOptionPane\.show|SwingUtilities\.invokeLater\s*\(|extends\s+J(?:Frame|Dialog|Panel)\b|extends\s+Frame\b)/.test(src);
    });
  }
  JA.isSwingGuiProject = isSwingGuiProject;

  function isJavaFxProject(files) {
    if (!Array.isArray(files)) return false;
    return files.some(function (f) {
      if (!f || !f.path || !f.path.endsWith('.java')) return false;
      return /^\s*import\s+javafx\./m.test(String(f.content || ''));
    });
  }
  JA.isJavaFxProject = isJavaFxProject;

  let activeIframe = null;
  let expanded = false;
  let lastLaunch = null;
  let liveOutLines = [];
  let liveErrLines = [];

  function el(id) { return document.getElementById(id); }

  function setStatus(text, tone) {
    const pill = el('jgui-status');
    if (!pill) return;
    pill.textContent = text;
    pill.className = 'jgui-status' + (tone ? (' is-' + tone) : '');
  }

  function renderEmptyState() {
    const stage = el('java-gui-stage');
    if (!stage) return;
    stage.innerHTML =
      '<div class="jgui-empty">' +
        '<div class="jgui-empty-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><circle cx="7" cy="6.5" r="0.8" fill="currentColor"/><circle cx="10" cy="6.5" r="0.8" fill="currentColor"/></svg>' +
        '</div>' +
        '<strong>Exécution GUI Java (WebAssembly · OpenJDK 17)</strong>' +
        '<p>Écrivez n’importe quelle fenêtre <code>JFrame</code>, <code>JPanel</code>, <code>JTable</code> ou <code>JOptionPane</code> dans l’éditeur puis cliquez sur <strong>Exécuter</strong>.</p>' +
        '<button type="button" class="btn btn-primary jgui-start-tpl" id="btn-gui-load-tpl">Charger un projet Swing (JFrame)</button>' +
      '</div>';
    const tplBtn = el('btn-gui-load-tpl');
    if (tplBtn) {
      tplBtn.addEventListener('click', function () {
        if (JA.PROJECT_TEMPLATES && JA.PROJECT_TEMPLATES.swing && JA.loadProjectTemplate) {
          JA.loadProjectTemplate(JA.PROJECT_TEMPLATES.swing);
          if (JA.runCode) JA.runCode();
        }
      });
    }
  }

  function appendConsoleLog(kind, text) {
    if (kind === 'stderr') liveErrLines.push(text);
    else liveOutLines.push(text);
    if (liveOutLines.length > 200) liveOutLines.shift();
    if (liveErrLines.length > 200) liveErrLines.shift();

    const outArea = el('output-area');
    if (!outArea) return;
    let html = '';
    if (liveOutLines.length) {
      html += '<pre class="output-pre">' + JA.escapeHtml(liveOutLines.join('\n')) + '</pre>';
    }
    if (liveErrLines.length) {
      html += '<pre class="output-pre is-error">' + JA.escapeHtml(liveErrLines.join('\n')) + '</pre>';
    }
    if (html) {
      outArea.innerHTML = html;
      JA.runtime.lastOutputText = liveOutLines.concat(liveErrLines).join('\n');
    }
  }

  function buildSandboxUrl(opts) {
    const apiBase = (JA.env && typeof JA.env.apiUrl === 'function') ? JA.env.apiUrl('/gui-sandbox.html') : '/gui-sandbox.html';
    const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const qs = new URLSearchParams();
    qs.set('jar', opts.jarUrl);
    qs.set('main', opts.mainClass || 'Main');
    qs.set('theme', theme);
    if (Array.isArray(opts.args) && opts.args.length) {
      qs.set('args', JSON.stringify(opts.args));
    }
    qs.set('t', String(Date.now()));
    return apiBase + '?' + qs.toString();
  }

  function stop(silent) {
    if (activeIframe) {
      try { activeIframe.src = 'about:blank'; } catch (_e) {}
      try { activeIframe.remove(); } catch (_e) {}
      activeIframe = null;
    }
    const stopBtn = el('btn-gui-stop');
    if (stopBtn) stopBtn.disabled = true;
    if (!silent) {
      setStatus('Arrêté', '');
      renderEmptyState();
    }
  }

  function setExpanded(on) {
    expanded = Boolean(on);
    const consoleView = el('console-view');
    const expBtn = el('btn-gui-expand');
    if (consoleView) consoleView.classList.toggle('is-gui-expanded', expanded);
    if (expBtn) {
      expBtn.setAttribute('aria-pressed', String(expanded));
      expBtn.classList.toggle('is-active', expanded);
      expBtn.title = expanded ? 'Quitter le plein écran GUI (Échap)' : 'Agrandir la fenêtre GUI (plein écran)';
    }
  }

  function ensureComfortableHeight() {
    const consoleView = el('console-view');
    if (!consoleView || expanded) return;
    const curH = consoleView.getBoundingClientRect().height || 0;
    if (curH < 320 && JA.state) {
      JA.state.consoleHeight = Math.max(360, Number(JA.state.consoleHeight) || 360);
      consoleView.style.height = JA.state.consoleHeight + 'px';
      consoleView.style.flex = '0 0 ' + JA.state.consoleHeight + 'px';
    }
  }

  function launch(opts) {
    lastLaunch = opts;
    liveOutLines = [];
    liveErrLines = [];
    stop(true);

    if (JA.switchMobileView) JA.switchMobileView('playground');
    if (JA.state.workspaceMode === 'course' && JA.setWorkspaceMode) JA.setWorkspaceMode('split');
    if (JA.switchConsoleTab) JA.switchConsoleTab('gui');
    ensureComfortableHeight();

    const stage = el('java-gui-stage');
    if (!stage) return;
    stage.innerHTML = '';

    const iframe = document.createElement('iframe');
    iframe.className = 'jgui-frame';
    iframe.title = 'Exécution Java Swing WebAssembly (' + (opts.mainClass || 'Main') + ')';
    iframe.setAttribute('allow', 'clipboard-read; clipboard-write');
    iframe.src = buildSandboxUrl(opts);
    stage.appendChild(iframe);
    activeIframe = iframe;

    const stopBtn = el('btn-gui-stop');
    if (stopBtn) stopBtn.disabled = false;
    setStatus('Démarrage WebAssembly…', 'loading');

    const outArea = el('output-area');
    if (outArea) {
      outArea.innerHTML = '<div class="output-hint">Exécution GUI WebAssembly en cours (<code>' +
        JA.escapeHtml(opts.mainClass || 'Main') + '</code> · JAR ' + Math.max(1, Math.round((opts.jarSize || 0) / 1024)) +
        ' Ko compilé en ' + Math.round(opts.compileTimeMs || 0) + ' ms). Les sorties <code>System.out</code> apparaîtront ici.</div>';
    }

    if (JA.track) JA.track('java.gui_wasm', 'launch', { ok: true, ms: Math.round(opts.compileTimeMs || 0), meta: opts.mainClass || '' });
  }

  window.addEventListener('message', function (ev) {
    const d = ev && ev.data;
    if (!d || d.source !== 'java-gui-wasm') return;
    if (d.type === 'status') {
      setStatus(d.title || 'Chargement…', 'loading');
    } else if (d.type === 'running') {
      setStatus(d.mainClass + ' · OpenJDK 17 WASM', 'ok');
    } else if (d.type === 'ready') {
      setStatus((d.mainClass || 'Swing') + ' · Actif', 'ok');
    } else if (d.type === 'stdout') {
      appendConsoleLog('stdout', d.text);
    } else if (d.type === 'stderr') {
      appendConsoleLog('stderr', d.text);
    } else if (d.type === 'exit') {
      setStatus('Terminé (code ' + d.exitCode + ')', d.exitCode === 0 ? '' : 'err');
    } else if (d.type === 'error') {
      setStatus('Erreur WASM', 'err');
      if (JA.track) JA.track('java.gui_wasm', 'error', { ok: false, meta: String(d.message || '').slice(0, 100) });
    }
  });

  function initGuiRunner() {
    renderEmptyState();
    const stopBtn = el('btn-gui-stop');
    const rerunBtn = el('btn-gui-rerun');
    const expBtn = el('btn-gui-expand');
    if (stopBtn) stopBtn.addEventListener('click', function () { stop(false); });
    if (rerunBtn) rerunBtn.addEventListener('click', function () { if (JA.runCode) JA.runCode(); });
    if (expBtn) expBtn.addEventListener('click', function () { setExpanded(!expanded); });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && expanded) setExpanded(false);
    });
  }

  JA.guiRunner = {
    init: initGuiRunner,
    launch: launch,
    stop: stop,
    setExpanded: setExpanded,
    isExpanded: function () { return expanded; },
    isRunning: function () { return Boolean(activeIframe); },
    getLastLaunch: function () { return lastLaunch; }
  };
})(window.JA = window.JA || {});

/* ==========================================================================
   Java Academy — Pilier 3 Interactive Labs (CH7 IHM · CH8 Swing · CH9 MVC/DAO · CH10 JavaFX)
   10 live, zero-dependency interactive playgrounds embedded directly inside
   Pilier 3 lessons, with real-time synchronized Java code readout.
   ========================================================================== */
(function (JA) {
  'use strict';

  const esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function trackLab(id, action) {
    if (typeof JA.track === 'function') {
      JA.track('pillar3.' + id, action || 'interact');
    }
  }

  function highlightJava(code) {
    if (window.JavaMarkdown && typeof window.JavaMarkdown.highlightJava === 'function') {
      return window.JavaMarkdown.highlightJava(code);
    }
    return esc(code);
  }

  function labShell(host, opts) {
    const title = host.dataset.p3Title || opts.title || 'Atelier interactif';
    const desc = host.dataset.p3Desc || opts.desc || '';
    const tag = opts.tag || 'Atelier';
    host.innerHTML =
      '<div class="p3-lab">' +
        '<div class="p3-lab-head">' +
          '<div class="p3-lab-head-copy">' +
            '<div class="p3-lab-title-row">' +
              '<span class="p3-lab-dot" aria-hidden="true"></span>' +
              '<h4 class="p3-lab-title">' + esc(title) + '</h4>' +
              '<span class="p3-lab-tag">' + esc(tag) + '</span>' +
            '</div>' +
            (desc ? '<p class="p3-lab-desc">' + esc(desc) + '</p>' : '') +
          '</div>' +
          (opts.headRight || '') +
        '</div>' +
        '<div class="p3-lab-body">' + opts.body + '</div>' +
        '<div class="p3-lab-codebar">' +
          '<span class="p3-lab-codebar-lbl">Code Java exécuté</span>' +
          '<code class="p3-lab-codebar-val" data-code-out>' + highlightJava(opts.initialCode || '') + '</code>' +
        '</div>' +
      '</div>';

    const codeOut = host.querySelector('[data-code-out]');
    return {
      setCode: function (snippet) {
        if (!codeOut) return;
        codeOut.innerHTML = highlightJava(snippet);
        codeOut.classList.remove('is-flash');
        void codeOut.offsetWidth;
        codeOut.classList.add('is-flash');
      }
    };
  }

  /* ========================================================================
     LAB 1 (CH7): Simulateur de Boucle d'Événements (EDT & Freeze vs Worker)
     ======================================================================== */
  function mountEventLoop(host) {
    const ui = labShell(host, {
      tag: 'CH7 · Événements',
      body:
        '<div class="p3-split">' +
          '<div class="p3-win">' +
            '<div class="p3-win-bar"><span>GestionProfesseur (JFrame)</span><span class="p3-edt-pill is-ok" data-edt-state>EDT libre</span></div>' +
            '<div class="p3-win-body">' +
              '<label class="p3-field"><span>Nom du professeur (JTextField)</span>' +
                '<input type="text" class="p3-input" data-ev-name value="Abdoun" placeholder="Taper un nom…">' +
              '</label>' +
              '<div class="p3-btn-row">' +
                '<button type="button" class="p3-btn is-primary" data-ev-act="add">Ajouter (ActionEvent)</button>' +
                '<button type="button" class="p3-btn" data-ev-act="slow">Requête MySQL lente</button>' +
              '</div>' +
              '<label class="p3-check"><input type="checkbox" data-ev-worker><span>Déléguer la requête sur un <code>SwingWorker</code> / <code>Task</code> (thread séparé)</span></label>' +
              '<div class="p3-mini-status" data-ev-screen>Prêt. Cliquez sur un contrôle pour envoyer un signal dans la file FIFO.</div>' +
            '</div>' +
          '</div>' +
          '<div class="p3-inspector">' +
            '<div class="p3-insp-sec">' +
              '<div class="p3-insp-head"><span>File d’événements (FIFO)</span><span class="p3-mono-muted" data-ev-qlen>0 en attente</span></div>' +
              '<div class="p3-queue" data-ev-queue><span class="p3-queue-empty">File vide — EDT en attente</span></div>' +
            '</div>' +
            '<div class="p3-insp-sec">' +
              '<div class="p3-insp-head"><span>Journal des Listeners</span><button type="button" class="p3-link-btn" data-ev-clear>Effacer</button></div>' +
              '<div class="p3-log" data-ev-log><div class="p3-log-empty">Aucun événement distribué.</div></div>' +
            '</div>' +
          '</div>' +
        '</div>',
      initialCode: 'btnAjouter.addActionListener(e -> ajouterProfesseur(txtNom.getText()));'
    });

    const nameIn = host.querySelector('[data-ev-name]');
    const workerChk = host.querySelector('[data-ev-worker]');
    const edtBadge = host.querySelector('[data-edt-state]');
    const screenEl = host.querySelector('[data-ev-screen]');
    const queueEl = host.querySelector('[data-ev-queue]');
    const qLenEl = host.querySelector('[data-ev-qlen]');
    const logEl = host.querySelector('[data-ev-log]');
    const queue = [];
    const logs = [];
    let edtBusy = false;
    let seq = 1;

    function renderQueue() {
      qLenEl.textContent = queue.length + ' en attente';
      if (!queue.length) {
        queueEl.innerHTML = '<span class="p3-queue-empty">' + (edtBusy ? 'EDT occupé (interface figée)' : 'File vide — EDT en attente') + '</span>';
        return;
      }
      queueEl.innerHTML = queue.map(function (ev, idx) {
        return '<span class="p3-q-chip' + (idx === 0 ? ' is-head' : '') + '">' + esc(ev.label) + '</span>';
      }).join('');
    }

    function pushLog(who, detail, tone) {
      logs.unshift({ id: seq++, who: who, detail: detail, tone: tone || 'ok' });
      if (logs.length > 6) logs.length = 6;
      logEl.innerHTML = logs.map(function (item) {
        return '<div class="p3-log-row is-' + item.tone + '"><span class="p3-log-who">' + esc(item.who) + '</span><span class="p3-log-msg">' + esc(item.detail) + '</span></div>';
      }).join('');
    }

    function drainNext() {
      if (edtBusy || !queue.length) {
        renderQueue();
        return;
      }
      const ev = queue.shift();
      renderQueue();
      if (ev.kind === 'key') {
        pushLog('KeyListener', 'keyReleased("' + ev.val + '") sur txtNom');
        screenEl.textContent = 'Champ mis à jour : "' + ev.val + '"';
        ui.setCode('txtNom.addKeyListener(new KeyAdapter() { /* saisie : "' + ev.val + '" */ });');
      } else if (ev.kind === 'add') {
        const nm = (ev.val || '').trim() || '(vide)';
        pushLog('ActionListener', 'actionPerformed -> Professeur "' + nm + '" ajouté');
        screenEl.textContent = 'Professeur "' + nm + '" enregistré sans blocage.';
        ui.setCode('btnAjouter.addActionListener(e -> dao.ajouter(new Professeur("' + nm + '")));');
      } else if (ev.kind === 'slow') {
        if (ev.useWorker) {
          pushLog('SwingWorker', 'doInBackground() lancé hors EDT (UI reste fluide)', 'ok');
          screenEl.textContent = 'Requête MySQL en arrière-plan… vous pouvez continuer à cliquer.';
          ui.setCode('new SwingWorker<>() { protected List doInBackground() { return dao.lister(); } }.execute();');
          setTimeout(function () {
            pushLog('EDT (done)', 'Platform.runLater / done() -> JTable mise à jour', 'ok');
            screenEl.textContent = 'Résultat SQL reçu et affiché sur le thread UI.';
          }, 1200);
        } else {
          edtBusy = true;
          edtBadge.textContent = 'EDT bloqué (freeze)';
          edtBadge.className = 'p3-edt-pill is-err';
          host.querySelector('.p3-win').classList.add('is-frozen');
          pushLog('EDT BLOQUÉ', 'Requête SQL directe dans actionPerformed() — clics mis en file', 'err');
          screenEl.textContent = 'Fenêtre figée 1,6 s : essayez de cliquer sur Ajouter, le clic attend dans la file.';
          ui.setCode('// PIÈGE : Thread.sleep / SQL lourd dans actionPerformed() bloque toute l\'IHM');
          renderQueue();
          setTimeout(function () {
            edtBusy = false;
            edtBadge.textContent = 'EDT libre';
            edtBadge.className = 'p3-edt-pill is-ok';
            host.querySelector('.p3-win').classList.remove('is-frozen');
            pushLog('EDT libéré', 'Traitement terminé — dépilement de la file repris', 'ok');
            drainNext();
          }, 1600);
          return;
        }
      }
      if (queue.length) setTimeout(drainNext, 260);
    }

    function enqueue(ev) {
      trackLab('event-loop', ev.kind);
      queue.push(ev);
      renderQueue();
      if (!edtBusy) setTimeout(drainNext, 180);
    }

    let keyDebounce = null;
    nameIn.addEventListener('input', function () {
      clearTimeout(keyDebounce);
      const val = nameIn.value;
      keyDebounce = setTimeout(function () {
        enqueue({ kind: 'key', label: 'KeyEvent', val: val });
      }, 220);
    });

    host.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-ev-act]');
      if (btn) {
        const act = btn.dataset.evAct;
        if (act === 'add') enqueue({ kind: 'add', label: 'ActionEvent(Ajouter)', val: nameIn.value });
        if (act === 'slow') enqueue({ kind: 'slow', label: workerChk.checked ? 'SwingWorker' : 'SQL sur EDT', useWorker: workerChk.checked });
        return;
      }
      if (e.target.closest('[data-ev-clear]')) {
        logs.length = 0;
        logEl.innerHTML = '<div class="p3-log-empty">Journal vidé.</div>';
      }
    });
  }

  /* ========================================================================
     LAB 2 (CH7): Comparateur Interactif AWT · Swing · JavaFX · SWT
     ======================================================================== */
  function mountGuiCompare(host) {
    const APIS = {
      awt: {
        name: 'AWT',
        year: 'Java 1.0 (1995)',
        weight: 'Lourd (Heavyweight)',
        portability: 55,
        layers: ['Code Java (java.awt.Button)', 'Peer natif (JNI)', 'Composant OS (Win32 / GTK / Cocoa)'],
        analogy: 'Comme commander un meuble au menuisier local de chaque ville : rapide, mais le rendu change d’un système à l’autre et le catalogue reste limité.',
        pros: 'Utilise les vrais widgets de l’OS ; base historique des événements et layouts.',
        cons: 'Peu de composants avancés (pas de table riche) ; apparence incohérente entre OS.',
        verdict: 'Uniquement comme socle (Color, Font, BorderLayout, ActionEvent) — jamais seul pour une appli complète.',
        code: 'Frame f = new Frame("AWT"); f.add(new Button("Valider")); f.setVisible(true);'
      },
      swing: {
        name: 'Swing',
        year: 'Java 1.2 (1998)',
        weight: 'Léger (Lightweight)',
        portability: 95,
        layers: ['Code Java (javax.swing.JButton)', 'Peinture Java 2D + Look & Feel', 'Fenêtre hôte OS (JFrame)'],
        analogy: 'Java dessine lui-même chaque pixel sur une toile vierge : même rendu sur Windows, Linux et macOS, avec des composants riches (JTable, JTree).',
        pros: '100 % portable, riche (JTable, JOptionPane), intégré au JDK sans dépendance externe.',
        cons: 'UI moins moderne par défaut, pas de FXML ni d’accélération GPU native.',
        verdict: 'Référence du TD5 et des Examens 2026 (GestionUniversitaire & StoreDB).',
        code: 'JFrame f = new JFrame("Swing"); f.add(new JButton("Valider")); f.setVisible(true);'
      },
      javafx: {
        name: 'JavaFX',
        year: 'OpenJFX (Moderne)',
        weight: 'Scene Graph + GPU (Prism)',
        portability: 98,
        layers: ['Vue FXML + CSS / Contrôleur Java', 'Scene Graph + Properties/Bindings', 'Moteur Prism (Direct3D / OpenGL / Metal)'],
        analogy: 'Comme le Web moderne (HTML + CSS + JS) transposé en Java : on dessine la vue en FXML/Scene Builder et on relie les données par Bindings.',
        pros: 'Séparation stricte FXML/CSS/Java, Bindings réactifs, animations fluides GPU, 7 modules.',
        cons: 'Séparé du JDK depuis Java 11 (nécessite SDK OpenJFX ou Maven).',
        verdict: 'Choix privilégié pour les nouvelles applications desktop (TD5 V3).',
        code: 'Stage stage; stage.setScene(new Scene(FXMLLoader.load(getClass().getResource("/fxml/login.fxml"))));'
      },
      swt: {
        name: 'SWT',
        year: 'Eclipse Foundation',
        weight: 'Natif via JNI (hybride)',
        portability: 78,
        layers: ['Code Java (org.eclipse.swt)', 'Bibliothèque JNI spécifique à l’OS', 'Widgets natifs du système'],
        analogy: 'Le moteur d’Eclipse IDE : combine l’aspect 100 % natif de l’OS avec une bibliothèque riche, au prix d’un JAR différent par système.',
        pros: 'Rendu 100 % natif et très réactif (utilisé par Eclipse).',
        cons: 'Dépendance native par OS (Windows/Linux/macOS) + libération manuelle dispose().',
        verdict: 'Cité à l’Examen Normale 2026 Q6 face à JavaFX (natif JNI vs Scene Graph portable).',
        code: 'Display d = new Display(); Shell s = new Shell(d); new org.eclipse.swt.widgets.Button(s, SWT.PUSH);'
      }
    };

    const ui = labShell(host, {
      tag: 'CH7 · 4 API Java',
      headRight:
        '<div class="p3-seg" role="tablist" aria-label="Choisir une API GUI">' +
          '<button type="button" class="p3-seg-btn is-active" data-api="swing" role="tab" aria-selected="true">Swing</button>' +
          '<button type="button" class="p3-seg-btn" data-api="javafx" role="tab" aria-selected="false">JavaFX</button>' +
          '<button type="button" class="p3-seg-btn" data-api="awt" role="tab" aria-selected="false">AWT</button>' +
          '<button type="button" class="p3-seg-btn" data-api="swt" role="tab" aria-selected="false">SWT</button>' +
        '</div>',
      body: '<div class="p3-api-view" data-api-view></div>',
      initialCode: APIS.swing.code
    });

    const viewEl = host.querySelector('[data-api-view]');

    function render(key) {
      const a = APIS[key] || APIS.swing;
      host.querySelectorAll('[data-api]').forEach(function (b) {
        const on = b.dataset.api === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      viewEl.innerHTML =
        '<div class="p3-split">' +
          '<div class="p3-stack-box">' +
            '<div class="p3-insp-head"><span>Couches de rendu (' + esc(a.name) + ')</span><span class="p3-mono-muted">' + esc(a.year) + '</span></div>' +
            '<div class="p3-layers">' +
              a.layers.map(function (l, i) {
                return '<div class="p3-layer is-lvl-' + i + '"><span class="p3-layer-num">' + (i + 1) + '</span><span>' + esc(l) + '</span></div>';
              }).join('') +
            '</div>' +
            '<div class="p3-meter-row"><span>Portabilité multi-OS</span><div class="p3-meter"><div style="width:' + a.portability + '%"></div></div><span class="p3-mono-muted">' + a.portability + '%</span></div>' +
          '</div>' +
          '<div class="p3-api-facts">' +
            '<div class="p3-fact-pill">Architecture : <strong>' + esc(a.weight) + '</strong></div>' +
            '<p class="p3-fact-analogy">' + esc(a.analogy) + '</p>' +
            '<div class="p3-fact-grid">' +
              '<div><span class="p3-fact-k is-ok">Point fort</span><p>' + esc(a.pros) + '</p></div>' +
              '<div><span class="p3-fact-k is-err">Limite</span><p>' + esc(a.cons) + '</p></div>' +
            '</div>' +
            '<div class="p3-verdict"><strong>Repère examen :</strong> ' + esc(a.verdict) + '</div>' +
          '</div>' +
        '</div>';
      ui.setCode(a.code);
    }

    render('swing');
    host.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-api]');
      if (!btn) return;
      trackLab('gui-compare', btn.dataset.api);
      render(btn.dataset.api);
    });
  }

  /* ========================================================================
     LAB 3 (CH8): Studio JFrame, JMenuBar & Look & Feel
     ======================================================================== */
  function mountSwingFrame(host) {
    const LAFS = {
      nimbus: { label: 'Nimbus', cls: 'javax.swing.plaf.nimbus.NimbusLookAndFeel', note: 'Moderne et identique sur tous les OS (recommandé en TP).' },
      metal: { label: 'Metal (défaut)', cls: 'javax.swing.plaf.metal.MetalLookAndFeel', note: 'Thème historique par défaut si setLookAndFeel n’est pas appelé.' },
      motif: { label: 'Motif', cls: 'com.sun.java.swing.plaf.motif.MotifLookAndFeel', note: 'Style Unix classique à bords biseautés.' },
      system: { label: 'Système', cls: 'UIManager.getSystemLookAndFeelClassName()', note: 'Imite automatiquement Windows, macOS ou GTK.' }
    };

    const ui = labShell(host, {
      tag: 'CH8 · JFrame & L&F',
      body:
        '<div class="p3-controls-bar">' +
          '<div class="p3-seg" role="group" aria-label="Look and Feel">' +
            '<button type="button" class="p3-seg-btn is-active" data-laf="nimbus">Nimbus</button>' +
            '<button type="button" class="p3-seg-btn" data-laf="metal">Metal</button>' +
            '<button type="button" class="p3-seg-btn" data-laf="motif">Motif</button>' +
            '<button type="button" class="p3-seg-btn" data-laf="system">Système</button>' +
          '</div>' +
          '<div class="p3-seg" role="group" aria-label="Mode de fermeture">' +
            '<button type="button" class="p3-seg-btn is-active" data-close-mode="DISPOSE_ON_CLOSE">DISPOSE_ON_CLOSE</button>' +
            '<button type="button" class="p3-seg-btn" data-close-mode="EXIT_ON_CLOSE">EXIT_ON_CLOSE</button>' +
          '</div>' +
        '</div>' +
        '<div class="p3-swing-stage is-laf-nimbus" data-laf-stage>' +
          '<div class="p3-swing-titlebar">' +
            '<span>GESTION UNIVERSITAIRE — FS Tétouan (JFrame)</span>' +
            '<button type="button" class="p3-swing-x" data-close-click title="Simuler clic sur la croix ×">×</button>' +
          '</div>' +
          '<div class="p3-swing-menubar">' +
            '<div class="p3-menu-wrap"><button type="button" class="p3-menu-btn" data-menu="fichier">Fichier</button>' +
              '<div class="p3-menu-drop" data-drop="fichier" hidden>' +
                '<button type="button" data-mitem="Accueil">Accueil</button>' +
                '<hr><button type="button" data-mitem="Quitter">Quitter</button>' +
              '</div></div>' +
            '<div class="p3-menu-wrap"><button type="button" class="p3-menu-btn" data-menu="gestion">Gestion</button>' +
              '<div class="p3-menu-drop" data-drop="gestion" hidden>' +
                '<button type="button" data-mitem="Départements">Départements</button>' +
                '<button type="button" data-mitem="Professeurs">Professeurs</button>' +
                '<button type="button" data-mitem="Étudiants">Étudiants</button>' +
              '</div></div>' +
            '<div class="p3-menu-wrap"><button type="button" class="p3-menu-btn" data-menu="aide">Aide</button>' +
              '<div class="p3-menu-drop" data-drop="aide" hidden>' +
                '<button type="button" data-mitem="À propos">À propos</button>' +
              '</div></div>' +
          '</div>' +
          '<div class="p3-swing-content">' +
            '<div class="p3-swing-card">' +
              '<strong data-frame-view>ContentPane · Bienvenue</strong>' +
              '<p data-laf-note>' + esc(LAFS.nimbus.note) + '</p>' +
              '<div class="p3-btn-row">' +
                '<button type="button" class="p3-swing-btn" data-mitem="Professeurs">Ouvrir GestionProfesseur</button>' +
                '<button type="button" class="p3-swing-btn" data-reopen hidden>Rouvrir la JFrame</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>',
      initialCode: 'UIManager.setLookAndFeel("javax.swing.plaf.nimbus.NimbusLookAndFeel"); // AVANT new JFrame()'
    });

    const stage = host.querySelector('[data-laf-stage]');
    const viewLbl = host.querySelector('[data-frame-view]');
    const noteEl = host.querySelector('[data-laf-note]');
    const reopenBtn = host.querySelector('[data-reopen]');
    let closeMode = 'DISPOSE_ON_CLOSE';

    function closeDrops() {
      host.querySelectorAll('[data-drop]').forEach(function (d) { d.hidden = true; });
    }

    host.addEventListener('click', function (e) {
      const lafBtn = e.target.closest('[data-laf]');
      if (lafBtn) {
        const k = lafBtn.dataset.laf;
        trackLab('swing-frame', 'laf:' + k);
        host.querySelectorAll('[data-laf]').forEach(function (b) { b.classList.toggle('is-active', b === lafBtn); });
        stage.className = 'p3-swing-stage is-laf-' + k;
        noteEl.textContent = LAFS[k].note;
        ui.setCode(k === 'system'
          ? 'UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());'
          : 'UIManager.setLookAndFeel("' + LAFS[k].cls + '");');
        return;
      }

      const cmBtn = e.target.closest('[data-close-mode]');
      if (cmBtn) {
        closeMode = cmBtn.dataset.closeMode;
        trackLab('swing-frame', closeMode);
        host.querySelectorAll('[data-close-mode]').forEach(function (b) { b.classList.toggle('is-active', b === cmBtn); });
        ui.setCode('setDefaultCloseOperation(JFrame.' + closeMode + ');');
        return;
      }

      const mBtn = e.target.closest('[data-menu]');
      if (mBtn) {
        const drop = host.querySelector('[data-drop="' + mBtn.dataset.menu + '"]');
        const wasOpen = drop && !drop.hidden;
        closeDrops();
        if (drop) drop.hidden = wasOpen;
        return;
      }

      const item = e.target.closest('[data-mitem]');
      if (item) {
        const name = item.dataset.mitem;
        closeDrops();
        stage.classList.remove('is-closed');
        reopenBtn.hidden = true;
        viewLbl.textContent = 'JMenuItem cliqué · ' + name;
        ui.setCode('menuItem.addActionListener(e -> ouvrirEcran("' + name + '"));');
        return;
      }

      if (e.target.closest('[data-close-click]')) {
        closeDrops();
        stage.classList.add('is-closed');
        reopenBtn.hidden = false;
        if (closeMode === 'EXIT_ON_CLOSE') {
          viewLbl.textContent = 'JVM arrêtée (EXIT_ON_CLOSE)';
          noteEl.textContent = 'Attention : si c’était une fenêtre secondaire (GestionProfesseur), toute l’application vient de se fermer.';
        } else {
          viewLbl.textContent = 'Sous-fenêtre libérée (DISPOSE_ON_CLOSE)';
          noteEl.textContent = 'Seule cette fenêtre est fermée ; FenetrePrincipale reste ouverte.';
        }
        ui.setCode('frame.setDefaultCloseOperation(JFrame.' + closeMode + ');');
        return;
      }

      if (e.target.closest('[data-reopen]')) {
        stage.classList.remove('is-closed');
        reopenBtn.hidden = true;
        viewLbl.textContent = 'ContentPane · Bienvenue';
        ui.setCode('frame.setVisible(true);');
        return;
      }

      closeDrops();
    });
  }

  /* ========================================================================
     LAB 4 (CH8): Bac à Sable Interactif des Layout Managers Swing
     ======================================================================== */
  function mountSwingLayouts(host) {
    const ui = labShell(host, {
      tag: 'CH8 · Layouts',
      body:
        '<div class="p3-controls-bar">' +
          '<div class="p3-seg" role="group" aria-label="Layout Manager">' +
            '<button type="button" class="p3-seg-btn is-active" data-ly="border">BorderLayout</button>' +
            '<button type="button" class="p3-seg-btn" data-ly="grid">GridLayout</button>' +
            '<button type="button" class="p3-seg-btn" data-ly="flow">FlowLayout</button>' +
            '<button type="button" class="p3-seg-btn" data-ly="box">BoxLayout</button>' +
            '<button type="button" class="p3-seg-btn" data-ly="null">null (setBounds)</button>' +
          '</div>' +
          '<label class="p3-slider-inline"><span>Largeur fenêtre</span><input type="range" min="45" max="100" value="100" data-ly-width><span class="p3-mono-muted" data-ly-wval>100%</span></label>' +
        '</div>' +
        '<div class="p3-ly-subcontrols" data-ly-sub></div>' +
        '<div class="p3-ly-viewport"><div class="p3-ly-canvas" data-ly-canvas></div></div>' +
        '<p class="p3-ly-caption" data-ly-cap></p>',
      initialCode: 'frame.setLayout(new BorderLayout(8, 8)); frame.add(form, BorderLayout.NORTH); frame.add(table, BorderLayout.CENTER);'
    });

    const canvas = host.querySelector('[data-ly-canvas]');
    const subEl = host.querySelector('[data-ly-sub]');
    const capEl = host.querySelector('[data-ly-cap]');
    const widthIn = host.querySelector('[data-ly-width]');
    const wValEl = host.querySelector('[data-ly-wval]');
    let mode = 'border';
    let gridCols = 2;
    let borderTrap = false;

    function render() {
      canvas.style.width = widthIn.value + '%';
      wValEl.textContent = widthIn.value + '%';
      canvas.className = 'p3-ly-canvas is-mode-' + mode;

      if (mode === 'border') {
        subEl.innerHTML =
          '<label class="p3-check"><input type="checkbox" data-ly-trap' + (borderTrap ? ' checked' : '') + '>' +
          '<span>Tester le piège : ajouter 2 boutons directement dans <code>BorderLayout.SOUTH</code> sans <code>JPanel</code></span></label>';
        const southHtml = borderTrap
          ? '<div class="p3-ly-cell is-err">SOUTH : Supprimer (écrase « Ajouter » !)</div>'
          : '<div class="p3-ly-cell is-south">SOUTH (JPanel + FlowLayout) : [Ajouter] [Modifier] [Supprimer]</div>';
        canvas.innerHTML =
          '<div class="p3-ly-cell is-north">NORTH — Formulaire</div>' +
          '<div class="p3-ly-mid">' +
            '<div class="p3-ly-cell is-west">WEST</div>' +
            '<div class="p3-ly-cell is-center">CENTER — JScrollPane(JTable)</div>' +
            '<div class="p3-ly-cell is-east">EAST</div>' +
          '</div>' +
          southHtml;
        capEl.textContent = borderTrap
          ? 'Piège reproduit : BorderLayout n’accepte qu’un seul composant par zone. Le 2e bouton a remplacé le 1er.'
          : 'Défaut de JFrame : 5 zones fixes. Pour placer plusieurs boutons dans SOUTH, on les regroupe dans un JPanel.';
        ui.setCode(borderTrap
          ? 'frame.add(btnAjouter, BorderLayout.SOUTH); frame.add(btnSupprimer, BorderLayout.SOUTH); // écrase btnAjouter !'
          : 'JPanel p = new JPanel(new FlowLayout()); p.add(btnAjouter); p.add(btnSupprimer); frame.add(p, BorderLayout.SOUTH);');
      } else if (mode === 'grid') {
        subEl.innerHTML =
          '<label class="p3-slider-inline"><span>Colonnes (cols)</span><input type="range" min="1" max="4" value="' + gridCols + '" data-ly-cols><span class="p3-mono-muted">' + gridCols + ' col.</span></label>';
        canvas.style.gridTemplateColumns = 'repeat(' + gridCols + ', minmax(0, 1fr))';
        const labels = ['Nom :', '[JTextField]', 'Prénom :', '[JTextField]', 'Email :', '[JTextField]', 'Département :', '[JComboBox]'];
        canvas.innerHTML = labels.map(function (l, i) {
          return '<div class="p3-ly-cell' + (i % 2 === 1 ? ' is-accent' : '') + '">' + esc(l) + '</div>';
        }).join('');
        capEl.textContent = 'Toutes les cellules ont exactement la même largeur et la même hauteur. Idéal pour un formulaire (n lignes × 2 colonnes).';
        ui.setCode('JPanel form = new JPanel(new GridLayout(' + Math.ceil(8 / gridCols) + ', ' + gridCols + ', 8, 8));');
      } else if (mode === 'flow') {
        subEl.innerHTML = '<span class="p3-mono-muted">Défaut de JPanel : réduisez la largeur ci-dessus pour observer le retour automatique à la ligne.</span>';
        canvas.style.gridTemplateColumns = '';
        canvas.innerHTML = ['Ajouter', 'Modifier', 'Supprimer', 'Vider', 'Exporter Excel', 'Actualiser'].map(function (b, i) {
          return '<div class="p3-ly-pill' + (i === 0 ? ' is-accent' : '') + '">' + esc(b) + '</div>';
        }).join('');
        capEl.textContent = 'Aligne les composants côte à côte à leur taille naturelle, puis passe à la ligne suivante dès que la largeur ne suffit plus.';
        ui.setCode('JPanel barre = new JPanel(new FlowLayout(FlowLayout.CENTER, 8, 8));');
      } else if (mode === 'box') {
        subEl.innerHTML = '<span class="p3-mono-muted">Empilement vertical strict (Y_AXIS) — utilisé pour l’écran d’accueil Gestion Universitaire.</span>';
        canvas.style.gridTemplateColumns = '';
        canvas.innerHTML = ['1. Logo FST Tétouan (JLabel + ImageIcon)', '2. Titre : Bienvenue', '3. Sous-titre : Licence IIDL'].map(function (item) {
          return '<div class="p3-ly-cell">' + esc(item) + '</div>';
        }).join('');
        capEl.textContent = 'Empile les composants sur un seul axe (Y_AXIS vertical ou X_AXIS horizontal) sans jamais passer sur une deuxième colonne.';
        ui.setCode('panel.setLayout(new BoxLayout(panel, BoxLayout.Y_AXIS));');
      } else {
        subEl.innerHTML = '<span class="p3-mono-muted">Réduisez la largeur ci-dessus : les coordonnées fixes en pixels finissent coupées.</span>';
        canvas.style.gridTemplateColumns = '';
        canvas.innerHTML =
          '<div class="p3-abs-box" style="left:14px;top:14px;width:96px;height:30px">Nom : (14,14)</div>' +
          '<div class="p3-abs-box is-accent" style="left:120px;top:14px;width:190px;height:30px">txtNom (120,14,190,30)</div>' +
          '<div class="p3-abs-box" style="left:14px;top:56px;width:96px;height:30px">Email : (14,56)</div>' +
          '<div class="p3-abs-box is-accent" style="left:120px;top:56px;width:190px;height:30px">txtEmail (120,56,190,30)</div>' +
          '<div class="p3-abs-box is-south" style="left:210px;top:98px;width:100px;height:30px">Valider</div>';
        capEl.textContent = 'setLayout(null) donne un contrôle pixel par pixel via setBounds(x, y, w, h), mais ne s’adapte plus au redimensionnement.';
        ui.setCode('panel.setLayout(null); txtNom.setBounds(120, 14, 190, 30);');
      }
    }

    render();
    widthIn.addEventListener('input', render);
    host.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-ly]');
      if (!btn) return;
      mode = btn.dataset.ly;
      trackLab('swing-layouts', mode);
      host.querySelectorAll('[data-ly]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      render();
    });
    host.addEventListener('input', function (e) {
      if (e.target.matches('[data-ly-cols]')) {
        gridCols = Number(e.target.value) || 2;
        render();
      }
    });
    host.addEventListener('change', function (e) {
      if (e.target.matches('[data-ly-trap]')) {
        borderTrap = e.target.checked;
        render();
      }
    });
  }

  /* ========================================================================
     LAB 5 (CH8): Atelier Composants Swing (StoreDB / TD5) & JOptionPane
     ======================================================================== */
  function mountSwingControls(host) {
    const ui = labShell(host, {
      tag: 'CH8 · Composants & Dialogues',
      body:
        '<div class="p3-split">' +
          '<div class="p3-win">' +
            '<div class="p3-win-bar"><span>Ajout Produit — StoreDB (Exam 2026)</span></div>' +
            '<div class="p3-win-body">' +
              '<div class="p3-form-2col">' +
                '<label class="p3-field"><span>Nom (JTextField)</span><input type="text" class="p3-input" data-sc="nom" value="Clavier Mécanique"></label>' +
                '<label class="p3-field"><span>Catégorie (JComboBox)</span><select class="p3-input" data-sc="cat"><option>Informatique</option><option>Réseaux</option><option>Accessoires</option></select></label>' +
                '<label class="p3-field"><span>Prix DH (JSpinner)</span><input type="number" class="p3-input" data-sc="prix" min="10" max="50000" step="50" value="450"></label>' +
                '<label class="p3-field"><span>Promo % (JSlider : <b data-sc-promo-v>20%</b>)</span><input type="range" min="0" max="80" step="5" value="20" data-sc="promo"></label>' +
              '</div>' +
              '<div class="p3-inline-group">' +
                '<span class="p3-inline-lbl">État (ButtonGroup) :</span>' +
                '<label class="p3-check"><input type="radio" name="p3-etat" value="Neuf" checked data-sc="etat"><span>Neuf</span></label>' +
                '<label class="p3-check"><input type="radio" name="p3-etat" value="Reconditionné" data-sc="etat"><span>Reconditionné</span></label>' +
                '<label class="p3-check"><input type="checkbox" checked data-sc="stock"><span>En stock (JCheckBox)</span></label>' +
              '</div>' +
              '<div class="p3-btn-row">' +
                '<button type="button" class="p3-btn is-primary" data-dlg="info">JOptionPane.showMessageDialog</button>' +
                '<button type="button" class="p3-btn" data-dlg="confirm">showConfirmDialog</button>' +
              '</div>' +
              '<div class="p3-inline-dialog" data-sc-dialog hidden></div>' +
            '</div>' +
          '</div>' +
          '<div class="p3-inspector">' +
            '<div class="p3-insp-head"><span>Valeurs lues par Java en temps réel</span></div>' +
            '<div class="p3-kv-list" data-sc-kv></div>' +
          '</div>' +
        '</div>',
      initialCode: 'double prixFinal = ((Number) spPrix.getValue()).doubleValue() * (1 - slPromo.getValue() / 100.0);'
    });

    const kvEl = host.querySelector('[data-sc-kv]');
    const promoLbl = host.querySelector('[data-sc-promo-v]');
    const dlgEl = host.querySelector('[data-sc-dialog]');

    function getState() {
      const nom = host.querySelector('[data-sc="nom"]').value;
      const cat = host.querySelector('[data-sc="cat"]').value;
      const prix = Math.max(0, Number(host.querySelector('[data-sc="prix"]').value) || 0);
      const promo = Number(host.querySelector('[data-sc="promo"]').value) || 0;
      const etatEl = host.querySelector('[data-sc="etat"]:checked');
      const etat = etatEl ? etatEl.value : 'Neuf';
      const stock = host.querySelector('[data-sc="stock"]').checked;
      const finalPrice = (prix * (1 - promo / 100)).toFixed(2);
      return { nom, cat, prix, promo, etat, stock, finalPrice };
    }

    function sync(triggerCode) {
      const s = getState();
      promoLbl.textContent = s.promo + '%';
      kvEl.innerHTML = [
        ['txtNom.getText()', '"' + s.nom + '"'],
        ['cbCat.getSelectedItem()', '"' + s.cat + '"'],
        ['spPrix.getValue()', s.prix + ' DH'],
        ['slPromo.getValue()', s.promo + ' %'],
        ['Prix net calculé', s.finalPrice + ' DH'],
        ['ButtonGroup (JRadioButton)', s.etat],
        ['chkStock.isSelected()', String(s.stock)]
      ].map(function (row) {
        return '<div class="p3-kv-row"><code>' + esc(row[0]) + '</code><strong>' + esc(row[1]) + '</strong></div>';
      }).join('');
      if (triggerCode) ui.setCode(triggerCode);
    }

    sync();
    host.addEventListener('input', function (e) {
      const k = e.target.dataset && e.target.dataset.sc;
      if (!k) return;
      trackLab('swing-controls', k);
      const map = {
        nom: 'String nom = txtNom.getText().trim();',
        prix: 'double prix = ((Number) spPrix.getValue()).doubleValue();',
        promo: 'int promo = slPromo.getValue(); // ChangeListener déclenché'
      };
      sync(map[k]);
    });
    host.addEventListener('change', function (e) {
      const k = e.target.dataset && e.target.dataset.sc;
      if (!k) return;
      trackLab('swing-controls', k);
      const map = {
        cat: 'String cat = (String) cbCategorie.getSelectedItem();',
        etat: 'String etat = rbNeuf.isSelected() ? "Neuf" : "Reconditionné"; // ButtonGroup',
        stock: 'boolean enStock = chkStock.isSelected();'
      };
      sync(map[k]);
    });
    host.addEventListener('click', function (e) {
      const dBtn = e.target.closest('[data-dlg]');
      if (dBtn) {
        const s = getState();
        trackLab('swing-controls', 'dlg:' + dBtn.dataset.dlg);
        dlgEl.hidden = false;
        if (dBtn.dataset.dlg === 'info') {
          dlgEl.innerHTML =
            '<strong>Information</strong><p>Produit « ' + esc(s.nom || 'Sans nom') + ' » enregistré au prix net de ' + esc(s.finalPrice) + ' DH.</p>' +
            '<button type="button" class="p3-btn is-primary" data-dlg-close>OK</button>';
          ui.setCode('JOptionPane.showMessageDialog(this, "Produit ajouté : " + nom, "Info", JOptionPane.INFORMATION_MESSAGE);');
        } else {
          dlgEl.innerHTML =
            '<strong>Confirmation</strong><p>Confirmer l’ajout de « ' + esc(s.nom || 'Sans nom') + ' » dans StoreDB ?</p>' +
            '<div class="p3-btn-row"><button type="button" class="p3-btn is-primary" data-dlg-ans="YES_OPTION">Oui (0)</button><button type="button" class="p3-btn" data-dlg-ans="NO_OPTION">Non (1)</button></div>';
          ui.setCode('int rep = JOptionPane.showConfirmDialog(this, "Confirmer ?", "Confirmation", JOptionPane.YES_NO_OPTION);');
        }
        return;
      }
      const ans = e.target.closest('[data-dlg-ans]');
      if (ans) {
        dlgEl.hidden = true;
        ui.setCode('if (rep == JOptionPane.' + ans.dataset.dlgAns + ') { /* choix utilisateur */ }');
        return;
      }
      if (e.target.closest('[data-dlg-close]')) {
        dlgEl.hidden = true;
      }
    });
  }

  /* ========================================================================
     LAB 6 (CH8): Atelier JTable + DefaultTableModel + RowFilter + Export TSV
     ======================================================================== */
  function mountSwingJTable(host) {
    let rows = [
      { id: 1, nom: 'Abdoun', prenom: 'Otman', dep: 'Informatique' },
      { id: 2, nom: 'El Idrissi', prenom: 'Sara', dep: 'Mathématiques' },
      { id: 3, nom: 'Benali', prenom: 'Karim', dep: 'Informatique' },
      { id: 4, nom: 'Tazi', prenom: 'Nadia', dep: 'Physique' }
    ];
    let nextId = 5;
    let selectedId = null;

    const ui = labShell(host, {
      tag: 'CH8 · JTable CRUD',
      body:
        '<div class="p3-jtable-top">' +
          '<input type="text" class="p3-input" data-jt-nom placeholder="Nom (ex. Mansouri)">' +
          '<input type="text" class="p3-input" data-jt-prenom placeholder="Prénom">' +
          '<select class="p3-input" data-jt-dep><option>Informatique</option><option>Mathématiques</option><option>Physique</option></select>' +
          '<div class="p3-btn-row">' +
            '<button type="button" class="p3-btn is-primary" data-jt-act="add">Ajouter</button>' +
            '<button type="button" class="p3-btn" data-jt-act="upd">Modifier</button>' +
            '<button type="button" class="p3-btn is-danger" data-jt-act="del">Supprimer</button>' +
            '<button type="button" class="p3-btn" data-jt-act="tsv">Export TSV</button>' +
          '</div>' +
        '</div>' +
        '<div class="p3-jtable-search">' +
          '<input type="search" class="p3-input" data-jt-filter placeholder="Filtrer en direct (RowFilter.regexFilter)…">' +
          '<span class="p3-mono-muted" data-jt-count>4 / 4 lignes</span>' +
        '</div>' +
        '<div class="p3-table-wrap"><table class="p3-table">' +
          '<thead><tr><th>ID</th><th>Nom</th><th>Prénom</th><th>Département</th></tr></thead>' +
          '<tbody data-jt-body></tbody>' +
        '</table></div>' +
        '<pre class="p3-tsv-box" data-jt-tsv hidden></pre>',
      initialCode: 'DefaultTableModel model = new DefaultTableModel(cols, 0); JTable table = new JTable(model);'
    });

    const nomIn = host.querySelector('[data-jt-nom]');
    const preIn = host.querySelector('[data-jt-prenom]');
    const depIn = host.querySelector('[data-jt-dep]');
    const fltIn = host.querySelector('[data-jt-filter]');
    const tbody = host.querySelector('[data-jt-body]');
    const countEl = host.querySelector('[data-jt-count]');
    const tsvEl = host.querySelector('[data-jt-tsv]');

    function render() {
      const q = fltIn.value.trim().toLowerCase();
      const visible = rows.filter(function (r) {
        if (!q) return true;
        return (r.nom + ' ' + r.prenom + ' ' + r.dep + ' ' + r.id).toLowerCase().indexOf(q) !== -1;
      });
      countEl.textContent = visible.length + ' / ' + rows.length + ' lignes';
      tbody.innerHTML = visible.length ? visible.map(function (r) {
        return '<tr class="' + (r.id === selectedId ? 'is-selected' : '') + '" data-row-id="' + r.id + '">' +
          '<td class="p3-mono-muted">' + r.id + '</td><td>' + esc(r.nom) + '</td><td>' + esc(r.prenom) + '</td><td>' + esc(r.dep) + '</td></tr>';
      }).join('') : '<tr><td colspan="4" class="p3-empty-td">Aucune ligne ne correspond au RowFilter.</td></tr>';
    }

    render();
    fltIn.addEventListener('input', function () {
      trackLab('swing-jtable', 'filter');
      render();
      ui.setCode('sorter.setRowFilter(RowFilter.regexFilter("(?i)" + Pattern.quote("' + fltIn.value + '")));');
    });

    host.addEventListener('click', function (e) {
      const tr = e.target.closest('[data-row-id]');
      if (tr) {
        selectedId = Number(tr.dataset.rowId);
        const r = rows.find(function (x) { return x.id === selectedId; });
        if (r) {
          nomIn.value = r.nom;
          preIn.value = r.prenom;
          depIn.value = r.dep;
          ui.setCode('int row = table.convertRowIndexToModel(table.getSelectedRow()); // id=' + r.id + ', nom="' + r.nom + '"');
        }
        render();
        return;
      }

      const btn = e.target.closest('[data-jt-act]');
      if (!btn) return;
      const act = btn.dataset.jtAct;
      trackLab('swing-jtable', act);
      tsvEl.hidden = true;

      if (act === 'add') {
        const n = nomIn.value.trim();
        const p = preIn.value.trim();
        if (!n || !p) {
          ui.setCode('// Validation : renseignez Nom et Prénom avant model.addRow(...)');
          return;
        }
        const rec = { id: nextId++, nom: n, prenom: p, dep: depIn.value };
        rows.push(rec);
        selectedId = rec.id;
        nomIn.value = ''; preIn.value = '';
        render();
        ui.setCode('model.addRow(new Object[]{' + rec.id + ', "' + rec.nom + '", "' + rec.prenom + '", "' + rec.dep + '"});');
      } else if (act === 'upd') {
        const r = rows.find(function (x) { return x.id === selectedId; });
        if (!r) { ui.setCode('// Cliquez d\'abord sur une ligne du JTable pour la modifier'); return; }
        r.nom = nomIn.value.trim() || r.nom;
        r.prenom = preIn.value.trim() || r.prenom;
        r.dep = depIn.value;
        render();
        ui.setCode('model.setValueAt("' + r.nom + '", modelRow, 1); // + UPDATE professeur WHERE id=' + r.id);
      } else if (act === 'del') {
        if (selectedId == null) { ui.setCode('// Sélectionnez une ligne avant model.removeRow(modelRow)'); return; }
        const delId = selectedId;
        rows = rows.filter(function (x) { return x.id !== delId; });
        selectedId = null;
        nomIn.value = ''; preIn.value = '';
        render();
        ui.setCode('model.removeRow(modelRow); // + DELETE FROM professeur WHERE id=' + delId);
      } else if (act === 'tsv') {
        const lines = ['ID\tNom\tPrénom\tDépartement'].concat(rows.map(function (r) {
          return [r.id, r.nom, r.prenom, r.dep].join('\t');
        }));
        tsvEl.textContent = lines.join('\n');
        tsvEl.hidden = false;
        ui.setCode('FileWriter fw = new FileWriter("professeurs.xls"); // colonnes séparées par \\t (TSV)');
      }
    });
  }

  /* ========================================================================
     LAB 7 (CH9): Simulateur Pas-à-Pas du Flux MVC + Service + DAO + MySQL
     ======================================================================== */
  function mountMvcDaoStepper(host) {
    const ui = labShell(host, {
      tag: 'CH9 · Flux 5 étapes',
      body:
        '<div class="p3-jtable-top">' +
          '<input type="text" class="p3-input" data-mvc-nom value="Abdoun" placeholder="Nom">' +
          '<input type="text" class="p3-input" data-mvc-email value="o.abdoun@uae.ac.ma" placeholder="Email (essayez sans @)">' +
          '<div class="p3-btn-row">' +
            '<button type="button" class="p3-btn is-primary" data-mvc-step>Étape suivante</button>' +
            '<button type="button" class="p3-btn" data-mvc-auto>Lancer tout</button>' +
            '<button type="button" class="p3-btn" data-mvc-bad>Tester email invalide</button>' +
            '<button type="button" class="p3-btn" data-mvc-reset>Réinitialiser</button>' +
          '</div>' +
        '</div>' +
        '<div class="p3-pipeline" data-mvc-pipe>' +
          '<div class="p3-pipe-node" data-step="1"><strong>1. Vue</strong><span>GestionProfesseur</span></div>' +
          '<div class="p3-pipe-node" data-step="2"><strong>2. Contrôleur</strong><span>ProfesseurController</span></div>' +
          '<div class="p3-pipe-node" data-step="3"><strong>3. Service</strong><span>Règles métier</span></div>' +
          '<div class="p3-pipe-node" data-step="4"><strong>4. DAO</strong><span>ProfesseurDAO</span></div>' +
          '<div class="p3-pipe-node" data-step="5"><strong>5. MySQL</strong><span>DBFSTetouan</span></div>' +
        '</div>' +
        '<div class="p3-step-detail" data-mvc-detail>Cliquez sur « Étape suivante » pour suivre une donnée de la fenêtre Swing jusqu’à MySQL puis retour à l’écran.</div>',
      initialCode: '// Prêt : cliquez sur « Étape suivante » pour tracer le flux MVC -> Service -> DAO -> MySQL'
    });

    const nomIn = host.querySelector('[data-mvc-nom]');
    const emailIn = host.querySelector('[data-mvc-email]');
    const detailEl = host.querySelector('[data-mvc-detail]');
    let step = 0;
    let timer = null;

    function applyStep(n) {
      step = n;
      const nom = nomIn.value.trim() || 'Inconnu';
      const email = emailIn.value.trim();
      const valid = Boolean(nom && email.indexOf('@') > 0 && email.indexOf(' ') === -1);

      host.querySelectorAll('[data-step]').forEach(function (el) {
        const idx = Number(el.dataset.step);
        el.classList.remove('is-active', 'is-done', 'is-err');
        if (n === 0) return;
        if (!valid && n >= 2 && idx === 2) { el.classList.add('is-err'); return; }
        if (idx < n) el.classList.add('is-done');
        else if (idx === n) el.classList.add('is-active');
      });

      if (n === 0) {
        detailEl.textContent = 'Prêt. Modifiez le nom ou l’email puis avancez étape par étape.';
        ui.setCode('// Flux réinitialisé');
        return;
      }
      if (n === 1) {
        detailEl.textContent = 'Étape 1 (Vue) : l’utilisateur clique sur « Ajouter ». La Vue lit txtNom ("' + nom + '") et txtEmail ("' + email + '") et délègue au Contrôleur. Aucune requête SQL ici.';
        ui.setCode('btnAjouter.addActionListener(e -> controller.ajouter(txtNom.getText(), txtEmail.getText()));');
      } else if (n === 2) {
        if (!valid) {
          clearInterval(timer);
          detailEl.textContent = 'Étape 2 (Contrôleur — ARRÊT) : email "' + email + '" invalide (doit contenir @ sans espace). Le Contrôleur renvoie une erreur à la Vue sans jamais déranger le DAO ni MySQL.';
          ui.setCode('if (!email.contains("@")) { vue.afficherErreur("Email invalide"); return; }');
          return;
        }
        detailEl.textContent = 'Étape 2 (Contrôleur) : champs valides. Le Contrôleur construit l’objet Modèle Professeur et l’envoie au Service.';
        ui.setCode('Professeur p = new Professeur(0, "' + nom + '", "' + email + '"); service.enregistrer(p);');
      } else if (n === 3) {
        detailEl.textContent = 'Étape 3 (Service) : applique les règles métier (unicité de l’email, cohérence département, transaction ACID si multi-tables), puis appelle le DAO.';
        ui.setCode('if (dao.existeEmail(p.getEmail())) throw new IllegalStateException("Doublon"); dao.ajouter(p);');
      } else if (n === 4) {
        detailEl.textContent = 'Étape 4 (DAO) : seule couche autorisée à parler SQL. Prépare un PreparedStatement avec paramètres ? via Connexion.getConnexion().';
        ui.setCode('PreparedStatement ps = con.prepareStatement("INSERT INTO professeur(nom, email) VALUES (?, ?)");');
      } else if (n === 5) {
        clearInterval(timer);
        detailEl.textContent = 'Étape 5 (MySQL → retour Vue) : DBFSTetouan insère la ligne, le DAO renvoie true, et le Contrôleur demande à la Vue de recharger la JTable.';
        ui.setCode('if (ok) { vue.remplirTable(dao.afficher()); vue.viderFormulaire(); }');
      }
    }

    host.addEventListener('click', function (e) {
      if (e.target.closest('[data-mvc-step]')) {
        clearInterval(timer);
        trackLab('mvc-dao-stepper', 'step');
        const next = step >= 5 ? 1 : (step + 1);
        applyStep(next);
      } else if (e.target.closest('[data-mvc-auto]')) {
        clearInterval(timer);
        trackLab('mvc-dao-stepper', 'auto');
        let cur = 1;
        applyStep(cur);
        timer = setInterval(function () {
          cur++;
          if (cur > 5) { clearInterval(timer); return; }
          applyStep(cur);
        }, 900);
      } else if (e.target.closest('[data-mvc-bad]')) {
        clearInterval(timer);
        trackLab('mvc-dao-stepper', 'bad-email');
        emailIn.value = 'email invalide';
        applyStep(2);
      } else if (e.target.closest('[data-mvc-reset]')) {
        clearInterval(timer);
        nomIn.value = 'Abdoun';
        emailIn.value = 'o.abdoun@uae.ac.ma';
        applyStep(0);
      }
    });
  }

  /* ========================================================================
     LAB 8 (CH9): Injection SQL vs PreparedStatement & 3 Profils (TD5)
     ======================================================================== */
  function mountSqlInjectionLab(host) {
    const ROLES = {
      admin: { label: 'Administrateur', perms: ['Départements (CRUD)', 'Professeurs (CRUD)', 'Filières & Modules (CRUD)', 'Étudiants & Notes (CRUD)', 'Journal Connect'] },
      prof: { label: 'Professeur', perms: ['Consulter ses modules', 'Consulter ses étudiants', 'Saisir / Modifier les Notes (CRUD)', 'Départements (bloqué)', 'Supprimer comptes (bloqué)'] },
      etud: { label: 'Étudiant', perms: ['Consulter son profil', 'Consulter ses notes & moyenne', 'Saisir une note (bloqué)', 'Gérer professeurs (bloqué)', 'Exporter base (bloqué)'] }
    };

    const ui = labShell(host, {
      tag: 'CH9 · Sécurité & Profils',
      body:
        '<div class="p3-controls-bar">' +
          '<div class="p3-seg" role="group" aria-label="Mode SQL">' +
            '<button type="button" class="p3-seg-btn is-active" data-sqli-mode="vulnerable">Statement (vulnérable)</button>' +
            '<button type="button" class="p3-seg-btn" data-sqli-mode="safe">PreparedStatement (sécurisé)</button>' +
          '</div>' +
          '<div class="p3-btn-row">' +
            '<button type="button" class="p3-btn" data-sqli-preset="attack">Payload : \' OR \'1\'=\'1\' --</button>' +
            '<button type="button" class="p3-btn" data-sqli-preset="normal">Login normal</button>' +
          '</div>' +
        '</div>' +
        '<div class="p3-split">' +
          '<div class="p3-win">' +
            '<div class="p3-win-bar"><span>Requête SQL envoyée à MySQL</span><span class="p3-edt-pill" data-sqli-verdict>—</span></div>' +
            '<div class="p3-win-body">' +
              '<label class="p3-field"><span>Champ login saisi par l’utilisateur</span><input type="text" class="p3-input" data-sqli-login value="\' OR \'1\'=\'1\' -- "></label>' +
              '<div class="p3-sql-preview" data-sqli-sql></div>' +
              '<p class="p3-mini-status" data-sqli-exp></p>' +
            '</div>' +
          '</div>' +
          '<div class="p3-inspector">' +
            '<div class="p3-insp-head"><span>Matrice des 3 profils (TD5)</span></div>' +
            '<div class="p3-seg p3-seg-3" role="group" aria-label="Profil">' +
              '<button type="button" class="p3-seg-btn is-active" data-role="admin">Admin</button>' +
              '<button type="button" class="p3-seg-btn" data-role="prof">Professeur</button>' +
              '<button type="button" class="p3-seg-btn" data-role="etud">Étudiant</button>' +
            '</div>' +
            '<div class="p3-role-list" data-role-list></div>' +
          '</div>' +
        '</div>',
      initialCode: 'PreparedStatement ps = con.prepareStatement("SELECT * FROM users WHERE login = ?"); ps.setString(1, login);'
    });

    const loginIn = host.querySelector('[data-sqli-login]');
    const sqlEl = host.querySelector('[data-sqli-sql]');
    const expEl = host.querySelector('[data-sqli-exp]');
    const verdictEl = host.querySelector('[data-sqli-verdict]');
    const roleListEl = host.querySelector('[data-role-list]');
    let mode = 'vulnerable';

    function renderSql() {
      const val = loginIn.value;
      const hasInject = /('|\sOR\s|--|;|\/\*)/i.test(val);
      if (mode === 'vulnerable') {
        sqlEl.innerHTML = 'SELECT * FROM users WHERE login = \'<mark class="p3-sql-bad">' + esc(val) + '</mark>\' AND pwd = \'***\'';
        if (hasInject) {
          verdictEl.textContent = 'Intrusion réussie';
          verdictEl.className = 'p3-edt-pill is-err';
          expEl.textContent = 'Danger : les apostrophes de la saisie ont cassé la chaîne SQL. La clause OR \'1\'=\'1\' est toujours vraie et le commentaire -- ignore le mot de passe.';
        } else {
          verdictEl.textContent = 'Vulnérable';
          verdictEl.className = 'p3-edt-pill is-warn';
          expEl.textContent = 'Avec un login normal cela semble marcher, mais la concaténation reste exposée dès qu’un attaquant saisit une apostrophe.';
        }
        ui.setCode('// DANGER : st.executeQuery("SELECT * FROM users WHERE login = \'" + login + "\'");');
      } else {
        sqlEl.innerHTML = 'SELECT * FROM users WHERE login = <mark class="p3-sql-ok">?</mark>  <span class="p3-mono-muted">// param #1 = "' + esc(val) + '" (texte brut)</span>';
        verdictEl.textContent = 'Attaque neutralisée';
        verdictEl.className = 'p3-edt-pill is-ok';
        expEl.textContent = 'MySQL compile la structure SQL AVANT de recevoir la valeur. Même avec \' OR \'1\'=\'1\', le SGBD cherche littéralement un utilisateur nommé « ' + val + ' » puis vérifie le hash BCrypt.';
        ui.setCode('PreparedStatement ps = con.prepareStatement("SELECT password_hash, role FROM users WHERE login = ?"); ps.setString(1, login);');
      }
    }

    function renderRole(rk) {
      const r = ROLES[rk] || ROLES.admin;
      host.querySelectorAll('[data-role]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.role === rk); });
      roleListEl.innerHTML = r.perms.map(function (p) {
        const denied = p.indexOf('(bloqué)') !== -1;
        return '<div class="p3-role-row' + (denied ? ' is-denied' : ' is-allowed') + '"><span>' + esc(p.replace(' (bloqué)', '')) + '</span><span>' + (denied ? 'Masqué' : 'Autorisé') + '</span></div>';
      }).join('');
    }

    renderSql();
    renderRole('admin');
    loginIn.addEventListener('input', renderSql);
    host.addEventListener('click', function (e) {
      const mBtn = e.target.closest('[data-sqli-mode]');
      if (mBtn) {
        mode = mBtn.dataset.sqliMode;
        trackLab('sql-injection-lab', mode);
        host.querySelectorAll('[data-sqli-mode]').forEach(function (b) { b.classList.toggle('is-active', b === mBtn); });
        renderSql();
        return;
      }
      const pBtn = e.target.closest('[data-sqli-preset]');
      if (pBtn) {
        loginIn.value = pBtn.dataset.sqliPreset === 'attack' ? "' OR '1'='1' -- " : 'o.abdoun@uae.ac.ma';
        renderSql();
        return;
      }
      const rBtn = e.target.closest('[data-role]');
      if (rBtn) {
        trackLab('sql-injection-lab', 'role:' + rBtn.dataset.role);
        renderRole(rBtn.dataset.role);
      }
    });
  }

  /* ========================================================================
     LAB 9 (CH10): Inspecteur Stage · Scene · Scene Graph & Cycle de Vie
     ======================================================================== */
  function mountJavaFxSceneGraph(host) {
    const NODES = {
      stage: { cls: 'javafx.stage.Stage', role: 'La fenêtre système (équivalent JFrame). Possède un titre, une taille et affiche une Scene à la fois.', code: 'primaryStage.setTitle("GESTION UNIVERSITAIRE"); primaryStage.setScene(scene); primaryStage.show();' },
      scene: { cls: 'javafx.scene.Scene', role: 'Le décor actif dans le Stage. Contient un seul nœud racine (root) et les feuilles CSS.', code: 'Scene scene = new Scene(root, 900, 680); scene.getStylesheets().add("/css/app.css");' },
      root: { cls: 'BorderPane (Parent)', role: 'Racine du Scene Graph : découpe la scène en top, center, bottom, left, right.', code: 'BorderPane root = new BorderPane(); root.setTop(header); root.setCenter(grid);' },
      top: { cls: 'VBox (top)', role: 'Empile verticalement le titre et le sous-titre en haut de la fenêtre.', code: 'VBox header = new VBox(6, new Label("FST Tétouan"), new Label("Connexion"));' },
      center: { cls: 'GridPane (center)', role: 'Grille de formulaire contenant TextField, PasswordField et Button.', code: 'GridPane grid = new GridPane(); grid.add(txtLogin, 1, 0); grid.add(btnConnect, 1, 2);' },
      btn: { cls: 'Button (#btnConnect)', role: 'Nœud feuille (Control) qui déclenche un EventHandler<ActionEvent> au clic.', code: 'btnConnect.setOnAction(e -> handleLogin()); // ou onAction="#handleLogin" en FXML' }
    };
    const LIFE = [
      { id: 'main', label: '1. main()', note: 'Appelle Application.launch(args) — ne jamais instancier la classe à la main.' },
      { id: 'init', label: '2. init()', note: 'Initialisation légère hors thread UI (config, paramètres CLI).' },
      { id: 'start', label: '3. start(Stage)', note: 'Exécuté sur le JavaFX Application Thread : construit Scene Graph + primaryStage.show().' },
      { id: 'stop', label: '4. stop()', note: 'Appelé à la fermeture de la dernière fenêtre pour libérer les ressources (BD, threads).' }
    ];

    const ui = labShell(host, {
      tag: 'CH10 · Scene Graph',
      body:
        '<div class="p3-life-bar" role="group" aria-label="Cycle de vie Application">' +
          LIFE.map(function (st, i) {
            return '<button type="button" class="p3-life-step' + (i === 2 ? ' is-active' : '') + '" data-fx-life="' + i + '">' + esc(st.label) + '</button>';
          }).join('') +
        '</div>' +
        '<p class="p3-mini-status" data-fx-life-note>' + esc(LIFE[2].note) + '</p>' +
        '<div class="p3-split">' +
          '<div class="p3-tree-panel">' +
            '<div class="p3-insp-head"><span>Arbre Scene Graph (cliquer un nœud)</span></div>' +
            '<button type="button" class="p3-tree-node is-d0 is-active" data-fx-node="stage">Stage · fenêtre principale</button>' +
            '<button type="button" class="p3-tree-node is-d1" data-fx-node="scene">Scene (900 × 680 + CSS)</button>' +
            '<button type="button" class="p3-tree-node is-d2" data-fx-node="root">BorderPane (root)</button>' +
            '<button type="button" class="p3-tree-node is-d3" data-fx-node="top">top → VBox (En-tête)</button>' +
            '<button type="button" class="p3-tree-node is-d3" data-fx-node="center">center → GridPane (Formulaire)</button>' +
            '<button type="button" class="p3-tree-node is-d4" data-fx-node="btn">Button ("Se connecter")</button>' +
          '</div>' +
          '<div class="p3-fx-preview is-hl-stage" data-fx-preview>' +
            '<div class="p3-fx-stage" data-fx-node="stage">' +
              '<div class="p3-fx-bar">Stage · GESTION UNIVERSITAIRE</div>' +
              '<div class="p3-fx-scene" data-fx-node="scene">' +
                '<div class="p3-fx-root" data-fx-node="root">' +
                  '<div class="p3-fx-top" data-fx-node="top">VBox · Faculté des Sciences — Tétouan</div>' +
                  '<div class="p3-fx-center" data-fx-node="center">' +
                    '<span>GridPane · Login / Mot de passe</span>' +
                    '<button type="button" class="p3-btn is-primary" data-fx-node="btn">Se connecter</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="p3-fx-info" data-fx-info></div>' +
          '</div>' +
        '</div>',
      initialCode: NODES.stage.code
    });

    const preview = host.querySelector('[data-fx-preview]');
    const infoEl = host.querySelector('[data-fx-info]');
    const lifeNoteEl = host.querySelector('[data-fx-life-note]');

    function selectNode(key) {
      const n = NODES[key] || NODES.stage;
      host.querySelectorAll('.p3-tree-node').forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.fxNode === key);
      });
      preview.className = 'p3-fx-preview is-hl-' + key;
      infoEl.innerHTML = '<strong>' + esc(n.cls) + '</strong><span>' + esc(n.role) + '</span>';
      ui.setCode(n.code);
    }

    selectNode('stage');
    host.addEventListener('click', function (e) {
      const lBtn = e.target.closest('[data-fx-life]');
      if (lBtn) {
        const idx = Number(lBtn.dataset.fxLife) || 0;
        trackLab('javafx-scenegraph', 'life:' + LIFE[idx].id);
        host.querySelectorAll('[data-fx-life]').forEach(function (b, i) { b.classList.toggle('is-active', i === idx); });
        lifeNoteEl.textContent = LIFE[idx].note;
        return;
      }
      const nBtn = e.target.closest('[data-fx-node]');
      if (nBtn) {
        e.stopPropagation();
        trackLab('javafx-scenegraph', 'node:' + nBtn.dataset.fxNode);
        selectNode(nBtn.dataset.fxNode);
      }
    });
  }

  /* ========================================================================
     LAB 10 (CH10): Atelier Live Properties & Bindings JavaFX
     ======================================================================== */
  function mountJavaFxBinding(host) {
    const ui = labShell(host, {
      tag: 'CH10 · Properties & Bindings',
      body:
        '<div class="p3-split">' +
          '<div class="p3-win">' +
            '<div class="p3-win-bar"><span>Sources observables (Properties)</span></div>' +
            '<div class="p3-win-body">' +
              '<div class="p3-form-2col">' +
                '<label class="p3-field"><span>prix (DoubleProperty)</span><input type="number" class="p3-input" data-bd="prix" value="120" min="0" step="10"></label>' +
                '<label class="p3-field"><span>quantite (IntegerProperty)</span><input type="number" class="p3-input" data-bd="qte" value="3" min="1" max="50"></label>' +
              '</div>' +
              '<label class="p3-field"><span>Champ A — bindBidirectional(Champ B)</span><input type="text" class="p3-input" data-bd="a" value="JavaFX 21"></label>' +
              '<label class="p3-field"><span>Champ B — synchronisé dans les 2 sens</span><input type="text" class="p3-input" data-bd="b" value="JavaFX 21"></label>' +
            '</div>' +
          '</div>' +
          '<div class="p3-inspector">' +
            '<div class="p3-insp-head"><span>Cibles liées automatiquement (0 listener manuel)</span></div>' +
            '<div class="p3-bind-card">' +
              '<span class="p3-mono-muted">DoubleBinding : prix.multiply(quantite)</span>' +
              '<strong class="p3-bind-total" data-bd-total>360.00 DH</strong>' +
            '</div>' +
            '<div class="p3-bind-card">' +
              '<span class="p3-mono-muted">StringBinding : Bindings.concat("Aperçu : ", champA)</span>' +
              '<strong data-bd-preview>Aperçu : JavaFX 21</strong>' +
            '</div>' +
            '<div class="p3-bind-card">' +
              '<span class="p3-mono-muted">BooleanBinding : disableProperty().bind(champA.isEmpty())</span>' +
              '<button type="button" class="p3-btn is-primary" data-bd-submit>Enregistrer (actif si Champ A non vide)</button>' +
            '</div>' +
          '</div>' +
        '</div>',
      initialCode: 'lblTotal.textProperty().bind(prix.multiply(qte).asString("%.2f DH"));'
    });

    const prixIn = host.querySelector('[data-bd="prix"]');
    const qteIn = host.querySelector('[data-bd="qte"]');
    const aIn = host.querySelector('[data-bd="a"]');
    const bIn = host.querySelector('[data-bd="b"]');
    const totalEl = host.querySelector('[data-bd-total]');
    const prevEl = host.querySelector('[data-bd-preview]');
    const subBtn = host.querySelector('[data-bd-submit]');

    function updateCalc(source) {
      const p = Math.max(0, Number(prixIn.value) || 0);
      const q = Math.max(0, Number(qteIn.value) || 0);
      totalEl.textContent = (p * q).toFixed(2) + ' DH';
      if (source === 'a') bIn.value = aIn.value;
      if (source === 'b') aIn.value = bIn.value;
      const txt = aIn.value;
      prevEl.textContent = 'Aperçu : ' + (txt || '(vide)');
      subBtn.disabled = txt.trim().length === 0;
      subBtn.textContent = subBtn.disabled ? 'Désactivé (champA.isEmpty() == true)' : 'Enregistrer (actif)';

      if (source === 'prix' || source === 'qte') {
        ui.setCode('DoubleBinding total = prix.multiply(qte); // ' + p + ' * ' + q + ' = ' + (p * q).toFixed(2) + ' DH');
      } else if (source === 'a' || source === 'b') {
        ui.setCode('champA.textProperty().bindBidirectional(champB.textProperty()); // valeur = "' + txt + '"');
      }
    }

    host.addEventListener('input', function (e) {
      const k = e.target.dataset && e.target.dataset.bd;
      if (!k) return;
      trackLab('javafx-binding', k);
      updateCalc(k);
    });
    updateCalc();
  }

  /* ========================================================================
     Registry & Auto-Mount Hook
     ======================================================================== */
  const REGISTRY = {
    'event-loop': mountEventLoop,
    'gui-compare': mountGuiCompare,
    'swing-frame': mountSwingFrame,
    'swing-layouts': mountSwingLayouts,
    'swing-controls': mountSwingControls,
    'swing-jtable': mountSwingJTable,
    'mvc-dao-stepper': mountMvcDaoStepper,
    'sql-injection-lab': mountSqlInjectionLab,
    'javafx-scenegraph': mountJavaFxSceneGraph,
    'javafx-binding': mountJavaFxBinding
  };

  JA.mountPillar3Labs = function (root) {
    const scope = root || document;
    const hosts = scope.querySelectorAll('.p3-lab-host[data-p3-lab]');
    hosts.forEach(function (host) {
      if (host.dataset.p3Mounted === '1') return;
      const id = host.dataset.p3Lab;
      const fn = REGISTRY[id];
      if (typeof fn !== 'function') return;
      host.dataset.p3Mounted = '1';
      try {
        fn(host);
      } catch (err) {
        host.innerHTML = '<div class="p3-lab-loading">Erreur atelier : ' + esc(err && err.message ? err.message : err) + '</div>';
      }
    });
  };
})(window.JA = window.JA || {});

/* ==========================================================================
   Moteur MySQL du lab : MySQL compilé en WebAssembly, dans un Web Worker.
   Chaque étudiant a son propre serveur MySQL dans son onglet : aucune charge
   ni donnée côté serveur, et un script fou ne peut bloquer que son auteur.
   Même interface que le moteur SQLite : run / reset, plus schema() et stop().
   ========================================================================== */
(function (root) {
  'use strict';

  const BASE = 'vendor/mysql-wasm/0.4.0/';
  const START_TIMEOUT_MS = 180000; // premier téléchargement sur connexion lente
  const QUERY_TIMEOUT_MS = 20000;  // boucle infinie dans une procédure, etc.
  const MAX_FETCH_ROWS = 10000;

  /** Adapte le DDL SQLite des jeux de données à MySQL. */
  function toMysqlSetup(sql) {
    return String(sql || '')
      .replace(/\bTEXT DEFAULT CURRENT_TIMESTAMP\b/g, 'DATETIME DEFAULT CURRENT_TIMESTAMP')
      .replace(/\b(date\w*) TEXT\b/g, '$1 DATE')
      .replace(/\bTEXT\b/g, 'VARCHAR(255)')
      .replace(/\bREAL\b/g, 'DECIMAL(10,2)')
      .replace(/\bAUTOINCREMENT\b/g, 'AUTO_INCREMENT');
  }

  function toText(value) {
    if (value instanceof Uint8Array) {
      try { return new TextDecoder('utf-8', { fatal: true }).decode(value); }
      catch (_e) { return '0x' + Array.from(value, function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
    }
    if (typeof value === 'bigint') return String(value);
    if (value !== null && typeof value === 'object') return JSON.stringify(value);
    return value;
  }

  function quoteName(name) { return '`' + String(name).replace(/`/g, '``') + '`'; }

  function createEngine(SQL) {
    let session = null;   // { worker, protocol, pending, built, current, label }
    let starting = null;
    let generation = 0;
    let queue = Promise.resolve();

    /** Une seule opération à la fois sur le moteur. */
    function serial(task) {
      const run = queue.then(task, task);
      queue = run.catch(function () {});
      return run;
    }

    function stop(reason) {
      generation++;
      starting = null;
      if (!session) return;
      const dead = session;
      session = null;
      dead.worker.terminate();
      dead.pending.forEach(function (p) { p.reject(reason || new Error('Moteur MySQL arrêté.')); });
      dead.pending.clear();
    }

    function call(s, op, value, timeout) {
      return new Promise(function (resolve, reject) {
        if (session !== s) return reject(new Error('Moteur MySQL arrêté.'));
        const id = ++s.lastId;
        const timer = setTimeout(function () {
          const err = new Error('Exécution interrompue après ' + Math.round(timeout / 1000) + ' s (boucle infinie ?). MySQL redémarre : les bases reviennent à leur état initial.');
          err.fatal = true;
          s.pending.delete(id);
          reject(err);
        }, timeout);
        s.pending.set(id, {
          resolve: function (v) { clearTimeout(timer); resolve(v); },
          reject: function (e) { clearTimeout(timer); reject(e); }
        });
        s.worker.postMessage({ id: id, op: op, value: value });
      });
    }

    /** Envoie une instruction ; retourne ses jeux de résultats (plusieurs pour CALL). */
    async function query(s, sql) {
      const raw = await call(s, 'query', s.protocol.encodeRequest('e', sql), QUERY_TIMEOUT_MS);
      return s.protocol.decodeResults(raw, 'array').map(function (r) {
        return Object.assign(r, { rows: r.rows.map(function (row) { return row.map(toText); }) });
      });
    }

    async function rows(s, sql) { return (await query(s, sql))[0].rows; }

    function resolveEngineBase() {
      const localBase = new URL(BASE, root.document.baseURI);
      const env = root.JA && root.JA.env;
      if (env && typeof env.isPublicHost === 'function' && env.isPublicHost() && typeof env.apiUrl === 'function') {
        const remote = env.apiUrl('/' + BASE);
        if (/^https?:\/\//i.test(remote)) return new URL(remote);
      }
      return localBase;
    }

    function spawnModuleWorker(workerUrl) {
      if (workerUrl.origin === root.location.origin) {
        return { worker: new Worker(workerUrl, { type: 'module' }), blobUrl: null };
      }
      // Cross-origin worker bridge (e.g. GitHub Pages loading mysql-wasm from Railway)
      const blob = new Blob(['import ' + JSON.stringify(workerUrl.href) + ';'], { type: 'application/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      return { worker: new Worker(blobUrl, { type: 'module' }), blobUrl: blobUrl };
    }

    async function boot() {
      if (!root.crossOriginIsolated || typeof root.SharedArrayBuffer !== 'function') {
        throw new Error('MySQL nécessite l’isolation inter-origine (rechargez la page ou utilisez un navigateur récent).');
      }
      const mine = generation;
      const base = resolveEngineBase();
      let protocol;
      try {
        protocol = await import(new URL('src/protocol.mjs', base).href);
      } catch (_e) {
        throw new Error('Les fichiers du moteur MySQL sont introuvables sur ce serveur.');
      }
      if (mine !== generation) throw new Error('Moteur MySQL arrêté.');
      const spawned = spawnModuleWorker(new URL('src/browser-worker.mjs', base));
      const worker = spawned.worker;
      if (spawned.blobUrl) {
        setTimeout(function () { try { URL.revokeObjectURL(spawned.blobUrl); } catch (_e) {} }, 15000);
      }
      const s = { worker: worker, protocol: protocol, pending: new Map(), lastId: 0, built: new Set(), current: null };
      session = s;
      worker.onmessage = function (e) {
        const p = s.pending.get(e.data.id);
        if (!p) return;
        s.pending.delete(e.data.id);
        if (e.data.error === undefined) return p.resolve(e.data.results);
        const err = new Error(e.data.error);
        if (e.data.sqlstate) err.message = 'ERROR ' + e.data.errno + ' (' + e.data.sqlstate + '): ' + e.data.error;
        // Le serveur MySQL s'est arrêté (SHUTDOWN, mémoire saturée…).
        err.fatal = /^MySQL (exited|aborted)/.test(e.data.error);
        p.reject(err);
      };
      worker.onerror = function () {
        stop(new Error('Le moteur MySQL s’est arrêté (mémoire insuffisante sur cet appareil ?).'));
      };
      try {
        await call(s, 'create', { dataDir: 'memory://' }, START_TIMEOUT_MS);
        await query(s, 'SET SESSION max_execution_time = 15000, sql_select_limit = ' + MAX_FETCH_ROWS);
        s.label = 'MySQL ' + String((await rows(s, 'SELECT VERSION()'))[0][0]) + ' · dans votre navigateur';
      } catch (err) {
        if (session === s) stop();
        throw new Error('Impossible de démarrer MySQL sur cet appareil : ' + err.message);
      }
      return s;
    }

    function start() {
      if (!starting) {
        const attempt = boot();
        starting = attempt;
        attempt.catch(function () { if (starting === attempt) starting = null; });
      }
      return starting;
    }

    /** Une base par jeu de données ; on ne change de base que si l'étudiant change de jeu. */
    async function useDataset(s, req) {
      if (s.current === req.dataset) return;
      const name = quoteName(req.dataset);
      if (s.built.has(req.dataset)) {
        await query(s, 'USE ' + name);
      } else {
        await query(s, 'DROP DATABASE IF EXISTS ' + name);
        await query(s, 'CREATE DATABASE ' + name);
        await query(s, 'USE ' + name);
        const setup = SQL.splitStatements(toMysqlSetup(req.setupSql), { mysql: true });
        for (const stmt of setup) await query(s, stmt);
        if (Array.isArray(req.patchStatements) && req.patchStatements.length) {
          for (let i = 0; i < req.patchStatements.length; i++) {
            const pStmts = SQL.splitStatements(req.patchStatements[i], { mysql: true });
            for (const ps of pStmts) {
              try { await query(s, ps); } catch (_e) { /* ignorer les instructions incompatibles (ex. SQLite uniquement) */ }
            }
          }
        }
        s.built.add(req.dataset);
      }
      s.current = req.dataset;
    }

    async function withSession(req, task) {
      const s = await start();
      try {
        await useDataset(s, req);
        return await task(s);
      } catch (err) {
        if (err.fatal && session === s) stop();
        throw err;
      }
    }

    async function execute(s, statements) {
      const results = [];
      const started = performance.now();
      let error = null;
      for (let i = 0; i < statements.length; i++) {
        const text = statements[i];
        const kind = SQL.statementKind(text);
        try {
          const sets = await query(s, text);
          const withRows = sets.filter(function (r) { return r.fields.length; });
          withRows.forEach(function (r) {
            results.push({
              type: 'rows', kind: kind,
              columns: r.fields.map(function (f) { return f.name; }),
              rows: r.rows.slice(0, SQL.MAX_ROWS), total: r.rows.length,
              truncated: r.rows.length > SQL.MAX_ROWS
            });
          });
          if (!withRows.length) {
            results.push({ type: 'status', kind: kind, changes: Number(sets.length ? sets[sets.length - 1].affectedRows : 0) });
          }
        } catch (err) {
          error = { message: err.message, index: i, count: statements.length, statement: text };
          if (err.fatal) stop();
          break;
        }
      }
      return { ok: !error, results: results, error: error, durationMs: Math.max(1, Math.round(performance.now() - started)) };
    }

    async function introspect(s) {
      const here = 'table_schema = DATABASE()';
      const names = await rows(s, 'SELECT table_name FROM information_schema.tables WHERE ' + here + " AND table_type = 'BASE TABLE' ORDER BY create_time, table_name");
      const columns = await rows(s, 'SELECT table_name, column_name, column_type, is_nullable, column_key FROM information_schema.columns WHERE ' + here + ' ORDER BY table_name, ordinal_position');
      const links = await rows(s, 'SELECT table_name, column_name, referenced_table_name, referenced_column_name FROM information_schema.key_column_usage WHERE ' + here + ' AND referenced_table_name IS NOT NULL');
      const refs = new Map(links.map(function (r) { return [r[0] + '.' + r[1], r[2] + '(' + r[3] + ')']; }));
      const tables = [];
      for (const row of names) {
        const name = String(row[0]);
        const count = Number((await rows(s, 'SELECT COUNT(*) FROM ' + quoteName(name)))[0][0]);
        tables.push({
          name: name,
          count: count,
          columns: columns.filter(function (c) { return c[0] === name; }).map(function (c) {
            const ref = refs.get(name + '.' + c[1]) || '';
            const pk = c[4] === 'PRI';
            return {
              name: String(c[1]), type: String(c[2]).toUpperCase(), notNull: c[3] === 'NO',
              key: pk && ref ? 'PK/FK' : (pk ? 'PK' : (ref ? 'FK' : '')), ref: ref
            };
          })
        });
      }
      return tables;
    }

    return {
      name: 'mysql',
      init: function () { return start().then(function (s) { return s.label; }); },
      stop: function () { stop(); },
      run: function (req) {
        return serial(function () {
          return withSession(req, function (s) { return execute(s, req.statements || []); });
        });
      },
      schema: function (req) {
        return serial(function () { return withSession(req, introspect); });
      },
      reset: function (req) {
        return serial(async function () {
          const s = await start();
          s.built.delete(req.dataset);
          s.current = null;
          await withSession(Object.assign({}, req, { patchStatements: [] }), function () {});
          return { ok: true };
        });
      },
      dropDatabase: function (name) {
        return serial(async function () {
          if (!session) return { ok: true };
          const s = await start();
          try { await query(s, 'DROP DATABASE IF EXISTS ' + quoteName(name)); } catch (_e) { /* ignoré */ }
          s.built.delete(name);
          if (s.current === name) s.current = null;
          return { ok: true };
        });
      }
    };
  }

  root.SqlMysql = { createEngine: createEngine, toMysqlSetup: toMysqlSetup };
})(window);

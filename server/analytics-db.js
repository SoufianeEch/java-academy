/* ==========================================================================
   Learn Academy — SQLite Historical Analytics & Real-Time Presence Store
   Uses Node's built-in node:sqlite (zero external dependencies) stored in
   .data/analytics.db on the persistent Railway volume.
   - Indexed tables: traffic_events, page_views, daily_stats, geo_cache
   - In-memory rolling 3-minute presence map for real-time active users
   - One-time migration of legacy .data/traffic.json daily/page counters
   - Automatic retention pruning (90 days raw events) to stay compact
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

let DatabaseSync = null;
try {
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch (_e) {
  DatabaseSync = null;
}

const PRESENCE_WINDOW_MS = 3 * 60 * 1000; // 3-minute rolling active window
const RAW_RETENTION_DAYS = 90;

function createAnalyticsDb(opts) {
  const dataDir = (opts && opts.dataDir) || path.join(__dirname, '..', '.data');
  const dbPath = (opts && opts.dbPath) || path.join(dataDir, 'analytics.db');
  const legacyTrafficPath = (opts && opts.legacyTrafficPath) || path.join(dataDir, 'traffic.json');

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const presence = new Map(); // visitorKey -> { lastSeenMs, page, userType, countryCode, country, city }
  let db = null;
  let lastPruneMs = 0;

  if (DatabaseSync) {
    db = new DatabaseSync(dbPath);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA temp_store = MEMORY;

      CREATE TABLE IF NOT EXISTS traffic_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts_ms INTEGER NOT NULL,
        day TEXT NOT NULL,
        hour TEXT NOT NULL,
        method TEXT NOT NULL,
        path TEXT NOT NULL,
        route_bucket TEXT NOT NULL,
        page TEXT NOT NULL DEFAULT '',
        status INTEGER NOT NULL,
        status_group TEXT NOT NULL,
        ms INTEGER NOT NULL DEFAULT 0,
        visitor_hash TEXT NOT NULL,
        ip_hash TEXT NOT NULL,
        user_type TEXT NOT NULL DEFAULT 'guest',
        email TEXT NOT NULL DEFAULT '',
        country_code TEXT NOT NULL DEFAULT 'XX',
        country TEXT NOT NULL DEFAULT 'Unknown',
        region TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT ''
      );

      CREATE INDEX IF NOT EXISTS idx_te_ts ON traffic_events(ts_ms);
      CREATE INDEX IF NOT EXISTS idx_te_day_hour ON traffic_events(day, hour);
      CREATE INDEX IF NOT EXISTS idx_te_country_day ON traffic_events(country_code, day);
      CREATE INDEX IF NOT EXISTS idx_te_page_day ON traffic_events(page, day);
      CREATE INDEX IF NOT EXISTS idx_te_visitor_day ON traffic_events(visitor_hash, day);
      CREATE INDEX IF NOT EXISTS idx_te_iphash ON traffic_events(ip_hash);

      CREATE TABLE IF NOT EXISTS page_views (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts_ms INTEGER NOT NULL,
        day TEXT NOT NULL,
        hour TEXT NOT NULL,
        page TEXT NOT NULL,
        visitor_hash TEXT NOT NULL,
        ip_hash TEXT NOT NULL,
        user_type TEXT NOT NULL DEFAULT 'guest',
        country_code TEXT NOT NULL DEFAULT 'XX',
        country TEXT NOT NULL DEFAULT 'Unknown',
        region TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT ''
      );

      CREATE INDEX IF NOT EXISTS idx_pv_ts ON page_views(ts_ms);
      CREATE INDEX IF NOT EXISTS idx_pv_day_page ON page_views(day, page);
      CREATE INDEX IF NOT EXISTS idx_pv_visitor_day ON page_views(visitor_hash, day);
      CREATE INDEX IF NOT EXISTS idx_pv_country_day ON page_views(country_code, day);
      CREATE INDEX IF NOT EXISTS idx_pv_iphash ON page_views(ip_hash);

      CREATE TABLE IF NOT EXISTS daily_stats (
        day TEXT PRIMARY KEY,
        requests INTEGER NOT NULL DEFAULT 0,
        pageviews INTEGER NOT NULL DEFAULT 0,
        unique_visitors INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS legacy_hourly (
        hour TEXT PRIMARY KEY,
        day TEXT NOT NULL,
        requests INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_lh_day ON legacy_hourly(day);

      CREATE TABLE IF NOT EXISTS geo_cache (
        ip_hash TEXT PRIMARY KEY,
        country_code TEXT NOT NULL,
        country TEXT NOT NULL,
        region TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT '',
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS meta_kv (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL
      );
    `);

    migrateLegacyTrafficOnce();
  }

  function migrateLegacyTrafficOnce() {
    if (!db) return;
    try {
      if (fs.existsSync(legacyTrafficPath)) {
        const legacy = JSON.parse(fs.readFileSync(legacyTrafficPath, 'utf8'));
        const upsertDay = db.prepare(`
          INSERT INTO daily_stats(day, requests, pageviews, unique_visitors)
          VALUES (?, ?, 0, 0)
          ON CONFLICT(day) DO UPDATE SET requests = MAX(requests, excluded.requests)
        `);
        const daily = (legacy && legacy.daily) || {};
        Object.keys(daily).forEach(function (dayKey) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
            upsertDay.run(dayKey, Number(daily[dayKey]) || 0);
          }
        });
        const upsertHour = db.prepare(`
          INSERT INTO legacy_hourly(hour, day, requests)
          VALUES (?, ?, ?)
          ON CONFLICT(hour) DO UPDATE SET requests = MAX(requests, excluded.requests)
        `);
        const hourly = (legacy && legacy.hourly) || {};
        Object.keys(hourly).forEach(function (hourKey) {
          if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(hourKey)) {
            upsertHour.run(hourKey, hourKey.slice(0, 10), Number(hourly[hourKey]) || 0);
          }
        });

        // One-time import of legacy traffic.json recent events so "Trafic par IP" keeps historical rows
        const recentDone = db.prepare("SELECT v FROM meta_kv WHERE k = 'legacy_recent_migrated'").get();
        if (!recentDone && Array.isArray(legacy && legacy.recent) && legacy.recent.length) {
          const ins = db.prepare(`
            INSERT INTO traffic_events(
              ts_ms, day, hour, method, path, route_bucket, page, status, status_group,
              ms, visitor_hash, ip_hash, user_type, email, country_code, country, region, city
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);
          legacy.recent.forEach(function (ev) {
            if (!ev || !ev.ts) return;
            const tsMs = Date.parse(ev.ts);
            if (!Number.isFinite(tsMs)) return;
            const iso = new Date(tsMs).toISOString();
            const day = iso.slice(0, 10);
            const hour = iso.slice(0, 13) + ':00';
            const status = Number(ev.status) || 200;
            const sGroup = status >= 500 ? '5xx' : (status >= 400 ? '4xx' : (status >= 300 ? '3xx' : '2xx'));
            const p = String(ev.path || '/');
            const routeBucket = ev.routeBucket || (p.startsWith('/api/') ? p.split('/').slice(0, 3).join('/') : 'pages');
            ins.run(
              tsMs, day, hour, String(ev.method || 'GET'), p, routeBucket, String(ev.page || ''),
              status, sGroup, Number(ev.ms) || 0,
              String(ev.ipHash || 'legacy'), String(ev.ipHash || 'unknown'),
              ev.email ? 'verified' : (ev.userType || 'guest'), String(ev.email || ''),
              String(ev.countryCode || 'XX'), String(ev.country || 'Unknown'), '', String(ev.city || '')
            );
          });
          db.prepare("INSERT OR REPLACE INTO meta_kv(k, v) VALUES ('legacy_recent_migrated', ?)").run(new Date().toISOString());
        }
      }
    } catch (_e) { /* ignore malformed legacy file */ }
  }

  /* ------------------------------ Geo Cache ------------------------------ */
  function getGeoCache(ipHash, ttlMs) {
    if (!db || !ipHash) return null;
    try {
      const row = db.prepare('SELECT country_code, country, region, city, updated_at FROM geo_cache WHERE ip_hash = ?').get(ipHash);
      if (!row) return null;
      if (Date.now() - Number(row.updated_at || 0) > ttlMs) return null;
      return {
        countryCode: row.country_code,
        country: row.country,
        region: row.region || '',
        city: row.city || ''
      };
    } catch (_e) {
      return null;
    }
  }

  function saveGeoCacheAndBackfill(ipHash, geo) {
    if (!db || !ipHash || !geo) return;
    try {
      const now = Date.now();
      db.prepare(`
        INSERT OR REPLACE INTO geo_cache(ip_hash, country_code, country, region, city, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(ipHash, geo.countryCode || 'XX', geo.country || 'Unknown', geo.region || '', geo.city || '', now);

      // Backfill recent Unknown rows for this ip_hash (last 24h)
      const since = now - 24 * 3600 * 1000;
      db.prepare(`
        UPDATE traffic_events
        SET country_code = ?, country = ?, region = ?, city = ?
        WHERE ip_hash = ? AND country_code = 'XX' AND ts_ms >= ?
      `).run(geo.countryCode || 'XX', geo.country || 'Unknown', geo.region || '', geo.city || '', ipHash, since);

      db.prepare(`
        UPDATE page_views
        SET country_code = ?, country = ?, region = ?, city = ?
        WHERE ip_hash = ? AND country_code = 'XX' AND ts_ms >= ?
      `).run(geo.countryCode || 'XX', geo.country || 'Unknown', geo.region || '', geo.city || '', ipHash, since);

      // Also update active presence entry if present
      for (const entry of presence.values()) {
        if (entry.ipHash === ipHash && entry.countryCode === 'XX') {
          entry.countryCode = geo.countryCode || 'XX';
          entry.country = geo.country || 'Unknown';
          entry.city = geo.city || '';
        }
      }
    } catch (_e) { /* ignore */ }
  }

  /* ------------------------------ Presence ------------------------------- */
  function touchPresence(info) {
    const key = String((info && (info.visitorHash || info.ipHash)) || '');
    if (!key) return;
    const now = Date.now();
    presence.set(key, {
      lastSeenMs: now,
      ipHash: String(info.ipHash || ''),
      page: String(info.page || ''),
      userType: info.userType === 'verified' ? 'verified' : 'guest',
      countryCode: String(info.countryCode || 'XX'),
      country: String(info.country || 'Unknown'),
      city: String(info.city || '')
    });
    if (presence.size > 5000) prunePresence(now);
  }

  function prunePresence(nowMs) {
    const cutoff = (nowMs || Date.now()) - PRESENCE_WINDOW_MS;
    for (const [k, v] of presence.entries()) {
      if (!v || v.lastSeenMs < cutoff) presence.delete(k);
    }
  }

  function getLivePresence(filters) {
    const now = Date.now();
    prunePresence(now);
    const f = filters || {};
    const byPage = {};
    const byCountry = {};
    let activeTotal = 0;
    let activeFiltered = 0;

    for (const v of presence.values()) {
      activeTotal++;
      if (f.country && f.country !== 'all' && v.countryCode !== f.country) continue;
      if (f.page && f.page !== 'all' && v.page !== f.page) continue;
      if (f.userType && f.userType !== 'all' && v.userType !== f.userType) continue;
      activeFiltered++;
      if (v.page) byPage[v.page] = (byPage[v.page] || 0) + 1;
      const cKey = v.countryCode || 'XX';
      if (!byCountry[cKey]) byCountry[cKey] = { countryCode: cKey, country: v.country || 'Unknown', count: 0 };
      byCountry[cKey].count++;
    }

    return {
      windowSec: Math.round(PRESENCE_WINDOW_MS / 1000),
      activeUsers: activeFiltered,
      activeUsersTotal: activeTotal,
      byPage: byPage,
      byCountry: Object.values(byCountry).sort(function (a, b) { return b.count - a.count; }).slice(0, 8)
    };
  }

  /* ------------------------------ Ingestion ------------------------------ */
  function maybePruneRaw() {
    if (!db) return;
    const now = Date.now();
    if (now - lastPruneMs < 6 * 3600 * 1000) return; // at most every 6h
    lastPruneMs = now;
    try {
      const cutoffMs = now - RAW_RETENTION_DAYS * 86400 * 1000;
      db.prepare('DELETE FROM traffic_events WHERE ts_ms < ?').run(cutoffMs);
      db.prepare('DELETE FROM page_views WHERE ts_ms < ?').run(cutoffMs);
    } catch (_e) { /* ignore */ }
  }

  function insertTrafficEvent(ev) {
    touchPresence({
      visitorHash: ev.visitorHash,
      ipHash: ev.ipHash,
      page: ev.page || '',
      userType: ev.userType,
      countryCode: ev.countryCode,
      country: ev.country,
      city: ev.city
    });
    if (!db) return;
    try {
      db.prepare(`
        INSERT INTO traffic_events(
          ts_ms, day, hour, method, path, route_bucket, page, status, status_group,
          ms, visitor_hash, ip_hash, user_type, email, country_code, country, region, city
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        ev.tsMs, ev.day, ev.hour, ev.method, ev.path, ev.routeBucket, ev.page || '',
        ev.status, ev.statusGroup, ev.ms, ev.visitorHash, ev.ipHash,
        ev.userType || 'guest', ev.email || '',
        ev.countryCode || 'XX', ev.country || 'Unknown', ev.region || '', ev.city || ''
      );

      db.prepare(`
        INSERT INTO daily_stats(day, requests, pageviews, unique_visitors)
        VALUES (?, 1, 0, 0)
        ON CONFLICT(day) DO UPDATE SET requests = requests + 1
      `).run(ev.day);

      maybePruneRaw();
    } catch (_e) { /* ignore write errors */ }
  }

  function insertPageView(pv) {
    touchPresence({
      visitorHash: pv.visitorHash,
      ipHash: pv.ipHash,
      page: pv.page,
      userType: pv.userType,
      countryCode: pv.countryCode,
      country: pv.country,
      city: pv.city
    });
    if (!db) return;
    try {
      db.prepare(`
        INSERT INTO page_views(
          ts_ms, day, hour, page, visitor_hash, ip_hash, user_type,
          country_code, country, region, city
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        pv.tsMs, pv.day, pv.hour, pv.page, pv.visitorHash, pv.ipHash,
        pv.userType || 'guest',
        pv.countryCode || 'XX', pv.country || 'Unknown', pv.region || '', pv.city || ''
      );

      db.prepare(`
        INSERT INTO daily_stats(day, requests, pageviews, unique_visitors)
        VALUES (?, 0, 1, 0)
        ON CONFLICT(day) DO UPDATE SET pageviews = pageviews + 1
      `).run(pv.day);
    } catch (_e) { /* ignore */ }
  }

  /* ------------------------------ Date Helpers --------------------------- */
  function isValidDay(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  }

  function parseDayUtc(dayStr) {
    const p = dayStr.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  }

  function formatDayUtc(d) {
    return d.toISOString().slice(0, 10);
  }

  function diffDaysInclusive(fromDay, toDay) {
    const a = parseDayUtc(fromDay).getTime();
    const b = parseDayUtc(toDay).getTime();
    return Math.max(1, Math.round((b - a) / 86400000) + 1);
  }

  function buildWhere(filters, tableAlias) {
    const clauses = [];
    const params = [];
    const pfx = tableAlias ? (tableAlias + '.') : '';

    if (filters.from && isValidDay(filters.from)) {
      clauses.push(pfx + 'day >= ?');
      params.push(filters.from);
    }
    if (filters.to && isValidDay(filters.to)) {
      clauses.push(pfx + 'day <= ?');
      params.push(filters.to);
    }
    if (filters.country && filters.country !== 'all') {
      clauses.push(pfx + 'country_code = ?');
      params.push(filters.country);
    }
    if (filters.userType && filters.userType !== 'all') {
      clauses.push(pfx + 'user_type = ?');
      params.push(filters.userType);
    }
    if (filters.page && filters.page !== 'all') {
      clauses.push(pfx + 'page = ?');
      params.push(filters.page);
    }
    if (filters.route && filters.route !== 'all' && !filters.isPageViews) {
      clauses.push(pfx + 'route_bucket = ?');
      params.push(filters.route);
    }
    return {
      sql: clauses.length ? ('WHERE ' + clauses.join(' AND ')) : '',
      params: params
    };
  }

  /* ------------------------------ Queries -------------------------------- */
  function queryAnalytics(rawFilters) {
    const today = formatDayUtc(new Date());
    const f = {
      from: isValidDay(rawFilters && rawFilters.from) ? rawFilters.from : '',
      to: isValidDay(rawFilters && rawFilters.to) ? rawFilters.to : '',
      country: String((rawFilters && rawFilters.country) || 'all').trim(),
      page: String((rawFilters && rawFilters.page) || 'all').trim(),
      route: String((rawFilters && rawFilters.route) || 'all').trim(),
      userType: String((rawFilters && rawFilters.userType) || 'all').trim()
    };
    if (f.from && !f.to) f.to = f.from;
    if (f.to && !f.from) f.from = f.to;
    if (f.from && f.to && f.from > f.to) {
      const tmp = f.from; f.from = f.to; f.to = tmp;
    }

    const live = getLivePresence(f);
    if (!db) {
      return {
        ok: true,
        filters: f,
        granularity: 'day',
        series: [],
        visitors: { liveActive: live.activeUsers, liveActiveTotal: live.activeUsersTotal, pageviews: 0, uniqueVisitors: 0, allTimeUniqueVisitors: 0, allTimePageviews: 0 },
        traffic: { totalRequests: 0, byStatus: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 }, byRoute: {}, byPage: {} },
        geo: { countries: [], cities: [] },
        facets: { countries: [], routes: [], pages: ['index', 'java', 'bdd', 'reviews'] },
        live: live
      };
    }

    const teWhere = buildWhere(f, '');
    const pvWhere = buildWhere(Object.assign({}, f, { isPageViews: true }), '');

    // Determine granularity: 1 day -> hour, 2..62 days -> day, >62 or all-time -> day/month
    let spanDays = 0;
    if (f.from && f.to) {
      spanDays = diffDaysInclusive(f.from, f.to);
    } else {
      const bounds = db.prepare('SELECT MIN(day) AS minD, MAX(day) AS maxD FROM traffic_events').get();
      if (bounds && bounds.minD && bounds.maxD) {
        spanDays = diffDaysInclusive(bounds.minD, bounds.maxD);
      } else {
        spanDays = 7;
      }
    }
    const granularity = (f.from && f.to && spanDays === 1) ? 'hour' : (spanDays > 62 ? 'month' : 'day');

    const hasDimFilter = (f.country !== 'all') || (f.page !== 'all') || (f.route !== 'all') || (f.userType !== 'all');
    let legacyDayTotal = 0;
    let legacyOnlyDay = false;

    // Time-series buckets
    let series = [];
    if (granularity === 'hour') {
      const rows = db.prepare(`
        SELECT hour, COUNT(*) AS requests, COUNT(DISTINCT visitor_hash) AS visitors
        FROM traffic_events ${teWhere.sql}
        GROUP BY hour ORDER BY hour
      `).all(...teWhere.params);
      const map = new Map(rows.map(function (r) { return [r.hour, r]; }));

      const legacyHourMap = new Map();
      if (!hasDimFilter) {
        db.prepare('SELECT hour, requests FROM legacy_hourly WHERE day = ?').all(f.from).forEach(function (r) {
          legacyHourMap.set(r.hour, Number(r.requests) || 0);
        });
        const dsRow = db.prepare('SELECT requests FROM daily_stats WHERE day = ?').get(f.from);
        legacyDayTotal = dsRow ? (Number(dsRow.requests) || 0) : 0;
      }

      let hourSum = 0;
      for (let h = 0; h < 24; h++) {
        const hh = String(h).padStart(2, '0');
        const key = f.from + 'T' + hh + ':00';
        const hit = map.get(key);
        const rawReq = hit ? Number(hit.requests) : 0;
        const count = hasDimFilter ? rawReq : Math.max(rawReq, legacyHourMap.get(key) || 0);
        hourSum += count;
        series.push({
          key: key,
          label: hh + ':00',
          count: count,
          visitors: hit ? Number(hit.visitors) : 0
        });
      }

      // If we have a legacy daily total for this past day but no hourly breakdown (pruned >48h),
      // surface the daily total clearly instead of an empty flat zero chart.
      if (!hasDimFilter && hourSum === 0 && legacyDayTotal > 0) {
        legacyOnlyDay = true;
        series = [{
          key: f.from,
          label: f.from.slice(8, 10) + '/' + f.from.slice(5, 7) + ' (total jour)',
          count: legacyDayTotal,
          visitors: 0
        }];
      }
    } else if (granularity === 'day') {
      const rows = db.prepare(`
        SELECT day, COUNT(*) AS requests, COUNT(DISTINCT visitor_hash) AS visitors
        FROM traffic_events ${teWhere.sql}
        GROUP BY day ORDER BY day
      `).all(...teWhere.params);
      const map = new Map(rows.map(function (r) { return [r.day, r]; }));

      const legacyMap = new Map();
      if (!hasDimFilter) {
        const dClauses = [];
        const dParams = [];
        if (f.from) { dClauses.push('day >= ?'); dParams.push(f.from); }
        if (f.to) { dClauses.push('day <= ?'); dParams.push(f.to); }
        const dSql = dClauses.length ? ('WHERE ' + dClauses.join(' AND ')) : '';
        db.prepare(`SELECT day, requests FROM daily_stats ${dSql} ORDER BY day`).all(...dParams).forEach(function (r) {
          legacyMap.set(r.day, Number(r.requests) || 0);
        });
      }

      const startDay = f.from || (rows[0] && rows[0].day) || formatDayUtc(new Date(Date.now() - 6 * 86400000));
      const endDay = f.to || today;
      const daysCount = Math.min(62, diffDaysInclusive(startDay, endDay));
      const startDate = parseDayUtc(startDay);
      for (let i = 0; i < daysCount; i++) {
        const d = new Date(startDate.getTime() + i * 86400000);
        const key = formatDayUtc(d);
        const hit = map.get(key);
        const rawReq = hit ? Number(hit.requests) : 0;
        const count = hasDimFilter ? rawReq : Math.max(rawReq, legacyMap.get(key) || 0);
        series.push({
          key: key,
          label: key.slice(8, 10) + '/' + key.slice(5, 7),
          count: count,
          visitors: hit ? Number(hit.visitors) : 0
        });
      }
    } else {
      const rows = db.prepare(`
        SELECT substr(day, 1, 7) AS ym, COUNT(*) AS requests, COUNT(DISTINCT visitor_hash) AS visitors
        FROM traffic_events ${teWhere.sql}
        GROUP BY ym ORDER BY ym
      `).all(...teWhere.params);
      const map = new Map(rows.map(function (r) { return [r.ym, r]; }));

      const legacyMonthMap = new Map();
      if (!hasDimFilter) {
        db.prepare('SELECT substr(day, 1, 7) AS ym, SUM(requests) AS c FROM daily_stats GROUP BY ym').all().forEach(function (r) {
          legacyMonthMap.set(r.ym, Number(r.c) || 0);
        });
      }

      const now = new Date();
      for (let i = 11; i >= 0; i--) {
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
        const ym = d.toISOString().slice(0, 7);
        const hit = map.get(ym);
        const rawReq = hit ? Number(hit.requests) : 0;
        series.push({
          key: ym,
          label: ym.slice(5, 7) + '/' + ym.slice(2, 4),
          count: hasDimFilter ? rawReq : Math.max(rawReq, legacyMonthMap.get(ym) || 0),
          visitors: hit ? Number(hit.visitors) : 0
        });
      }
    }

    const seriesSum = series.reduce(function (acc, pt) { return acc + (Number(pt.count) || 0); }, 0);

    // Aggregates
    const totals = db.prepare(`
      SELECT
        COUNT(*) AS totalRequests,
        COUNT(DISTINCT visitor_hash) AS uniqueVisitors
      FROM traffic_events ${teWhere.sql}
    `).get(...teWhere.params) || { totalRequests: 0, uniqueVisitors: 0 };

    const effectiveTotalRequests = hasDimFilter
      ? (Number(totals.totalRequests) || 0)
      : Math.max(Number(totals.totalRequests) || 0, seriesSum, legacyDayTotal);

    const pvTotals = db.prepare(`
      SELECT
        COUNT(*) AS pageviews,
        COUNT(DISTINCT visitor_hash) AS pvVisitors
      FROM page_views ${pvWhere.sql}
    `).get(...pvWhere.params) || { pageviews: 0, pvVisitors: 0 };

    const allTimeTe = db.prepare('SELECT COUNT(DISTINCT visitor_hash) AS u FROM traffic_events').get() || { u: 0 };
    const allTimePv = db.prepare('SELECT COUNT(*) AS p, COUNT(DISTINCT visitor_hash) AS u FROM page_views').get() || { p: 0, u: 0 };

    // Status split
    const byStatus = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
    db.prepare(`SELECT status_group, COUNT(*) AS c FROM traffic_events ${teWhere.sql} GROUP BY status_group`).all(...teWhere.params).forEach(function (r) {
      if (byStatus[r.status_group] !== undefined) byStatus[r.status_group] = Number(r.c) || 0;
    });

    // Routes
    const byRoute = {};
    db.prepare(`SELECT route_bucket, COUNT(*) AS c FROM traffic_events ${teWhere.sql} GROUP BY route_bucket ORDER BY c DESC LIMIT 12`).all(...teWhere.params).forEach(function (r) {
      byRoute[r.route_bucket] = Number(r.c) || 0;
    });

    // Pages
    const byPage = { index: 0, java: 0, bdd: 0, reviews: 0 };
    db.prepare(`SELECT page, COUNT(*) AS c FROM page_views ${pvWhere.sql} GROUP BY page`).all(...pvWhere.params).forEach(function (r) {
      if (r.page) byPage[r.page] = Number(r.c) || 0;
    });

    // Geo breakdown (countries & cities)
    const countries = db.prepare(`
      SELECT
        country_code AS countryCode,
        MAX(country) AS country,
        COUNT(*) AS requests,
        COUNT(DISTINCT visitor_hash) AS visitors
      FROM traffic_events ${teWhere.sql}
      GROUP BY country_code
      ORDER BY visitors DESC, requests DESC
      LIMIT 15
    `).all(...teWhere.params).map(function (r) {
      return {
        countryCode: r.countryCode || 'XX',
        country: r.country || 'Unknown',
        requests: Number(r.requests) || 0,
        visitors: Number(r.visitors) || 0
      };
    });

    const cities = db.prepare(`
      SELECT
        country_code AS countryCode,
        MAX(country) AS country,
        CASE WHEN city != '' THEN city ELSE 'Unknown' END AS city,
        MAX(region) AS region,
        COUNT(*) AS requests,
        COUNT(DISTINCT visitor_hash) AS visitors
      FROM traffic_events ${teWhere.sql}
      GROUP BY country_code, city
      ORDER BY visitors DESC, requests DESC
      LIMIT 15
    `).all(...teWhere.params).map(function (r) {
      return {
        countryCode: r.countryCode || 'XX',
        country: r.country || 'Unknown',
        region: r.region || '',
        city: r.city || 'Unknown',
        requests: Number(r.requests) || 0,
        visitors: Number(r.visitors) || 0
      };
    });

    // Facets (available countries & routes across dataset for filter dropdowns)
    const facetCountries = db.prepare(`
      SELECT country_code AS countryCode, MAX(country) AS country, COUNT(*) AS c
      FROM traffic_events
      GROUP BY country_code
      ORDER BY c DESC
      LIMIT 40
    `).all().map(function (r) {
      return { countryCode: r.countryCode, country: r.country || r.countryCode };
    });

    const facetRoutes = db.prepare(`
      SELECT DISTINCT route_bucket FROM traffic_events ORDER BY route_bucket
    `).all().map(function (r) { return r.route_bucket; });

    return {
      ok: true,
      filters: f,
      granularity: legacyOnlyDay ? 'day' : granularity,
      legacyOnlyDay: legacyOnlyDay,
      series: series,
      visitors: {
        liveActive: live.activeUsers,
        liveActiveTotal: live.activeUsersTotal,
        pageviews: Number(pvTotals.pageviews) || 0,
        uniqueVisitors: Math.max(Number(totals.uniqueVisitors) || 0, Number(pvTotals.pvVisitors) || 0),
        allTimeUniqueVisitors: Math.max(Number(allTimeTe.u) || 0, Number(allTimePv.u) || 0),
        allTimePageviews: Number(allTimePv.p) || 0
      },
      traffic: {
        totalRequests: effectiveTotalRequests,
        byStatus: byStatus,
        byRoute: byRoute,
        byPage: byPage
      },
      geo: {
        countries: countries,
        cities: cities
      },
      facets: {
        countries: facetCountries,
        routes: facetRoutes,
        pages: ['index', 'java', 'bdd', 'reviews']
      },
      live: live
    };
  }

  function queryTrafficEvents(rawFilters, limit) {
    if (!db) return [];
    const maxRows = Math.min(500, Math.max(10, Number(limit) || 250));
    const f = {
      from: isValidDay(rawFilters && rawFilters.from) ? rawFilters.from : '',
      to: isValidDay(rawFilters && rawFilters.to) ? rawFilters.to : '',
      country: String((rawFilters && rawFilters.country) || 'all').trim(),
      page: String((rawFilters && rawFilters.page) || 'all').trim(),
      route: String((rawFilters && rawFilters.route) || 'all').trim(),
      userType: String((rawFilters && rawFilters.userType) || 'all').trim()
    };
    const w = buildWhere(f, '');
    const whereAndApi = w.sql
      ? (w.sql + " AND (path LIKE '/api/%' OR route_bucket = 'pages')")
      : "WHERE (path LIKE '/api/%' OR route_bucket = 'pages')";

    return db.prepare(`
      SELECT ts_ms, method, path, route_bucket, page, status, ms, ip_hash, user_type, email, country_code, country, city
      FROM traffic_events
      ${whereAndApi}
      ORDER BY ts_ms DESC
      LIMIT ?
    `).all(...w.params, maxRows).map(function (r) {
      return {
        ts: new Date(Number(r.ts_ms)).toISOString(),
        method: r.method,
        path: r.path,
        routeBucket: r.route_bucket,
        page: r.page,
        status: Number(r.status),
        ms: Number(r.ms),
        ipHash: r.ip_hash,
        userType: r.user_type,
        email: r.email || '',
        countryCode: r.country_code || 'XX',
        country: r.country || 'Unknown',
        city: r.city || ''
      };
    });
  }

  function getDbSizeKb() {
    try { return Number((fs.statSync(dbPath).size / 1024).toFixed(1)); } catch (_e) { return 0; }
  }

  function close() {
    try { if (db) db.close(); } catch (_e) { /* ignore */ }
  }

  return {
    available: Boolean(db),
    getGeoCache: getGeoCache,
    saveGeoCacheAndBackfill: saveGeoCacheAndBackfill,
    touchPresence: touchPresence,
    getLivePresence: getLivePresence,
    insertTrafficEvent: insertTrafficEvent,
    insertPageView: insertPageView,
    queryAnalytics: queryAnalytics,
    queryTrafficEvents: queryTrafficEvents,
    getDbSizeKb: getDbSizeKb,
    close: close
  };
}

module.exports = {
  createAnalyticsDb,
  PRESENCE_WINDOW_MS
};

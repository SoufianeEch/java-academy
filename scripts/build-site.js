#!/usr/bin/env node
/* ==========================================================================
   Builds the Astro course site (site/) and copies it where a host serves it.

     node scripts/build-site.js                          → cours/        (served by server.js at /cours/)
     node scripts/build-site.js --base /learn-academy/cours/ --out dist/cours   (GitHub Pages)

   Installs site/ dependencies on first run. Any content error fails the build.
   ========================================================================== */
'use strict';

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const base = arg('--base', '/cours/');
const out = path.resolve(ROOT, arg('--out', 'cours'));

if (!base.startsWith('/') || !base.endsWith('/')) {
  console.error(`--base must start and end with "/" (got "${base}")`);
  process.exit(1);
}
if (!out.startsWith(ROOT + path.sep)) {
  console.error(`--out must stay inside the repository (got "${out}")`);
  process.exit(1);
}

const run = (cmd) => execSync(cmd, { cwd: SITE, stdio: 'inherit', env: { ...process.env, SITE_BASE: base } });

if (!fs.existsSync(path.join(SITE, 'node_modules'))) run('npm ci --no-audit --no-fund');
// Astro caches rendered Markdown between builds and does not notice pipeline changes: always start clean.
fs.rmSync(path.join(SITE, 'node_modules', '.astro'), { recursive: true, force: true });
fs.rmSync(path.join(SITE, '.astro', 'data-store.json'), { force: true });
run('npx astro build');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.cpSync(path.join(SITE, 'dist'), out, { recursive: true });
// --home: the course wheel also becomes the site's home page (GitHub Pages: dist/cours/index.html -> dist/index.html).
if (process.argv.includes('--home')) fs.copyFileSync(path.join(out, 'index.html'), path.join(path.dirname(out), 'index.html'));
const pages = fs.readdirSync(out, { recursive: true }).filter((f) => String(f).endsWith('index.html')).length;
console.log(`Site built for ${base} → ${path.relative(ROOT, out)}/ (${pages} pages)`);

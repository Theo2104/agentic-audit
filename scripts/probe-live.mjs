#!/usr/bin/env node
// scripts/probe-live.mjs
//
// Sammelt Live-Artefakte einer Ziel-Website (konfiguriert in routes.json) für das Audit-System.
// Read-only: dieses Skript modifiziert nichts an der Live-Seite, es liest nur.
// Verwendung: node scripts/probe-live.mjs [--out=<dir>] [--routes=<file>]

import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// ---------------------------------------------------------------------------
// Argumente
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const args = { out: null, routes: 'scripts/routes.json' };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const eq = a.indexOf('=');
    const key = eq === -1 ? a : a.slice(0, eq);
    const val = eq === -1 ? argv[++i] : a.slice(eq + 1);
    if (key === '--out') args.out = val;
    else if (key === '--routes') args.routes = val;
  }
  if (!args.out) {
    const iso = new Date().toISOString().slice(0, 10);
    args.out = path.join('reports', 'live', iso);
  }
  return args;
}

// ---------------------------------------------------------------------------
// Hilfsfunktionen
// ---------------------------------------------------------------------------

function routeSlug(route) {
  if (route === '/' || route === '') return 'home';
  return route.replace(/^\/+|\/+$/g, '').replace(/[\/]/g, '-') || 'home';
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ---------------------------------------------------------------------------
// robots.txt — minimaler Parser nach dem Google-Schema
// ---------------------------------------------------------------------------

function parseRobots(text) {
  const lines = text.split(/\r?\n/);
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of lines) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) { lastWasAgent = false; continue; }
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (field === 'allow' || field === 'disallow') {
      if (!current) {
        current = { agents: ['*'], rules: [] };
        groups.push(current);
      }
      current.rules.push({ type: field, value });
      lastWasAgent = false;
    } else {
      lastWasAgent = false;
    }
  }
  return groups;
}

function pickGroup(groups, userAgent) {
  const ua = userAgent.toLowerCase();
  let best = null;
  let bestLen = -1;
  for (const g of groups) {
    for (const a of g.agents) {
      if (a === '*') {
        if (bestLen < 0) best = g;
      } else if (ua.includes(a)) {
        if (a.length > bestLen) { best = g; bestLen = a.length; }
      }
    }
  }
  return best;
}

function patternMatches(pattern, pathStr) {
  // Unterstützt '*' und '$'-Endanker, wie in der robots-Spezifikation üblich.
  let pi = 0, si = 0;
  while (pi < pattern.length) {
    const c = pattern[pi];
    if (c === '*') {
      while (pattern[pi] === '*') pi++;
      if (pi === pattern.length) return true;
      for (let k = si; k <= pathStr.length; k++) {
        if (patternMatches(pattern.slice(pi), pathStr.slice(k))) return true;
      }
      return false;
    }
    if (c === '$' && pi === pattern.length - 1) {
      return si === pathStr.length;
    }
    if (pathStr[si] !== c) return false;
    pi++; si++;
  }
  return true; // Präfix-Match
}

function isAllowed(group, pathStr) {
  if (!group) return true;
  let bestRule = null;
  let bestLen = -1;
  for (const r of group.rules) {
    if (r.value === '') {
      // 'Disallow:' (leer) heißt „nichts verbieten", 'Allow:' (leer) ist
      // bedeutungslos — beide werden ignoriert (kein Match, keine Einschränkung).
      continue;
    }
    if (patternMatches(r.value, pathStr) && r.value.length > bestLen) {
      bestRule = r;
      bestLen = r.value.length;
    }
  }
  if (!bestRule) return true;
  return bestRule.type === 'allow';
}

// ---------------------------------------------------------------------------
// Lighthouse
// ---------------------------------------------------------------------------

function spawnNpx(args, { capture = false } = {}) {
  return new Promise((resolve) => {
    const isWin = process.platform === 'win32';
    const cmd = isWin ? 'npx.cmd' : 'npx';
    // Auf Windows shell:true, sonst blockiert Node (CVE-2024-27980) den
    // Aufruf von .cmd/.bat mit EINVAL. Die Args kommen aus routes.json
    // (vom Nutzer kontrolliert) und enthalten keine Shell-Metas.
    const child = spawn(cmd, args, { shell: isWin, windowsHide: true });
    let stdout = '', stderr = '';
    if (capture) {
      child.stdout?.on('data', (d) => { stdout += d.toString(); });
      child.stderr?.on('data', (d) => { stderr += d.toString(); });
    }
    child.on('error', () => resolve({ ok: false, code: null, stdout, stderr }));
    child.on('exit', (code) => resolve({ ok: code === 0, code, stdout, stderr }));
  });
}

async function checkLighthouse() {
  const res = await spawnNpx(['--no-install', 'lighthouse', '--version'], { capture: true });
  if (res.ok) return { available: true, version: res.stdout.trim() };
  return { available: false, version: null };
}

async function runLighthouse(url, outFile) {
  const res = await spawnNpx([
    '--no-install',
    'lighthouse', url,
    '--output=json',
    `--output-path=${outFile}`,
    '--preset=desktop',
    '--only-categories=performance,accessibility,best-practices,seo',
    '--quiet',
    '--chrome-flags=--headless=new --no-sandbox',
  ]);
  return res.ok;
}

// ---------------------------------------------------------------------------
// Hauptablauf
// ---------------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv);
  await fs.mkdir(args.out, { recursive: true });

  const config = JSON.parse(await fs.readFile(args.routes, 'utf8'));
  const { baseUrl, routes, viewports, delayBetweenRequestsMs, userAgent } = config;

  console.log(`probe-live: ${baseUrl} -> ${args.out}`);
  console.log(`Routen: ${routes.length}, Viewports: ${viewports.map(v => v.name).join(', ')}`);

  // --- robots.txt ---
  let robotsGroups = [];
  let robotsText = null;
  try {
    const res = await fetch(new URL('/robots.txt', baseUrl).toString(), {
      headers: { 'User-Agent': userAgent },
    });
    if (res.ok) {
      robotsText = await res.text();
      robotsGroups = parseRobots(robotsText);
      console.log(`robots.txt geladen (${robotsText.length} Byte, ${robotsGroups.length} Gruppen)`);
    } else {
      console.warn(`robots.txt: HTTP ${res.status} — fahre ohne Restriktionen fort`);
    }
  } catch (err) {
    console.warn(`robots.txt nicht erreichbar: ${err.message} — fahre ohne Restriktionen fort`);
  }
  await fs.writeFile(
    path.join(args.out, 'robots.txt'),
    robotsText ?? '(robots.txt konnte nicht abgerufen werden)\n',
    'utf8',
  );
  const robotsGroup = pickGroup(robotsGroups, userAgent);

  // --- Lighthouse-Verfügbarkeit ---
  const lh = await checkLighthouse();
  if (lh.available) console.log(`Lighthouse verfügbar (${lh.version})`);
  else console.warn('Lighthouse nicht verfügbar — Lighthouse-Runs werden übersprungen.');

  // --- Browser ---
  // Dynamisch importiert, damit die reinen Hilfsfunktionen (robots-Parser etc.)
  // in Unit-Tests genutzt werden können, ohne dass Playwright installiert sein muss.
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();

  const summary = {
    timestamp: new Date().toISOString(),
    baseUrl,
    userAgent,
    outDir: args.out,
    lighthouse: lh,
    routes: [],
    artifacts: [],
  };

  try {
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i];
      const slug = routeSlug(route);
      const fullUrl = new URL(route, baseUrl).toString();
      const routeEntry = { route, url: fullUrl, slug, allowed: true, viewports: {}, errors: [] };

      if (!isAllowed(robotsGroup, new URL(fullUrl).pathname)) {
        routeEntry.allowed = false;
        routeEntry.errors.push('Disallowed by robots.txt');
        console.log(`  [skip] ${route} — robots.txt verbietet`);
        summary.routes.push(routeEntry);
        continue;
      }

      console.log(`  [${i + 1}/${routes.length}] ${route}`);

      for (const vp of viewports) {
        const base = `${slug}.${vp.name}`;
        const screenshotPath = path.join(args.out, `${base}.png`);
        const htmlPath = path.join(args.out, `${base}.html`);
        const consolePath = path.join(args.out, `${base}.console.json`);
        const networkPath = path.join(args.out, `${base}.network.json`);

        const vpEntry = {
          width: vp.width, height: vp.height,
          files: {},
          http: { status: null, url: null },
        };

        const consoleMsgs = [];
        const requests = new Map();
        let context;

        try {
          context = await browser.newContext({
            viewport: { width: vp.width, height: vp.height },
            userAgent,
          });
          const page = await context.newPage();

          page.on('console', (msg) => {
            consoleMsgs.push({
              type: msg.type(),
              text: msg.text(),
              location: msg.location(),
            });
          });
          page.on('pageerror', (err) => {
            consoleMsgs.push({ type: 'pageerror', text: err.message, location: null });
          });
          page.on('request', (req) => {
            requests.set(req, {
              url: req.url(),
              method: req.method(),
              resourceType: req.resourceType(),
              startedAt: Date.now(),
              status: null,
              size: null,
              durationMs: null,
              failure: null,
            });
          });
          page.on('response', (res) => {
            const entry = requests.get(res.request());
            if (!entry) return;
            entry.status = res.status();
            entry.endedAt = Date.now();
            entry.durationMs = entry.endedAt - entry.startedAt;
            const cl = res.headers()['content-length'];
            entry.size = cl ? Number.parseInt(cl, 10) : null;
          });
          page.on('requestfailed', (req) => {
            const entry = requests.get(req);
            if (!entry) return;
            entry.failure = req.failure()?.errorText ?? 'unknown';
            entry.endedAt = Date.now();
            entry.durationMs = entry.endedAt - entry.startedAt;
          });

          const response = await page.goto(fullUrl, {
            waitUntil: 'networkidle',
            timeout: 45000,
          });
          vpEntry.http.status = response?.status() ?? null;
          vpEntry.http.url = response?.url() ?? fullUrl;

          await page.screenshot({ path: screenshotPath, fullPage: true });
          vpEntry.files.screenshot = screenshotPath;

          const html = await page.content();
          await fs.writeFile(htmlPath, html, 'utf8');
          vpEntry.files.html = htmlPath;

          await fs.writeFile(consolePath, JSON.stringify(consoleMsgs, null, 2), 'utf8');
          vpEntry.files.console = consolePath;

          const networkArr = Array.from(requests.values()).map((r) => ({
            url: r.url,
            method: r.method,
            resourceType: r.resourceType,
            status: r.status,
            size: r.size,
            durationMs: r.durationMs,
            failure: r.failure,
          }));
          await fs.writeFile(networkPath, JSON.stringify(networkArr, null, 2), 'utf8');
          vpEntry.files.network = networkPath;

          summary.artifacts.push(screenshotPath, htmlPath, consolePath, networkPath);

          if (vpEntry.http.status && vpEntry.http.status >= 400) {
            routeEntry.errors.push(`${vp.name}: HTTP ${vpEntry.http.status}`);
          }
        } catch (err) {
          console.warn(`    ${vp.name}: Fehler — ${err.message}`);
          vpEntry.error = err.message;
          routeEntry.errors.push(`${vp.name}: ${err.message}`);
        } finally {
          if (context) await context.close();
        }

        routeEntry.viewports[vp.name] = vpEntry;
      }

      // Lighthouse einmal pro Route (Desktop-Preset, unabhängig vom Viewport-Loop)
      if (lh.available) {
        const desktopStatus = routeEntry.viewports.desktop?.http?.status;
        if (desktopStatus && desktopStatus < 400) {
          const lhPath = path.join(args.out, `${slug}.lighthouse.json`);
          console.log(`    Lighthouse läuft …`);
          const ok = await runLighthouse(fullUrl, lhPath);
          if (ok) {
            routeEntry.lighthouse = lhPath;
            summary.artifacts.push(lhPath);
          } else {
            routeEntry.errors.push('Lighthouse run failed');
            console.warn('    Lighthouse fehlgeschlagen');
          }
        } else {
          routeEntry.errors.push(`Lighthouse übersprungen (Desktop-Status: ${desktopStatus})`);
        }
      }

      summary.routes.push(routeEntry);

      if (i < routes.length - 1) {
        await sleep(delayBetweenRequestsMs);
      }
    }
  } finally {
    await browser.close();
  }

  const summaryPath = path.join(args.out, 'summary.json');
  await fs.writeFile(summaryPath, JSON.stringify(summary, null, 2), 'utf8');
  summary.artifacts.push(summaryPath);

  console.log(`\nFertig. Artefakte: ${args.out}`);
  console.log(`Zusammenfassung: ${summaryPath}`);
  const errs = summary.routes.filter((r) => r.errors.length > 0);
  if (errs.length) {
    console.log(`Hinweis: ${errs.length} Route(n) mit Fehlern/Warnungen — siehe summary.json`);
  }
}

// Reine Hilfsfunktionen für Unit-Tests exportieren.
export { parseRobots, pickGroup, patternMatches, isAllowed, routeSlug };

// main() nur ausführen, wenn das Skript direkt gestartet wurde
// (nicht beim Import aus einem Test).
const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  main().catch((err) => {
    console.error('Fataler Fehler:', err);
    process.exit(1);
  });
}

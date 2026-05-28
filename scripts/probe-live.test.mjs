// scripts/probe-live.test.mjs
//
// Unit-Tests für die reinen Hilfsfunktionen des Live-Probe-Skripts.
// Läuft ohne Playwright/Lighthouse — die werden in probe-live.mjs nur dynamisch
// und nur beim Direktaufruf geladen.
//
// Ausführen: npm test   (bzw. node --test)

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  parseRobots,
  pickGroup,
  patternMatches,
  isAllowed,
  routeSlug,
} from './probe-live.mjs';

// ---------------------------------------------------------------------------
// routeSlug
// ---------------------------------------------------------------------------

test('routeSlug: Startseite wird zu "home"', () => {
  assert.equal(routeSlug('/'), 'home');
  assert.equal(routeSlug(''), 'home');
});

test('routeSlug: einfache und verschachtelte Pfade', () => {
  assert.equal(routeSlug('/about'), 'about');
  assert.equal(routeSlug('/blog/2026/post'), 'blog-2026-post');
  assert.equal(routeSlug('/trailing/'), 'trailing');
});

// ---------------------------------------------------------------------------
// parseRobots
// ---------------------------------------------------------------------------

test('parseRobots: einzelne Gruppe mit Allow/Disallow', () => {
  const groups = parseRobots(
    [
      'User-agent: *',
      'Disallow: /private/',
      'Allow: /private/public/',
    ].join('\n'),
  );
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].agents, ['*']);
  assert.deepEqual(groups[0].rules, [
    { type: 'disallow', value: '/private/' },
    { type: 'allow', value: '/private/public/' },
  ]);
});

test('parseRobots: aufeinanderfolgende User-agents teilen sich eine Gruppe', () => {
  const groups = parseRobots(
    [
      'User-agent: Googlebot',
      'User-agent: Bingbot',
      'Disallow: /no-bots/',
    ].join('\n'),
  );
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].agents, ['googlebot', 'bingbot']);
});

test('parseRobots: Leerzeile trennt Gruppen', () => {
  const groups = parseRobots(
    [
      'User-agent: *',
      'Disallow: /a/',
      '',
      'User-agent: Googlebot',
      'Disallow: /b/',
    ].join('\n'),
  );
  assert.equal(groups.length, 2);
  assert.deepEqual(groups[0].agents, ['*']);
  assert.deepEqual(groups[1].agents, ['googlebot']);
});

test('parseRobots: Kommentare und Leerraum werden entfernt', () => {
  const groups = parseRobots(
    [
      '# globale Regeln',
      'User-agent: *   # alle Bots',
      'Disallow: /tmp/   # temporär',
    ].join('\n'),
  );
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].rules, [{ type: 'disallow', value: '/tmp/' }]);
});

test('parseRobots: Regel ohne vorausgehenden User-agent landet in *-Gruppe', () => {
  const groups = parseRobots('Disallow: /orphan/');
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].agents, ['*']);
  assert.deepEqual(groups[0].rules, [{ type: 'disallow', value: '/orphan/' }]);
});

// ---------------------------------------------------------------------------
// pickGroup
// ---------------------------------------------------------------------------

test('pickGroup: wählt die spezifischste passende User-agent-Gruppe', () => {
  const groups = parseRobots(
    [
      'User-agent: *',
      'Disallow: /all/',
      '',
      'User-agent: Googlebot',
      'Disallow: /google/',
    ].join('\n'),
  );
  const g = pickGroup(groups, 'Mozilla/5.0 (compatible; Googlebot/2.1)');
  assert.deepEqual(g.agents, ['googlebot']);
});

test('pickGroup: fällt auf die *-Gruppe zurück, wenn kein UA passt', () => {
  const groups = parseRobots(
    [
      'User-agent: *',
      'Disallow: /all/',
      '',
      'User-agent: Googlebot',
      'Disallow: /google/',
    ].join('\n'),
  );
  const g = pickGroup(groups, 'WCAG-Audit-Bot/1.0');
  assert.deepEqual(g.agents, ['*']);
});

test('pickGroup: längster (spezifischster) Agent-Match gewinnt', () => {
  const groups = parseRobots(
    [
      'User-agent: bot',
      'Disallow: /a/',
      '',
      'User-agent: superbot',
      'Disallow: /b/',
    ].join('\n'),
  );
  const g = pickGroup(groups, 'superbot/3.0');
  assert.deepEqual(g.agents, ['superbot']);
});

// ---------------------------------------------------------------------------
// patternMatches
// ---------------------------------------------------------------------------

test('patternMatches: Präfix-Match', () => {
  assert.equal(patternMatches('/private/', '/private/page'), true);
  assert.equal(patternMatches('/private/', '/public/page'), false);
});

test('patternMatches: Wildcard *', () => {
  assert.equal(patternMatches('/*.php', '/index.php'), true);
  assert.equal(patternMatches('/*.php', '/style.css'), false);
  assert.equal(patternMatches('/a/*/c', '/a/b/c'), true);
});

test('patternMatches: End-Anker $', () => {
  assert.equal(patternMatches('/page$', '/page'), true);
  assert.equal(patternMatches('/page$', '/page/sub'), false);
  assert.equal(patternMatches('/*.php$', '/index.php'), true);
  assert.equal(patternMatches('/*.php$', '/index.php?x=1'), false);
});

// ---------------------------------------------------------------------------
// isAllowed
// ---------------------------------------------------------------------------

function group(rulesText) {
  // Baut eine Einzelgruppe aus 'allow|disallow: value'-Zeilen.
  return parseRobots(['User-agent: *', ...rulesText].join('\n'))[0];
}

test('isAllowed: ohne Gruppe ist alles erlaubt', () => {
  assert.equal(isAllowed(null, '/irgendwas'), true);
});

test('isAllowed: längste passende Regel gewinnt (Allow schlägt kürzeres Disallow)', () => {
  const g = group(['Disallow: /private/', 'Allow: /private/public/']);
  assert.equal(isAllowed(g, '/private/public/seite'), true);
  assert.equal(isAllowed(g, '/private/geheim'), false);
});

test('isAllowed: nicht erfasste Pfade sind erlaubt', () => {
  const g = group(['Disallow: /admin/']);
  assert.equal(isAllowed(g, '/admin/login'), false);
  assert.equal(isAllowed(g, '/oeffentlich'), true);
});

test('isAllowed: leeres Disallow erlaubt alles (Regression)', () => {
  // 'User-agent: *\nDisallow:' ist das Standard-Idiom für „alles erlaubt".
  const g = group(['Disallow:']);
  assert.equal(isAllowed(g, '/'), true);
  assert.equal(isAllowed(g, '/beliebige/seite'), true);
});

test('isAllowed: leeres Disallow neben konkretem Disallow', () => {
  const g = group(['Disallow:', 'Disallow: /sperrbereich/']);
  assert.equal(isAllowed(g, '/sperrbereich/x'), false);
  assert.equal(isAllowed(g, '/erlaubt'), true);
});

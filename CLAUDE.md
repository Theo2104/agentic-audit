# CLAUDE.md — Kontext für dieses Repository

> Diese Datei briefst du (Claude) in einer **frischen Session**, die in diesem
> Ordner geöffnet wird. Lies sie zuerst, dann weißt du sofort, worum es geht.

## 1. Was ist dieses Repo?

Die **öffentliche, bereinigte Extraktion** eines Multi-Agent-Audit-Systems, das
WordPress-Seiten auf Barrierefreiheit (WCAG 2.2 AA), SEO, Performance, UX und
Content prüft. Es dient als **Portfolio-Stück** für Bewerbungen (Masterarbeit im
Bereich AI-Engineering / Agentensysteme) und ist auf GitHub veröffentlicht.

Das System läuft auf **Claude Code** (Sub-Agents, Skills, Slash-Commands) — nicht
auf MCP. Technik darunter: Node.js (ESM), Playwright, Lighthouse.

## 2. Herkunft & Vertraulichkeit  ⚠️ WICHTIG

- Entstanden im Rahmen eines **echten** WCAG/BITV-Audits einer öffentlich-rechtlichen
  WordPress-Seite (öffentliche Stelle, daher BITV 2.0 / EN 301 549 bindend).
- **Bewusst NICHT in diesem Repo** (und per `.gitignore` ausgeschlossen):
  echte Crawl-Daten, Screenshots, Lighthouse-Rohdaten, die **tatsächlichen
  Findings**, der **Theme-Quellcode** und jegliche **personenbezogenen Daten**
  (Namen, Telefonnummern, interne Kontakte).
- `examples/` enthält **ausschließlich erfundene** Daten („TechFair Example 2026").
- **Regel für jede künftige Änderung:** niemals echte Findings, Klarnamen oder
  konkrete Schwachstellen der real auditierten Seite einbringen. Wenn du Inhalte
  ergänzt, halte sie generisch oder fiktiv.

## 3. Aufbau

```
.claude/agents/      5 read-only Spezial-Agenten (ux, seo, a11y, performance, content)
.claude/skills/      wcag-checklist, finding-format
.claude/commands/    analyze, analyze-live, deepdive
scripts/             probe-live.mjs (Playwright+Lighthouse), routes.example.json
examples/            fiktiver Beispiel-Report (Schema-Demo)
README.md            Portfolio-README (Englisch)
LICENSE              MIT
```

## 4. Wie das System funktioniert (Kurzfassung)

1. `scripts/probe-live.mjs` besucht die Routen aus `routes.json` (Desktop+Mobile),
   respektiert robots.txt, speichert HTML/Screenshot/Console/Network/Lighthouse
   nach `reports/live/<datum>/`.
2. `/analyze` orchestriert: führt ggf. die Probe aus und schickt **fünf Agenten
   parallel** los; jeder liefert Markdown-Summary + JSON-Findings.
3. Der Orchestrator merged/priorisiert und schreibt `reports/FINDINGS-<datum>.{json,md}`.
4. `/analyze-live` = Re-Check nach Deployment, `/deepdive <ID>` = Tiefenanalyse mit
   Patch-Vorschlag (unified diff).

## 5. Sinnvolle nächste Schritte (für eine frische Session)

Frag den Nutzer, was davon dran ist — Vorschläge:

1. **README polieren** — ggf. eine deutsche Fassung (`README.de.md`) ergänzen.
2. **Visuelles** — ein Screenshot des Beispiel-Reports oder ein kurzes Demo-GIF
   eines `/analyze`-Laufs (erhöht die Wirkung bei Recruitern stark).
3. **Lauffähige Demo** — `routes.json` gegen eine öffentliche Test-/Demo-Seite
   richten (erfundene/öffentliche URL), damit ein End-to-End-Lauf reproduzierbar ist.
4. **Bewerbungs-Bulletpoints** — 3–5 prägnante Sätze fürs Anschreiben aus diesem
   Projekt ableiten.
5. **Restliche projektspezifische Verweise** — die Agent-Dateien nennen an einigen
   Stellen noch die ursprüngliche Ziel-Domain. Bei Bedarf weiter genericieren
   (oder bewusst als „real-world context" belassen — Entscheidung des Nutzers).
6. **Optional** — `LICENSE`-Namen prüfen (aktuell „Theo Haase"), CI/Lint, ein paar
   Unit-Tests für den robots.txt-Parser in `probe-live.mjs`.

## 6. Konventionen

- System-Dateien (Agents/Skills/Commands) sind auf **Deutsch**; das README auf **Englisch**.
- Findings folgen `.claude/skills/finding-format` (Severity HIGH/MEDIUM/LOW,
  Effort/Impact S/M/L, ID-Präfixe UX-/SEO-/A11Y-/PERF-/CONTENT-).
- Das **READ-ONLY-Prinzip** des Audit-Systems bleibt erhalten: Agenten dokumentieren,
  sie ändern keinen Zielcode.
- Antworten an den Nutzer auf **Deutsch**.

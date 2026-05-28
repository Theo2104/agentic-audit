# Agentisches WCAG-/BITV-Audit-System

[🇬🇧 English](README.md) · 🇩🇪 Deutsch

[![Tests](https://github.com/Theo2104/agentic-audit/actions/workflows/test.yml/badge.svg)](https://github.com/Theo2104/agentic-audit/actions/workflows/test.yml)

Ein **Multi-Agent-System**, das WordPress-Websites auf **Barrierefreiheit (WCAG 2.2 AA), SEO, Performance, UX und Content-Qualität** prüft — gebaut auf [Claude Code](https://docs.claude.com/en/docs/claude-code).

Entstanden ist es im Rahmen eines echten Barrierefreiheits-Audits einer deutschen WordPress-Seite des öffentlichen Sektors, die rechtlich an **BITV 2.0 / EN 301 549** gebunden ist. Das Framework selbst ist generisch und funktioniert mit jeder WordPress-Seite (und für die meisten Prüfungen mit jeder Website).

> **Vertraulichkeitshinweis.** Dieses Repository enthält ausschließlich das *Audit-System* — die Agenten, Skills, Commands und das Live-Probe-Tooling. Das gecrawlte HTML, Screenshots, Lighthouse-Daten und die **tatsächlichen Findings** der auditierten Produktivseite sind bewusst **ausgeschlossen** (siehe `.gitignore`). Der Ordner [`examples/`](examples/) demonstriert das Ausgabeformat mit **fiktiven** Daten.

---

## Warum

Öffentliche Stellen in Deutschland müssen die **BITV 2.0** erfüllen, die auf **EN 301 549 / WCAG 2.2 AA** verweist. Manuelle Barrierefreiheits-Audits sind langsam, uneinheitlich und mappen Findings selten zurück auf das exakte Erfolgskriterium, das eine Beschwerde zitieren würde. Dieses System führt ein **reproduzierbares, mehrperspektivisches Audit** durch und erzeugt einen **priorisierten, maschinenlesbaren Report**, in dem jedes Barrierefreiheits-Finding einem konkreten WCAG-2.2-Erfolgskriterium zugeordnet ist — und jedes Finding eine Severity, eine Aufwands- und eine Impact-Schätzung für die Triage trägt.

## Architektur

```mermaid
flowchart TD
    R[scripts/routes.json] --> P[scripts/probe-live.mjs<br/>Playwright + Lighthouse]
    P --> A[reports/live/&lt;datum&gt;/<br/>HTML · Screenshots · Console · Network · Lighthouse]
    A --> O{/analyze Orchestrator}
    O --> X1[ux-analyst]
    O --> X2[seo-analyst]
    O --> X3[a11y-analyst]
    O --> X4[performance-analyst]
    O --> X5[content-analyst]
    X1 & X2 & X3 & X4 & X5 --> M[mergen + priorisieren]
    M --> F[FINDINGS-&lt;datum&gt;.json + .md]
    S[Skills:<br/>wcag-checklist · finding-format] -.-> X1
    S -.-> X3
```

Vier Schichten:

1. **Live-Capture** — ein Playwright/Node-Skript besucht eine konfigurierbare Routenliste in Desktop- und Mobile-Viewport, respektiert `robots.txt` und speichert pro Seite einen Screenshot, das gerenderte HTML, Console- und Network-Logs sowie einen Lighthouse-Report.
2. **Fünf Spezial-Agenten** — je einer für UX, SEO, Barrierefreiheit, Performance und Content. Jeder ist **strikt read-only** (nur `Read / Glob / Grep / Bash`), triggert automatisch auf seine Stichworte und besitzt einen klar abgegrenzten Scope mit Querverweisen auf die anderen.
3. **Zwei geteilte Skills** — eine `wcag-checklist` (Erfolgskriterien + die §12-BITV-Pflichtinhalte einer Erklärung zur Barrierefreiheit) und ein `finding-format` (ein JSON-Schema mit Severity-/Effort-/Impact-Skalen und domänenspezifischen ID-Präfixen).
4. **Drei Orchestrierungs-Commands** — `/analyze` (vollständiges Audit), `/analyze-live` (Re-Check kritischer Findings nach einem Deployment), `/deepdive` (Tiefenanalyse eines einzelnen Findings inkl. konkretem Patch-Vorschlag als Diff).

## Repository-Aufbau

```
.claude/
  agents/                  5 read-only Spezial-Subagenten
    ux-analyst.md
    seo-analyst.md
    a11y-analyst.md
    performance-analyst.md
    content-analyst.md
  skills/
    wcag-checklist/        WCAG-2.2-AA-Kriterien + BITV §12 + WordPress-Fallstricke
    finding-format/        JSON-Schema, Severity- & Effort/Impact-Regeln, ID-Präfixe
  commands/
    analyze.md             volles Audit: Probe + 5 Agenten parallel -> Sammelreport
    analyze-live.md        frische Probe + Perf-Re-Check + Status der bisherigen HIGH-Findings
    deepdive.md            Tiefenanalyse eines Findings -> unified-diff-Patch-Vorschlag
scripts/
  probe-live.mjs           Playwright + Lighthouse Live-Capture (read-only)
  probe-live.test.mjs      Unit-Tests für den robots.txt-Parser u. a.
  routes.example.json      Vorlage für Routen-/Viewport-Konfiguration
examples/
  FINDINGS-example.json    fiktive Beispiel-Ausgabe (Schema-Demo)
  FINDINGS-example.md      fiktiver Beispiel-Report
```

## Die Agenten

| Agent | Domäne | ID-Präfix |
|---|---|---|
| `ux-analyst` | Layout, Navigation, CTA-Platzierung, Mobile-Verhalten | `UX-` |
| `seo-analyst` | Meta-Tags, Headings (Crawl-Sicht), Sitemap, JSON-LD, robots.txt | `SEO-` |
| `a11y-analyst` | WCAG 2.2 AA, BITV 2.0 / EN 301 549, §12-Erklärung zur Barrierefreiheit | `A11Y-` |
| `performance-analyst` | Core Web Vitals, Asset-Größen, Render-Blocking, Caching | `PERF-` |
| `content-analyst` | Klarheit, Tonalität, Anrede-Konsistenz, Microcopy | `CONTENT-` |

Jeder Agent liefert eine kurze Markdown-Zusammenfassung, gefolgt von einem JSON-Block mit Findings. Die Agenten ändern niemals Code — sie dokumentieren.

## Die Skills

- **`wcag-checklist`** — die zwölf wichtigsten WCAG-2.2-AA-Erfolgskriterien mit Schlecht-/Gut-Code-Beispielen, die Pflichtinhalte einer BITV-§12-Erklärung zur Barrierefreiheit und wiederkehrende WordPress-Barrierefreiheits-Fallstricke (`wp_body_open()`, Skip-Links, Gutenberg-Output, nicht-escapte Custom Fields, …).
- **`finding-format`** — das kanonische Finding-Schema, die Severity-Regeln (HIGH = rechtlich/sicherheitskritisch/Blocker, MEDIUM = spürbare Beeinträchtigung, LOW = Politur), die Effort/Impact-Skala (S/M/L) und die domänenspezifischen ID-Präfixe.

## Die Commands

| Command | Zweck | Ausgabe |
|---|---|---|
| `/analyze` | Volles Audit über alle fünf Domänen (optional mit Live-Probe) | `reports/FINDINGS-<datum>.{md,json}` |
| `/analyze-live` | Frische Probe + Performance-Audit + Re-Check der HIGH-Findings des letzten Laufs | `reports/RECHECK-<datum>.md` |
| `/deepdive <ID>` | Tiefenanalyse eines Findings inkl. unified-diff-Patch-Vorschlag | `reports/deepdives/<ID>.md` |

## Live-Probe ausführen

**Voraussetzungen:** Node.js 18+.

```bash
npm install
npx playwright install chromium     # lädt den Headless-Browser
cp scripts/routes.example.json scripts/routes.json   # dann baseUrl + Routen anpassen
npm run probe                       # schreibt Artefakte nach reports/live/<datum>/
```

Lighthouse-Läufe sind optional — ist `lighthouse` verfügbar, wird es genutzt, sonst werden diese Schritte mit einer Warnung übersprungen. Die Probe ist **read-only**: Sie liest nur die Zielseite, respektiert `robots.txt` und hält eine höfliche Pause zwischen den Requests.

### Tests

Die reinen Hilfsfunktionen der Live-Probe — vor allem der **`robots.txt`-Parser** (Gruppenauswahl, `*`/`$`-Wildcard-Matching, Längster-Treffer-Regelauflösung) — sind durch Unit-Tests abgedeckt:

```bash
npm test            # node --test, ohne Playwright/Lighthouse
```

## Ausgabeformat

Jedes Finding folgt dem `finding-format`-Schema:

```json
{
  "id": "A11Y-2",
  "severity": "HIGH",
  "title": "Sekundär-Buttons mit Kontrast 2.9:1",
  "description": "…",
  "files": ["assets/css/main.css:210"],
  "url": "https://…/program",
  "evidence": "Lighthouse color-contrast: ratio 2.85, erwartet 4.5",
  "wcag": "1.4.3",
  "suggested_fix": ".btn-secondary { color: #5f6368; }",
  "effort": "S",
  "impact": "L"
}
```

Siehe [`examples/FINDINGS-example.md`](examples/FINDINGS-example.md) für einen vollständigen (fiktiven) Beispiel-Report, sortiert nach Severity und — innerhalb jeder Stufe — nach Impact ↓ / Effort ↑, sodass High-Impact-Quick-Wins oben auftauchen.

## Design-Prinzipien

- **Strikte Read-only-Trennung** — Agenten dokumentieren, sie ändern nie Code. Reports werden vom Orchestrator geschrieben, nicht von den Subagenten.
- **Normatives Compliance-Mapping** — jedes Barrierefreiheits-Finding ist an ein konkretes WCAG-2.2-Erfolgskriterium gebunden, anschlussfähig für einen BITV-Beschwerdekontext.
- **Reproduzierbar & maschinenlesbar** — JSON fürs Tooling, ein priorisierter Markdown-Report für Menschen.
- **Trennung der Zuständigkeiten** — fünf eng gefasste Agenten mit expliziten Querverweisen schlagen einen monolithischen Prompt.

## Tech-Stack

Claude Code (Subagenten, Skills, Slash-Commands) · Node.js (ESM) · Playwright · Lighthouse.

> Gebaut auf den nativen Primitiven von Claude Code — **nicht** auf dem Model Context Protocol (MCP).

## Lizenz

[MIT](LICENSE)

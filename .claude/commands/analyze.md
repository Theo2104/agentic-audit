---
description: Vollständiges Audit über alle fünf Domänen (UX, SEO, A11y, Performance, Content) — optional mit Live-Probe.
argument-hint: [--scope=<pfad>] [--skip-probe]
---

Du orchestrierst einen vollständigen Audit-Run. Du selbst machst **keine** Audit-Bewertung — du delegierst an Subagents, sammelst deren Output und schreibst den Sammelreport.

Aufruf-Argumente: $ARGUMENTS

## 1. Argumente parsen

- `--scope=<pfad>` — wenn gesetzt: Subagents bekommen nur diesen Pfad als Auditbereich (z. B. `wp-content/themes/2025/template-parts/`). Default: kompletter Theme-Ordner.
- `--skip-probe` — wenn gesetzt: Live-Probe wird übersprungen, auch wenn noch keine Artefakte für heute existieren.
- Keine Argumente = Standardlauf (Live-Probe wenn nötig, voller Theme-Scope).

Wenn unbekannte Flags vorkommen: in der Session warnen, trotzdem weitermachen.

## 2. Datum & Zielordner

Heutiges Datum im Format `YYYY-MM-DD`. Live-Artefakte erwartet/erzeugt unter `reports/live/{datum}/`.

## 3. Live-Probe (bedingt)

Bedingung für den Probe-Lauf: `--skip-probe` ist NICHT gesetzt **und** `reports/live/{datum}/summary.json` existiert NICHT.

Wenn die Bedingung erfüllt ist:
- Führe `node scripts/probe-live.mjs` per Bash-Tool aus (foreground, Timeout großzügig — bis zu 10 min).
- Prüfe danach, ob `summary.json` entstanden ist.
- Wenn nicht: vermerke im Report-Header „Live-Probe fehlgeschlagen" und arbeite nur mit dem Code-Audit weiter.

Wenn `summary.json` schon existiert (z. B. Lauf von vorhin): kein erneuter Run. Im Header vermerken: „Live-Artefakte vom: {timestamp aus summary.json}".

Wenn `--skip-probe` gesetzt war: im Header „Live-Probe explizit übersprungen" vermerken; Subagents arbeiten dann ausschließlich auf dem lokalen Code.

## 4. Subagents parallel dispatchen

**In einer einzigen Nachricht** fünf Agent-Calls parallel absetzen (Tool: Agent). Jeder bekommt das gleiche Briefing:

> Repo-Root ist das aktuelle Arbeitsverzeichnis.
> Live-Artefakte (falls vorhanden) liegen unter `reports/live/{datum}/`. Lies `summary.json` zuerst, um zu sehen, was verfügbar ist.
> Halte dich strikt an das Output-Format laut Skill `finding-format` — Markdown-Zusammenfassung (max. 150 Wörter) gefolgt von JSON-Block mit allen Findings.
> {Wenn `--scope` gesetzt:} Beschränke deinen Auditbereich auf `{scope}` — Findings außerhalb dieses Pfads ignorieren.
> Du machst keine Code-Änderungen. Nur Befunde dokumentieren.

Die fünf Agents: `ux-analyst`, `seo-analyst`, `a11y-analyst`, `performance-analyst`, `content-analyst`.

## 5. Findings sammeln

Aus jedem Subagent-Output den JSON-Block extrahieren (zwischen ```json … ```-Fences). Alle Findings in ein gemeinsames Array zusammenführen.

Sanity-Checks:
- Jede ID muss zum Domänen-Präfix des Agents passen (UX-* von ux-analyst, A11Y-* von a11y-analyst, …).
- A11Y-Findings ohne `wcag`-Feld → in der Session warnen, Finding trotzdem übernehmen.
- Doppelte IDs über Agents hinweg sollten nicht vorkommen (jeder Agent hat sein eigenes Präfix). Falls doch: warnen.

## 6. JSON-Report

Schreibe `reports/FINDINGS-{datum}.json`:

```json
{
  "timestamp": "<ISO-Datum mit Uhrzeit>",
  "scope": "<scope-arg oder 'full-theme'>",
  "liveArtifacts": "reports/live/{datum}/ oder null",
  "wordpressVersion": "6.9.4",
  "counts": {
    "total": N,
    "bySeverity": { "HIGH": N, "MEDIUM": N, "LOW": N },
    "byDomain":   { "UX": N, "SEO": N, "A11Y": N, "PERF": N, "CONTENT": N }
  },
  "findings": [ ... alle Findings ... ]
}
```

## 7. Markdown-Report

Schreibe `reports/FINDINGS-{datum}.md`. Struktur:

```markdown
# Audit-Report — {datum}

**Geprüfte URL:** {baseUrl aus routes.json}
**Scope:** {scope}
**Live-Artefakte:** {pfad oder „keine"}
**WordPress-Version:** 6.9.4

## Übersicht

| Severity | UX | SEO | A11Y | PERF | CONTENT | Σ |
|---|---|---|---|---|---|---|
| 🔴 HIGH   | … | … | …  | …  | …       | … |
| 🟡 MEDIUM | … | … | …  | …  | …       | … |
| 🟢 LOW    | … | … | …  | …  | …       | … |
| **Σ**     | … | … | …  | …  | …       | … |

## Inhaltsverzeichnis

- [🔴 HIGH Priority](#-high-priority)
  - [A11Y-1 — …](#a11y-1)
  - …
- [🟡 MEDIUM Priority](#-medium-priority)
- [🟢 LOW Priority](#-low-priority)

## 🔴 HIGH Priority

<a id="a11y-1"></a>
### A11Y-1 — {Titel}

**Severity:** 🔴 HIGH · **Effort:** {S/M/L} · **Impact:** {S/M/L}
{Wenn `wcag` gesetzt:} **WCAG 2.2:** {wcag}

**Betroffen:**
- `{path:line}` (oder `{url}`)

**Evidence:**
> {evidence}

**Beschreibung:** {description}

**Vorschlag:**
```{sprache}
{suggested_fix}
```

---

(weitere HIGH-Findings)

## 🟡 MEDIUM Priority
…

## 🟢 LOW Priority
…

---

## Hinweis

Dieser Audit-Lauf ist **read-only**. Die dokumentierten Vorschläge wurden
**nicht** im Code angewendet. Umsetzung und Deployment erfolgen manuell durch
das Theme-Team.
```

**Sortierung innerhalb jeder Severity-Sektion:**
1. nach `impact` absteigend (L > M > S)
2. bei Gleichstand: nach `effort` aufsteigend (S < M < L)
→ HIGH-Impact-Quick-Wins landen oben.

**Anker:** Pro Finding ein expliziter `<a id="{id-lowercase}"></a>` direkt vor der `###`-Überschrift, damit die TOC-Links stabil bleiben (Markdown-Auto-Anker sind sonst vom Titel abhängig).

**Code-Sprache im Vorschlags-Block:** wenn ableitbar (`.php` → php, `.css` → css, `.js` → javascript), sonst kein Sprach-Tag.

## 8. Session-Zusammenfassung

Am Ende **genau eine** Zeile in die Session ausgeben:

```
Audit fertig. X HIGH, Y MEDIUM, Z LOW. Report unter reports/FINDINGS-{datum}.md.
```

Keine weiteren Bewertungen, keine Diskussion einzelner Findings — die stehen im Report.

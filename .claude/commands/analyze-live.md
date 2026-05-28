---
description: Live-Re-Check — frische Live-Probe + Performance-Audit + Status-Check aller HIGH-Findings aus dem letzten Audit-Report.
argument-hint: (keine)
---

Du führst einen Live-Re-Check durch — typischer Use-Case: nach einem Deployment prüfen, ob sich die Live-Performance geändert hat und ob die kritischen Findings aus dem letzten Audit-Lauf erledigt sind.

Aufruf-Argumente: $ARGUMENTS (werden ignoriert)

## 1. Datum & Zielordner

Heutiges Datum im Format `YYYY-MM-DD`. Ziel-Artefakte: `reports/live/{datum}/`.

## 2. Frische Live-Probe — IMMER

Im Gegensatz zu `/analyze` läuft die Probe hier **immer**, auch wenn `summary.json` für heute schon existiert. Vorgehen:

- Wenn `reports/live/{datum}/summary.json` existiert: in einen Backup-Ordner verschieben (`reports/live/{datum}-pre-recheck/`), damit der vorige Stand erhalten bleibt.
- Führe `node scripts/probe-live.mjs` per Bash-Tool aus (foreground, Timeout bis 10 min).
- Wenn die Probe scheitert: Re-Check abbrechen und in der Session melden — ohne Live-Daten ist der Sinn dieses Commands hinfällig.

## 3. Letzten Audit-Report finden

Suche per `Glob` nach `reports/FINDINGS-*.json`, sortiere nach Datum absteigend, nimm den **jüngsten** (nicht den von heute, falls du heute schon `/analyze` gelaufen hast — sondern den jüngsten vor heute; nur falls heute keiner existiert, ist „kein Vorgänger" zulässig).

- Wenn kein Vorgänger-Report existiert: Re-Check macht nur den Performance-Lauf, ohne HIGH-Re-Check. Im Report-Header vermerken.
- Wenn einer existiert: filtere alle Findings mit `severity == "HIGH"` heraus. Diese Liste ist die **Re-Check-Liste**.

## 4. Subagents dispatchen

**In einer einzigen Nachricht** zwei Agent-Calls parallel:

### 4a. `performance-analyst`

Brief:
> Repo-Root ist das aktuelle Arbeitsverzeichnis.
> Frische Live-Artefakte unter `reports/live/{datum}/` — lies `summary.json` und alle `*.lighthouse.json` der heutigen Probe.
> Vergleiche, wenn möglich, mit dem vorigen Audit-Stand (`reports/live/{datum}-pre-recheck/` falls vorhanden, sonst älterer Tagesordner).
> Liefere Findings nach Skill `finding-format` mit Präfix `PERF-`. Sag im Header explizit, gegen welchen Vergleichsstand du auditierst.

### 4b. `recheck-orchestrator` (kein eigener Subagent — du als Orchestrator)

Du selbst (also der Command-Hauptlauf) übernimmst den HIGH-Re-Check. Pro Finding der Re-Check-Liste:

1. **Code-Findings** (mit `files` gesetzt): die genannten Dateien lesen und an den Stellen prüfen, ob der beschriebene Mangel noch da ist. Beispiele:
   - „`outline: none` in style.css:142" → in der aktuellen Datei nach dieser Regel grep.
   - „fehlendes `wp_body_open()` in header.php" → in header.php nach dem Aufruf grep.
2. **Live-Findings** (mit `url` gesetzt): in den frischen Live-Artefakten unter `reports/live/{datum}/` nach dem Symptom suchen — gerendertes HTML, Konsolen-Log, Network-Log, Screenshots.
3. **Mixed**: beide Quellen prüfen, strengeres Urteil gewinnt.

Status-Kategorien pro Re-checktem Finding:
- `still-present` — Mangel ist unverändert nachweisbar.
- `fixed` — Mangel ist nicht mehr nachweisbar; Code-Stelle gefixt oder Live-Output sauber.
- `partially-fixed` — teilweise erledigt (z. B. eine von drei betroffenen Stellen behoben).
- `cannot-determine` — Originalbeleg lässt sich nicht reproduzieren (z. B. URL existiert nicht mehr, Artefakt-Format hat sich geändert). Klar als Unsicherheit kennzeichnen.

## 5. Markdown-Report schreiben

Schreibe `reports/RECHECK-{datum}.md`. Struktur:

```markdown
# Re-Check — {datum}

**Geprüfte URL:** {baseUrl aus routes.json}
**Vergleichsbasis:** reports/FINDINGS-{vorheriges-datum}.md
**Frische Live-Artefakte:** reports/live/{datum}/

## Status-Übersicht

| Status | Anzahl |
|---|---|
| ✅ fixed             | … |
| 🟡 partially-fixed   | … |
| 🔴 still-present     | … |
| ⚪ cannot-determine  | … |

## HIGH-Re-Check

### {ID} — {Titel}

**Status:** {fixed | partially-fixed | still-present | cannot-determine}
**Original-Severity:** 🔴 HIGH
**Geprüft gegen:** `{file:line}` und/oder `{url}`

**Original-Evidence:**
> {evidence aus altem Report}

**Aktueller Befund:**
{Was du jetzt siehst — Zitat aus aktueller Datei/Live-HTML.}

**Bewertung:** {1–2 Sätze: warum dieser Status?}

---

(weitere Re-checks)

## Performance-Vergleich

(Zusammenfassung des performance-analyst-Outputs — neue Findings UND Veränderungen
gegenüber dem letzten Stand.)

{Markdown-Zusammenfassung des Subagents, gefolgt vom Finding-JSON-Block.}

---

## Hinweis

Re-Check ist **read-only**. Falls Findings als `fixed` oder `partially-fixed`
markiert sind, ist das nur eine Beobachtung — die formale Schließung im
Issue-Tracker liegt beim Theme-Team.
```

Sortierung der Re-Check-Sektion: `still-present` zuerst (das sind die Brandherde), dann `partially-fixed`, dann `cannot-determine`, dann `fixed`.

## 6. Session-Zusammenfassung

**Eine** Zeile am Ende:

```
Re-Check fertig. F fixed, P partially-fixed, S still-present, C cannot-determine. Report unter reports/RECHECK-{datum}.md.
```

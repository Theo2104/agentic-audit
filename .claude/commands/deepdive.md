---
description: Tiefenanalyse eines einzelnen Findings inkl. vergleichbarer Stellen im Repo und konkretem unified-diff-Patch-Vorschlag.
argument-hint: <FINDING-ID> (z. B. A11Y-3)
---

Du führst einen Deepdive zu **einem** Finding aus. Ziel: das Theme-Team bekommt zu diesem einen Befund eine Tiefenanalyse — vollständig gelesene Quelldateien, vergleichbare Stellen im Repo (Mustererkennung) und einen konkreten Patch-Vorschlag als unified-diff.

Aufruf-Argument: $ARGUMENTS (genau **eine** Finding-ID, z. B. `A11Y-3`, `PERF-1`, `UX-2`)

## 1. Argument prüfen

- Genau ein Argument erwartet, Format `{PREFIX}-{N}` mit PREFIX ∈ {UX, SEO, A11Y, PERF, CONTENT}.
- Wenn kein Argument oder falsches Format: in der Session melden, abbrechen.

## 2. Finding lokalisieren

- Per `Glob` alle `reports/FINDINGS-*.json` finden.
- Nach Datum absteigend sortieren, jüngste zuerst.
- Die jüngste Datei lesen, im `findings`-Array nach `id == ARGUMENTS` suchen.
- Wenn nicht gefunden: nächstältere Datei lesen, weitersuchen. (Findings altern; ältere Reports können noch nicht-erledigte Punkte enthalten.)
- Wenn in keinem Report gefunden: in der Session melden, abbrechen.

Notiere den Quell-Report (`reports/FINDINGS-{datum}.json`) — kommt in den Deepdive-Header.

## 3. Ursprungs-Subagent bestimmen

Anhand des ID-Präfixes:

| Präfix | Subagent |
|---|---|
| `UX-`     | `ux-analyst` |
| `SEO-`    | `seo-analyst` |
| `A11Y-`   | `a11y-analyst` |
| `PERF-`   | `performance-analyst` |
| `CONTENT-`| `content-analyst` |

## 4. Subagent delegieren

**Eine** Agent-Nachricht an den passenden Subagent. Wichtig: der Subagent hat **kein Write-Tool** und schreibt die Datei nicht selbst — er liefert den fertigen Markdown-Inhalt in seiner Antwort zurück, du als Orchestrator schreibst ihn dann in Schritt 5.

Brief (Finding wörtlich mitschicken, damit der Subagent kalt einsteigen kann):

> Repo-Root ist das aktuelle Arbeitsverzeichnis.
>
> Du machst einen **Deepdive** zu einem einzelnen Finding, das du (oder ein Vorgänger deines Typs) in einem früheren Audit-Lauf erzeugt hast. Hier das Finding:
>
> ```json
> {<vollständiges Finding-Objekt aus dem Report>}
> ```
>
> Aus dem Audit-Report: `reports/FINDINGS-{datum}.json` (Zeitstempel: {ts}).
>
> **Aufgaben:**
>
> 1. Lies alle in `files` genannten Dateien **vollständig**, nicht nur die zitierten Zeilen. Kontext um die Stelle herum ist oft entscheidend.
> 2. Suche im Repo nach **vergleichbaren Stellen** (gleiches Muster, gleiches Anti-Pattern). Beispiele: wenn das Finding ein fehlendes `esc_attr()` an einer Stelle moniert, grep nach allen `echo get_field(`-Aufrufen ohne Escape; wenn ein Heading-Hierarchie-Bruch in `single.php` gefunden wurde, prüfe `page.php`, `archive.php`, `front-page.php` auf dasselbe Muster.
> 3. Erstelle einen konkreten **Patch-Vorschlag** als unified-diff (Format `--- a/pfad\n+++ b/pfad\n@@ …`). Der Diff darf mehrere Dateien umfassen, wenn (2.) vergleichbare Stellen findet.
> 4. **Wende den Patch NICHT an.** Du hast keine Schreibrechte — der Diff ist ein Vorschlag im Report-Markdown.
>
> **Output-Form:**
>
> Antworte mit **genau einem** Markdown-Block, eingeleitet durch eine Zeile `=== DEEPDIVE-MARKDOWN START ===` und beendet durch `=== DEEPDIVE-MARKDOWN END ===`. Dazwischen der vollständige Inhalt der Deepdive-Datei in genau dieser Struktur:
>
> ```markdown
> # Deepdive: {ID} — {Titel des Findings}
>
> **Quell-Report:** reports/FINDINGS-{datum}.md
> **Original-Severity:** {HIGH/MEDIUM/LOW}
> **Domäne:** {UX/SEO/A11Y/PERF/CONTENT}
> {Wenn A11y:} **WCAG 2.2:** {wcag}
>
> ## Original-Befund
>
> {Beschreibung + Evidence aus dem Finding, wörtlich.}
>
> ## Kontext-Analyse
>
> {Was du beim vollständigen Lesen der Datei(en) gesehen hast — Aufbau,
> Abhängigkeiten, warum die Stelle so geschrieben wurde, wenn erkennbar.}
>
> ## Vergleichbare Stellen im Repo
>
> {Liste mit Pfad:Zeile. Pro Stelle 1–2 Sätze, ob das Muster dort identisch
> wiederkehrt oder eine Variante ist. Wenn keine vergleichbaren Stellen
> gefunden: ausdrücklich „keine weiteren Treffer" sagen — das ist auch ein
> Ergebnis.}
>
> ## Patch-Vorschlag
>
> ```diff
> --- a/wp-content/themes/2025/.../datei.php
> +++ b/wp-content/themes/2025/.../datei.php
> @@ -42,7 +42,7 @@
> -    <div onclick="toggleMenu()">…</div>
> +    <button type="button" aria-expanded="false" aria-controls="main-menu">…</button>
> ```
>
> {Wenn der Patch mehrere Dateien betrifft: mehrere Diff-Blöcke, einer pro Datei.}
>
> ## Test-Vorschlag
>
> {Wie das Team verifizieren kann, dass der Patch das Problem löst.
> Bei A11y: konkretes WCAG-Erfolgskriterium nachprüfen (axe / Tastatur-Test).
> Bei PERF: Lighthouse-Metrik vor/nach. Bei UX/CONTENT: visueller Check
> oder definierter Nutzerflow.}
>
> ## Hinweise zur Umsetzung
>
> {Eventuelle Stolperer: andere Templates, die mitziehen müssen; Caching-Effekte;
> Plugin-Konflikte; Reihenfolge in einer Deploy-Sitzung.}
> ```
>
> Außerhalb des `START`/`END`-Blocks darfst du eine kurze (max. 50 Wörter) Begleit-Notiz für den Orchestrator ausgeben — z. B. „Vergleichbare Stellen reichen über vier weitere Templates, Patch entsprechend umfassender." Diese Notiz landet nicht im Report.
>
> Halte dich an Skill `finding-format` für Begriffe wie Severity/Effort/Impact, aber liefere im Deepdive **kein** neues Finding-JSON — das ist ein Markdown-Report, kein Finding-Lauf.

## 5. Markdown-Datei schreiben (Orchestrator-Aufgabe)

- Extrahiere aus der Subagent-Antwort den Inhalt zwischen `=== DEEPDIVE-MARKDOWN START ===` und `=== DEEPDIVE-MARKDOWN END ===`.
- Wenn die Marker fehlen: dem Nutzer den gesamten Subagent-Output zeigen und melden, dass das Format nicht eingehalten wurde — **nichts** schreiben.
- Wenn die Marker da sind: stelle sicher, dass `reports/deepdives/` existiert (per `Bash mkdir -p` oder analog). Schreibe den extrahierten Inhalt nach `reports/deepdives/{ID}.md` (Write-Tool).

## 6. Bestätigung

Wenn die Datei geschrieben wurde — Session-Ausgabe, **genau** eine Zeile:

```
Deepdive {ID} fertig. Datei: reports/deepdives/{ID}.md.
```

Wenn nichts geschrieben werden konnte (fehlende Marker, Subagent-Fehler, IO-Fehler): in der Session den Grund nennen und den rohen Subagent-Output anzeigen, damit der Nutzer ihn manuell speichern kann.

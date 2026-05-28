---
name: finding-format
description: JSON-Schema, Severity-Regeln und ID-Konvention für strukturierte Audit-Findings. Triggert bei Erwähnung von "finding", "findings", "report", "severity", "audit-ergebnis", "audit-resultat" oder wenn ein Subagent Audit-Funde strukturiert ausgibt bzw. ein Report-Eintrag erstellt werden soll. Definiert Severity-Stufen (HIGH/MEDIUM/LOW), Effort/Impact-Skalen (S/M/L), Domänen-ID-Präfixe (UX-, SEO-, A11Y-, PERF-, CONTENT-) und liefert je ein Beispiel-Finding pro Schweregrad als Vorlage.
---

# Finding-Format — TechFair Example Audit

Jedes Audit-Finding **muss** diesem Format folgen. Reports sind nur dann
maschinenlesbar vergleichbar und über Audit-Runs hinweg deduplizierbar, wenn
die Struktur stabil bleibt.

## 1. JSON-Schema

```json
{
  "id": "DOMAIN-N",
  "severity": "HIGH|MEDIUM|LOW",
  "title": "Kurz, prägnant",
  "description": "Was und warum",
  "files": ["pfad:zeile"],
  "url": "optional Live-URL wo sichtbar",
  "evidence": "Zitat oder Beobachtung",
  "wcag": "optional, z.B. 1.4.3",
  "suggested_fix": "Konkret, mit Code-Snippet wenn sinnvoll",
  "effort": "S|M|L",
  "impact": "S|M|L"
}
```

### Feldbeschreibung

| Feld | Pflicht | Beschreibung |
|---|---|---|
| `id` | ja | Domänen-Präfix + fortlaufende Nummer im Report, z. B. `A11Y-3`. Innerhalb eines Reports eindeutig. |
| `severity` | ja | `HIGH` / `MEDIUM` / `LOW` — siehe Severity-Regeln. |
| `title` | ja | Eine Zeile, ≤ 80 Zeichen. Beschreibt **das Problem**, nicht den Fix. |
| `description` | ja | 1–3 Sätze: was ist falsch, warum ist es relevant, wen betrifft es. |
| `files` | ja* | Liste von `pfad/zur/datei.php:42`. *Mindestens `files` ODER `url` muss gesetzt sein. |
| `url` | ja* | Live-URL, an der das Finding reproduzierbar ist. |
| `evidence` | ja | Zitat aus dem Code, Konsolenmeldung, axe-Output, Screenshot-Beschreibung. Macht das Finding **überprüfbar**. |
| `wcag` | A11y-Pflicht | WCAG-2.2-Erfolgskriterium, z. B. `1.4.3`. Nur bei A11Y-Findings Pflicht. |
| `suggested_fix` | ja | Konkreter Vorschlag. Code-Snippet erlaubt — aber als **Vorschlag im Report**, nie als Edit. |
| `effort` | ja | `S` / `M` / `L` — Aufwand für die Umsetzung. |
| `impact` | ja | `S` / `M` / `L` — Wirkung auf Nutzer / Rechtskonformität / Performance. |

## 2. Severity-Regeln

Severity ist **nicht** Geschmackssache — sie folgt diesen Regeln:

| Stufe | Regel | Typische Beispiele |
|---|---|---|
| **HIGH** | Rechtliches Risiko, Sicherheitslücke, oder funktionaler Blocker für eine relevante Nutzergruppe. Muss vor dem nächsten Live-Deployment adressiert werden. | XSS, fehlende `esc_*()`-Escapes auf User-Input; A11y-Verstoß, der eine Nutzergruppe komplett aussperrt (Tastatur-Trap, kein Fokus sichtbar); fehlende Erklärung zur Barrierefreiheit; LCP > 4 s auf der Startseite; Login funktioniert nicht ohne JS. |
| **MEDIUM** | Spürbare Beeinträchtigung der Nutzung oder messbare Qualitätsminderung. Kein Blocker, aber sollte vor dem nächsten Event-Termin gefixt werden. | Kontrast 3.8:1 auf sekundären Buttons; fehlende `aria-expanded` auf Burger-Menü; CLS 0.15 durch nicht reservierte Bildhöhen; Heading-Hierarchie überspringt eine Ebene; `placeholder` als Label. |
| **LOW** | Politur, Konsistenz, „nice to have". Wirkt sich nicht spürbar auf Nutzung oder Recht aus, aber wertet die Seite erkennbar auf. | Inkonsistente Button-Stile zwischen Templates; doppelte `<h1>` auf einer Sub-Seite; ungenutzte CSS-Klassen; Bilder ohne `width`/`height` (aber mit korrekter Reservierung via CSS); Open-Graph-Beschreibung fehlt auf einzelner Seite. |

**Faustregel:** Wenn du zwischen HIGH und MEDIUM schwankst, frage „Würde
die Bundes-/Landesfachstelle Barrierefreiheit das beanstanden, wenn sie
heute auditiert?" — wenn ja, HIGH.

## 3. Effort / Impact

Beide auf der gleichen 3-stufigen Skala. Werden vom Triage-Schritt zur
Priorisierung verwendet (typisch: HIGH-Impact + S-Effort = Quick Win).

| Stufe | Effort | Impact |
|---|---|---|
| **S** | < 1 Stunde — einzelne Datei, lokaler CSS-/HTML-Fix, keine Migration. | Marginal — einzelne Seite, kleine Nutzergruppe, kosmetisch. |
| **M** | 1–4 Stunden — mehrere Templates, neue Partials, Test in zwei Browsern nötig. | Spürbar — mehrere Seiten oder eine Kern-Funktion betroffen. |
| **L** | > 4 Stunden — Cross-Cutting (alle Templates), Build-Pipeline / Asset-Refactor, oder externe Abstimmung (Plugin-Update, Hosting). | Groß — gesamte Seite, alle Nutzer, oder rechtlich kritischer Bereich. |

## 4. ID-Präfixe pro Domäne

Eindeutig pro Audit-Bereich, damit Findings über Reports hinweg sortierbar
bleiben:

| Präfix | Domäne |
|---|---|
| `A11Y-` | Accessibility — WCAG / BITV / EN 301 549. Pflichtfeld `wcag` setzen. |
| `UX-` | Interaktionsdesign, Informationsarchitektur, Formular-Flow, Mobile-Usability (außerhalb A11y). |
| `SEO-` | Meta-Tags, strukturierte Daten, Heading-Struktur (rein SEO-Sicht), Sitemap, robots.txt. |
| `PERF-` | Core Web Vitals, Asset-Größen, Render-Blocking, Caching, Bilderoptimierung. |
| `CONTENT-` | Texte, Bilder, Konsistenz, redaktionelle Fehler, veraltete Inhalte (z. B. Datum aus Vorjahr). |

Bei Überschneidung gewinnt die strengste Domäne: ein fehlendes `alt`-Attribut
ist **A11Y-**, nicht CONTENT-, auch wenn es inhaltlich um Texte geht.

Innerhalb eines Reports laufen die Nummern pro Präfix unabhängig: ein Report
kann `A11Y-1, A11Y-2, PERF-1, SEO-1, SEO-2` enthalten.

## 5. Beispiel-Findings (Vorlagen)

### HIGH-Beispiel

```json
{
  "id": "A11Y-1",
  "severity": "HIGH",
  "title": "Fokus-Indikator durch globales outline:none unterdrückt",
  "description": "Im Theme-Stylesheet wird der Browser-Standard-Fokusindikator für alle Elemente entfernt, ohne Ersatz. Tastatur-Nutzer verlieren die visuelle Spur, wo sie sich auf der Seite befinden. Betrifft alle interaktiven Elemente auf allen Seiten — vollständiger A11y-Blocker für Tastatur-Bedienung.",
  "files": ["wp-content/themes/2025/style.css:142"],
  "url": "https://www.example-techfair.org/",
  "evidence": "Regel `*:focus { outline: none; }` in style.css Zeile 142. Kein :focus-visible-Ersatz, kein boxShadow im Fokus-Zustand auf Buttons/Links beobachtet.",
  "wcag": "2.4.7",
  "suggested_fix": "Globale outline:none-Regel entfernen. Stattdessen :focus-visible mit min. 3:1-Kontrast setzen, z. B.:\n\n:focus-visible {\n  outline: 2px solid #0057b7;\n  outline-offset: 2px;\n}",
  "effort": "S",
  "impact": "L"
}
```

### MEDIUM-Beispiel

```json
{
  "id": "PERF-2",
  "severity": "MEDIUM",
  "title": "Hero-Bild ohne width/height verursacht Layout-Shift",
  "description": "Das Hero-Bild auf der Startseite wird ohne intrinsische Maße ausgeliefert, der Browser kann den Platz vor dem Bildladen nicht reservieren. Folge: CLS 0.18 (gemessen Lighthouse Mobile), spürbarer Inhalts-Sprung beim Erstaufruf.",
  "files": ["wp-content/themes/2025/template-parts/hero.php:8"],
  "url": "https://www.example-techfair.org/",
  "evidence": "Lighthouse-Report 2026-05-27, CLS = 0.18 (Schwelle 'gut' < 0.1). Element `<img class=\"hero-img\" src=\"…\">` ohne width/height-Attribute im HTML-Output.",
  "suggested_fix": "Im Template width/height aus dem Attachment ziehen, z. B.:\n\n<?php echo wp_get_attachment_image( $hero_id, 'full', false, [ 'class' => 'hero-img', 'fetchpriority' => 'high' ] ); ?>\n\nwp_get_attachment_image() liefert width/height automatisch.",
  "effort": "S",
  "impact": "M"
}
```

### LOW-Beispiel

```json
{
  "id": "CONTENT-3",
  "severity": "LOW",
  "title": "Footer zeigt veraltetes Copyright-Jahr 2024",
  "description": "Im Footer steht hartkodiert '© 2024 TechFair Example'. Wirkt auf Besucher, als wäre die Seite nicht gepflegt. Reines Politur-Finding ohne funktionale Auswirkung.",
  "files": ["wp-content/themes/2025/footer.php:23"],
  "url": "https://www.example-techfair.org/",
  "evidence": "Im Footer-Template steht `<p>&copy; 2024 TechFair Example</p>` (Zeile 23).",
  "suggested_fix": "Jahr dynamisch ausgeben:\n\n<p>&copy; <?php echo esc_html( date_i18n( 'Y' ) ); ?> TechFair Example</p>",
  "effort": "S",
  "impact": "S"
}
```

## 6. Anti-Patterns — was ein Finding nicht ist

- **Keine Vermutungen ohne Evidence.** „Vermutlich gibt es einen Fokus-Bug" ist
  kein Finding, sondern eine TODO-Notiz.
- **Kein Code-Patch im Repo.** `suggested_fix` ist Text im Report; der
  Audit-Mode ist read-only (siehe [CLAUDE.md](../../../CLAUDE.md) §3).
- **Keine Sammel-Findings.** „Diverse Kontrast-Probleme im Footer" → besser
  ein Finding pro betroffenem Selektor, sonst kann das Team es nicht abarbeiten.
- **Keine personenbezogenen Daten in `evidence`.** Echte User-E-Mails,
  Session-Cookies, Klarnamen → durch `<user@example.com>` ersetzen.
- **Kein WCAG-Mapping bei Nicht-A11y-Findings.** `wcag` bleibt leer/weg bei
  UX-/SEO-/PERF-/CONTENT-Findings, sonst verwässert es die A11y-Statistik.

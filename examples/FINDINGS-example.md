# Audit-Report — Beispiel (fiktiv)

> **Hinweis:** Dieser Report enthält **ausschließlich erfundene Daten** für eine
> nicht existierende Konferenz-Seite („TechFair Example 2026"). Er demonstriert
> das Output-Format des Audit-Systems. Echte Audit-Ergebnisse werden aus
> Vertraulichkeitsgründen nicht veröffentlicht.

**Geprüfte URL:** https://www.example-techfair.org (fiktiv)
**Scope:** full-theme
**Live-Artefakte:** `reports/live/2026-01-15/`
**WordPress-Version:** 6.x

## Übersicht

| Severity   | UX | SEO | A11Y | PERF | CONTENT | Σ     |
|------------|---:|----:|-----:|-----:|--------:|------:|
| 🔴 HIGH    | 0  | 0   | 2    | 0    | 0       | **2** |
| 🟡 MEDIUM  | 0  | 1   | 0    | 1    | 0       | **2** |
| 🟢 LOW     | 0  | 0   | 0    | 0    | 1       | **1** |
| **Σ**      | 0  | 1   | 2    | 1    | 1       | **5** |

## 🔴 HIGH Priority

<a id="a11y-1"></a>
### A11Y-1 — Hero- und Sponsor-Bilder ohne alt-Attribut

**Severity:** 🔴 HIGH · **Effort:** M · **Impact:** L
**WCAG 2.2:** 1.1.1

**Betroffen:** `template-parts/hero.php:12`, `template-parts/sponsors.php:40` · https://www.example-techfair.org/

**Evidence:**
> Lighthouse `image-alt` fail (impact: critical). Beispiel: `<img src="/wp-content/uploads/hero.jpg">` ohne alt-Attribut.

**Beschreibung:** Informationstragende Bilder werden ohne alt-Attribut ausgegeben. Screenreader-Nutzer erhalten keinen Bildinhalt; auf einer öffentlich-rechtlichen Seite ist das nach BITV 2.0 beanstandungsfähig.

**Vorschlag:**
```php
<img src="…" alt="<?php echo esc_attr( get_the_title() ); ?>">  // informativ
<img src="…" alt="" aria-hidden="true">                          // dekorativ
```

---

<a id="a11y-2"></a>
### A11Y-2 — Sekundär-Buttons mit Kontrast 2.9:1 — fails WCAG 1.4.3 AA

**Severity:** 🔴 HIGH · **Effort:** S · **Impact:** L
**WCAG 2.2:** 1.4.3

**Betroffen:** `assets/css/main.css:210` · https://www.example-techfair.org/program

**Evidence:**
> Lighthouse `color-contrast`: foreground #9aa0a6, background #ffffff, ratio 2.85, expected 4.5.

**Beschreibung:** Die hellgraue Button-Schrift auf weißem Grund erreicht nur 2.9:1 (Pflicht 4.5:1). Betrifft alle sekundären CTAs.

**Vorschlag:**
```css
.btn-secondary { color: #5f6368; } /* 5.74:1 */
```

---

## 🟡 MEDIUM Priority

<a id="perf-1"></a>
### PERF-1 — Hero-Bild als 3,2-MB-JPG ohne moderne Bildformate

**Severity:** 🟡 MEDIUM · **Effort:** S · **Impact:** M

**Betroffen:** `template-parts/hero.php:12` · https://www.example-techfair.org/

**Evidence:**
> Lighthouse `modern-image-formats` Est savings 2,1 MiB; LCP mobil 4,8 s.

**Beschreibung:** Das Above-the-Fold-Hero-Bild ist ein unkomprimiertes JPG ohne WebP/AVIF-Variante und ohne srcset. Dominiert LCP auf langsamen Verbindungen.

**Vorschlag:** Hero als WebP exportieren, via `wp_get_attachment_image()` mit sizes/srcset, `fetchpriority="high"` und kein `loading="lazy"` für das LCP-Bild.

---

<a id="seo-1"></a>
### SEO-1 — Identische Meta-Description auf allen Unterseiten

**Severity:** 🟡 MEDIUM · **Effort:** S · **Impact:** M

**Betroffen:** `header.php:18` · https://www.example-techfair.org/projects

**Evidence:**
> Alle gemessenen Routen zeigen `content="TechFair Example 2026 — Die Konferenz."` im `<meta name="description">`.

**Beschreibung:** Jede Seite liefert dieselbe generische Meta-Description. Suchmaschinen können die Seiten nicht differenzieren.

**Vorschlag:** Pro Seite eine individuelle Description (≤155 Zeichen) pflegen, idealerweise über ein SEO-Plugin oder ein ACF-Feld je Seite.

---

## 🟢 LOW Priority

<a id="content-1"></a>
### CONTENT-1 — Primärer CTA „Senden" ist unspezifisch

**Severity:** 🟢 LOW · **Effort:** S · **Impact:** S

**Betroffen:** `page-register.php:64` · https://www.example-techfair.org/login

**Evidence:**
> `<button type="submit">Senden</button>` ohne Bezug zur Aktion.

**Beschreibung:** Der Haupt-Button des Anmeldeformulars heißt nur „Senden". Konkrete Microcopy verbessert Verständlichkeit und Conversion.

**Vorschlag:** Button-Text auf die konkrete Aktion umstellen, z. B. „Jetzt anmelden" oder „Ticket sichern".

---

## Hinweis

Dieser Audit-Lauf ist **read-only**. Die dokumentierten Vorschläge wurden nicht im
Code angewendet. (Beispiel-Report mit fiktiven Daten.)

---
name: wcag-checklist
description: WCAG 2.2 AA Pflicht-Erfolgskriterien mit BITV 2.0 / EN 301 549 V3.2.1 Mapping für öffentliche Stellen. Triggert proaktiv bei Erwähnung von "accessibility", "a11y", "WCAG", "barrierefrei", "Barrierefreiheit", "BITV", "EN 301 549", "screen reader", "Tastaturbedienung", "Kontrast" oder bei jeder Aufgabe, die Barrierefreiheit prüft, bewertet oder Findings dazu erzeugt. Liefert Erfolgskriterien mit schlechten/guten Code-Beispielen, BITV-Pflichtinhalte für die Erklärung zur Barrierefreiheit und WordPress-spezifische Stolperfallen.
---

# WCAG 2.2 AA Checkliste — TechFair Example

## 1. Rechtlicher Rahmen

TechFair Example wird von einer **öffentlichen Hochschule** betrieben, also einer
**öffentlichen Stelle eines Bundeslandes**. Damit gelten verpflichtend:

| Norm | Bedeutung |
|---|---|
| **BITV 2.0** | Barrierefreie-Informationstechnik-Verordnung — deutscher Rechtsrahmen für Behörden-Websites. Verweist technisch auf EN 301 549. |
| **EN 301 549 V3.2.1** | Europäische Norm. Übernimmt für Webinhalte WCAG 2.1 AA als Pflicht; WCAG 2.2 wird in V4 übernommen — wir auditieren bereits gegen 2.2 AA. |
| **WCAG 2.2 Level AA** | Technische Erfolgskriterien des W3C. Grundlage aller Findings. |

**Konsequenz für das Audit:** A11y-Mängel sind nicht „nice to have", sondern
können Anlass für Beschwerden bei der **jeweiligen Landesfachstelle für
Barrierefreiheit** oder bei der **Bundesfachstelle Barrierefreiheit** sein.
Jedes A11y-Finding muss daher gegen ein konkretes WCAG-2.2-Erfolgskriterium
gemappt werden (Feld `wcag` im Finding-Schema).

## 2. Pflicht-Erfolgskriterien

Für jedes Kriterium: Kurzbeschreibung, **schlechtes Beispiel** (häufig im
WordPress-Theme-Output), **gutes Beispiel** (Soll-Zustand).

### 1.1.1 Nicht-Text-Inhalte (Level A)

Informationstragende Bilder brauchen einen Alt-Text. Dekorative Bilder bekommen
`alt=""`, damit Screenreader sie überspringen.

**Schlecht:**
```html
<img src="/wp-content/uploads/2026/logo.png">
<img src="/wp-content/uploads/2026/deko-line.svg" alt="Dekorative Linie">
```

**Gut:**
```html
<img src="/wp-content/uploads/2026/logo.png"
     alt="TechFair Example — Konferenz der Beispiel-Hochschule">
<img src="/wp-content/uploads/2026/deko-line.svg" alt="" aria-hidden="true">
```

### 1.3.1 Info und Beziehungen (Level A)

Struktur durch semantisches HTML, nicht durch CSS-Klassen vortäuschen. Listen
sind `<ul>`/`<ol>`, Überschriften sind `<h1>`–`<h6>`, Tabellen brauchen `<th>`.

**Schlecht:**
```html
<div class="heading-big">Aktuelle Challenges</div>
<div class="list">
  <div class="list-item">Challenge A</div>
  <div class="list-item">Challenge B</div>
</div>
```

**Gut:**
```html
<h2>Aktuelle Challenges</h2>
<ul>
  <li>Challenge A</li>
  <li>Challenge B</li>
</ul>
```

### 1.4.3 Kontrast (Minimum) (Level AA)

Text zu Hintergrund mindestens **4.5:1**, großer Text (≥18pt oder ≥14pt bold)
mindestens **3:1**. Gilt auch für Text in Bildern.

**Schlecht:**
```css
.btn-secondary { color: #9aa0a6; background: #ffffff; } /* 2.85:1 — fail */
```

**Gut:**
```css
.btn-secondary { color: #5f6368; background: #ffffff; } /* 5.74:1 — pass */
```

### 1.4.10 Reflow (Level AA)

Inhalt muss bei **320 CSS-Pixel Breite** ohne horizontales Scrollen lesbar
sein (außer für Inhalte, die 2D-Layout zwingend brauchen wie Karten/Tabellen).
Heißt: keine festen Pixel-Breiten an Containern, kein `min-width` auf `body`.

**Schlecht:**
```css
.container { width: 1280px; }
.hero { min-width: 1024px; }
```

**Gut:**
```css
.container { max-width: 1280px; width: 100%; padding-inline: clamp(1rem, 4vw, 2rem); }
.hero { width: 100%; }
```

### 1.4.11 Nicht-Text-Kontrast (Level AA)

UI-Komponenten (Buttons, Form-Controls, Icons mit Bedeutung) und Grafiken zur
Informationsvermittlung brauchen **3:1** Kontrast gegen angrenzende Farben.
Betrifft besonders Fokus-Indikatoren und Input-Borders.

**Schlecht:**
```css
input { border: 1px solid #e0e0e0; background: #ffffff; } /* 1.18:1 — fail */
```

**Gut:**
```css
input { border: 1px solid #707070; background: #ffffff; } /* 4.48:1 — pass */
```

### 2.1.1 Tastatur (Level A)

Jede Funktion muss mit der Tastatur erreichbar sein. Custom-Controls
(`<div onclick>`) sind hier der Klassiker für Verstöße.

**Schlecht:**
```html
<div class="menu-toggle" onclick="toggleMenu()">☰</div>
```

**Gut:**
```html
<button type="button" class="menu-toggle"
        aria-expanded="false" aria-controls="main-menu">
  <span class="screen-reader-text">Menü öffnen</span>
  <span aria-hidden="true">☰</span>
</button>
```

### 2.4.4 Linkzweck (Im Kontext) (Level A)

Linktext muss den Zweck erkennbar machen — allein oder zusammen mit dem
umgebenden Kontext. „Hier klicken" / „mehr" reichen nicht.

**Schlecht:**
```html
<p>Infos zur Konferenz TechFair Example am 25. Juni 2026. <a href="/event">Mehr</a></p>
```

**Gut:**
```html
<p>Infos zur Konferenz TechFair Example am 25. Juni 2026.
   <a href="/event">Programm und Anmeldung zur TechFair Example 2026</a>.</p>
```

### 2.4.6 Überschriften und Beschriftungen (Level AA)

Überschriften und Labels müssen Thema bzw. Zweck beschreiben. Reihenfolge muss
hierarchisch sein (keine `<h4>` direkt nach `<h2>`).

**Schlecht:**
```html
<h1>TechFair Example</h1>
<h4>Über uns</h4>
<h2>Aktuelles</h2>
<h2>Aktuelles</h2>   <!-- doppelt, unklar -->
```

**Gut:**
```html
<h1>TechFair Example 2026 — Konferenz der Beispiel-Hochschule</h1>
<h2>Über die Veranstaltung</h2>
<h2>Aktuelle Challenges</h2>
<h2>Anmeldung</h2>
```

### 2.4.7 Fokus sichtbar (Level AA)

Tastatur-Fokus muss sichtbar sein. `outline: none` ohne Ersatz ist ein
sofortiger Fail. Im Theme oft in `style.css` oder Block-Stylesheets versteckt.

**Schlecht:**
```css
*:focus { outline: none; }
button:focus { outline: 0; }
```

**Gut:**
```css
:focus-visible {
  outline: 2px solid #0057b7;
  outline-offset: 2px;
  border-radius: 2px;
}
```

### 2.5.8 Zielgröße (Minimum) (Level AA, **neu in WCAG 2.2**)

Interaktive Ziele mindestens **24×24 CSS-Pixel** (Ausnahmen: Inline-Links in
Fließtext, äquivalente Bedienung anders erreichbar). Häufiger Verstoß: kleine
Social-Icons im Footer, dichte Pagination, Close-Buttons in Modals.

**Schlecht:**
```css
.pagination a { padding: 2px 4px; font-size: 12px; } /* ~18×16 px */
```

**Gut:**
```css
.pagination a {
  min-inline-size: 24px;
  min-block-size: 24px;
  padding: 6px 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
```

### 3.3.2 Beschriftungen oder Anweisungen (Level A)

Eingabefelder brauchen sichtbare Labels. `placeholder` ist **kein** Label —
er verschwindet beim Tippen und hat oft schlechten Kontrast.

**Schlecht:**
```html
<input type="email" placeholder="E-Mail">
```

**Gut:**
```html
<label for="reg-email">E-Mail-Adresse</label>
<input id="reg-email" type="email" name="email" autocomplete="email" required>
```

### 4.1.2 Name, Rolle, Wert (Level A)

Jede UI-Komponente braucht maschinenlesbar: einen **Namen** (Label), eine
**Rolle** (was bin ich) und einen **Zustand/Wert**. Custom-Dropdowns, Tabs,
Accordions ohne ARIA sind hier der Klassiker.

**Schlecht:**
```html
<div class="accordion">
  <div class="accordion-head">FAQ-Frage</div>
  <div class="accordion-body" hidden>Antwort…</div>
</div>
```

**Gut:**
```html
<h3>
  <button type="button"
          aria-expanded="false"
          aria-controls="faq-1-panel"
          id="faq-1-trigger">
    FAQ-Frage
  </button>
</h3>
<div id="faq-1-panel" role="region" aria-labelledby="faq-1-trigger" hidden>
  Antwort…
</div>
```

## 3. BITV-spezifische Zusatzanforderungen

Über WCAG hinaus verlangt **§ 12 BITV 2.0** eine öffentlich zugängliche
**„Erklärung zur Barrierefreiheit"**. Sie muss leicht auffindbar sein
(üblich: Footer-Link) und folgende Pflichtinhalte enthalten:

| Pflichtinhalt | Beschreibung |
|---|---|
| **Stand der Vereinbarkeit** | „vollständig / teilweise / nicht vereinbar" mit BITV 2.0. Pauschale „barrierefrei" ohne Beleg ist nicht zulässig. |
| **Nicht barrierefreie Inhalte** | Welche Bereiche/Elemente sind nicht barrierefrei? Konkret benennen (z. B. „PDF-Programmflyer 2025 ist nicht maschinenlesbar"). |
| **Begründung / Unverhältnismäßigkeit** | Wenn etwas nicht barrierefrei ist, warum? Berufung auf „unverhältnismäßige Belastung" muss begründet werden. |
| **Datum der Erstellung / letzten Überprüfung** | Erklärung muss **mindestens jährlich** überprüft werden. |
| **Feedback-Mechanismus** | Kontaktmöglichkeit (Name/E-Mail/Formular) für Barrieren-Meldungen. Antwortpflicht. |
| **Schlichtungsverfahren** | Hinweis auf die **Schlichtungsstelle nach § 16 BGG** beim Beauftragten der Bundesregierung für die Belange von Menschen mit Behinderungen, inkl. Kontaktdaten. Je nach Bundesland zusätzlich Hinweis auf die **jeweilige Landesfachstelle für Barrierefreiheit**. |

**Audit-Check:** Existiert auf `https://www.example-techfair.org/erklaerung-zur-barrierefreiheit`
(oder vergleichbarer URL) eine solche Erklärung? Sind alle Pflichtinhalte
vorhanden? Ist sie vom Footer aus jeder Seite erreichbar?

## 4. WordPress-spezifische Stolperfallen

Wiederkehrende Muster im WordPress-Theme-Code, die A11y brechen:

### 4.1 `wp_body_open()` fehlt

Wenn `wp_body_open()` direkt nach `<body>` fehlt, können Plugins (auch
A11y-Plugins) keine Skip-Links oder ARIA-Landmarks injizieren.

**Prüfen:** `header.php` → muss `<?php wp_body_open(); ?>` direkt nach `<body>` haben.

### 4.2 Skip-Link fehlt oder versteckt

Erste fokussierbare Element auf jeder Seite sollte ein „Zum Inhalt springen"-
Link sein, der bei Fokus sichtbar wird.

**Pattern (Soll):**
```html
<a class="skip-link screen-reader-text" href="#main">Zum Inhalt springen</a>
```
mit CSS, das bei `:focus` sichtbar macht — nicht nur `display: none`.

### 4.3 Gutenberg-Block-Output

Custom Blocks im Theme erzeugen oft `<div>`-Suppen ohne semantische Tags.
Prüfen ob `block.json` `supports.html: false` setzt und ob der Render-Output
echte Landmarks (`<section>`, `<article>`, `<nav>`) und korrekte
Heading-Hierarchie liefert.

### 4.4 `the_content()` ohne Escape von Custom-Feldern

ACF/Meta-Feld-Output ohne `esc_html()`, `esc_attr()` oder `esc_url()` bricht
nicht primär A11y, aber häufig die HTML-Validität — was Screenreader-Parsing
beeinträchtigen kann.

**Schlecht:**
```php
<img src="<?php echo get_field('hero_image'); ?>" alt="<?php echo get_field('hero_alt'); ?>">
```

**Gut:**
```php
<img src="<?php echo esc_url( get_field('hero_image') ); ?>"
     alt="<?php echo esc_attr( get_field('hero_alt') ); ?>">
```

### 4.5 `wp_nav_menu` mit eigenem Walker

Custom-Walker erzeugen oft kaputtes ARIA: `aria-expanded` wird nie aktualisiert,
Submenüs sind `<div>` statt `<ul>`, Hover-only-Aufklappen ohne Tastatur-Support.
Bei jedem Theme mit Custom-Walker manuell prüfen.

### 4.6 Login-/Registrierungs-Formulare

WordPress-Default-Login (`wp-login.php`) ist meist ok; Custom-Login-Templates
im Theme oft nicht: fehlende Labels, `placeholder` als Label, keine
`autocomplete`-Hints, Fehlermeldungen ohne `aria-live` oder
`aria-describedby`-Verknüpfung zum Feld.

### 4.7 Color-Picker im Customizer ≠ getesteter Kontrast

Wenn Theme-Optionen Farben per Customizer einstellbar machen, garantiert das
nicht, dass alle Kombinationen 4.5:1 erreichen. Audit muss die **tatsächlich
auf der Live-Site gesetzten** Werte prüfen, nicht die Defaults.

## 5. Audit-Workflow für A11y-Findings

1. **Automatisiert vorscannen:** axe-core / Lighthouse / Wave gegen jede
   Template-Variante (Startseite, Single-Post, Login, my-profile,
   Challenge-Erstellung).
2. **Manuell verifizieren:** Tab-Reihenfolge per Tastatur, Screenreader-Test
   (NVDA + Firefox, VoiceOver + Safari), 320px-Viewport.
3. **Code-Ursache zurückführen:** Jedes A11y-Finding muss auf eine Datei im
   `wp-content/themes/2025/` zeigen — sonst kann das Team es nicht fixen.
4. **Finding nach [[finding-format]] schreiben** mit `wcag`-Feld gesetzt.

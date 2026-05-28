# Agentic WCAG / BITV Audit System

🇬🇧 English · [🇩🇪 Deutsch](README.de.md)

[![Tests](https://github.com/Theo2104/agentic-audit/actions/workflows/test.yml/badge.svg)](https://github.com/Theo2104/agentic-audit/actions/workflows/test.yml)

A **multi-agent system** that audits WordPress websites for **accessibility (WCAG 2.2 AA), SEO, performance, UX, and content quality** — built on [Claude Code](https://docs.claude.com/en/docs/claude-code).

It was developed in the context of a real accessibility audit of a German public-sector WordPress site, which is legally bound by **BITV 2.0 / EN 301 549**. The framework itself is generic and works against any WordPress site (and, for most checks, any website).

> **Confidentiality note.** This repository contains only the *audit system* — the agents, skills, commands, and the live-probe tooling. The crawled HTML, screenshots, Lighthouse data, and the **actual findings** of the audited production site are intentionally **excluded** (see `.gitignore`). The [`examples/`](examples/) folder demonstrates the output format with **fictional** data.

---

## Why

Public bodies in Germany must comply with **BITV 2.0**, which references **EN 301 549 / WCAG 2.2 AA**. Manual accessibility audits are slow, inconsistent, and rarely map findings back to the exact success criterion a complaint would cite. This system runs a **reproducible, multi-perspective audit** and produces a **prioritized, machine-readable report** in which every accessibility finding is mapped to a concrete WCAG 2.2 success criterion — and every finding carries a severity, an effort estimate, and an impact estimate for triage.

## Architecture

```mermaid
flowchart TD
    R[scripts/routes.json] --> P[scripts/probe-live.mjs<br/>Playwright + Lighthouse]
    P --> A[reports/live/&lt;date&gt;/<br/>HTML · screenshots · console · network · lighthouse]
    A --> O{/analyze orchestrator}
    O --> X1[ux-analyst]
    O --> X2[seo-analyst]
    O --> X3[a11y-analyst]
    O --> X4[performance-analyst]
    O --> X5[content-analyst]
    X1 & X2 & X3 & X4 & X5 --> M[merge + prioritize]
    M --> F[FINDINGS-&lt;date&gt;.json + .md]
    S[skills:<br/>wcag-checklist · finding-format] -.-> X1
    S -.-> X3
```

Four layers:

1. **Live capture** — a Playwright/Node script visits a configurable list of routes in desktop and mobile viewports, respects `robots.txt`, and saves per page a screenshot, the rendered HTML, console + network logs, and a Lighthouse report.
2. **Five specialist agents** — one each for UX, SEO, accessibility, performance, and content. Each is **strictly read-only** (`Read / Glob / Grep / Bash` only), auto-triggers on its keywords, and owns a clearly delimited scope with cross-references to the others.
3. **Two shared skills** — a `wcag-checklist` (success criteria + the §12 BITV mandatory contents of an accessibility statement) and a `finding-format` (one JSON schema with severity / effort / impact scales and per-domain ID prefixes).
4. **Three orchestration commands** — `/analyze` (full audit), `/analyze-live` (re-check of critical findings after a deployment), `/deepdive` (deep analysis of a single finding incl. a concrete patch suggestion as a diff).

## Repository layout

```
.claude/
  agents/                  5 read-only specialist sub-agents
    ux-analyst.md
    seo-analyst.md
    a11y-analyst.md
    performance-analyst.md
    content-analyst.md
  skills/
    wcag-checklist/        WCAG 2.2 AA criteria + BITV §12 + WordPress pitfalls
    finding-format/        JSON schema, severity & effort/impact rules, ID prefixes
  commands/
    analyze.md             full audit: probe + 5 agents in parallel -> merged report
    analyze-live.md        fresh probe + perf re-check + status of prior HIGH findings
    deepdive.md            deep-dive on one finding -> unified-diff patch proposal
scripts/
  probe-live.mjs           Playwright + Lighthouse live-capture (read-only)
  probe-live.test.mjs      unit tests for the robots.txt parser et al.
  routes.example.json      template route/viewport config
examples/
  FINDINGS-example.json    fictional sample output (schema demo)
  FINDINGS-example.md      fictional sample report
```

## The agents

| Agent | Domain | ID prefix |
|---|---|---|
| `ux-analyst` | layout, navigation, CTA placement, mobile behaviour | `UX-` |
| `seo-analyst` | meta tags, headings (crawl view), sitemap, JSON-LD, robots.txt | `SEO-` |
| `a11y-analyst` | WCAG 2.2 AA, BITV 2.0 / EN 301 549, §12 accessibility statement | `A11Y-` |
| `performance-analyst` | Core Web Vitals, asset sizes, render-blocking, caching | `PERF-` |
| `content-analyst` | clarity, tone, form/address consistency, microcopy | `CONTENT-` |

Each agent emits a short Markdown summary followed by a JSON block of findings. The agents never modify code — they document.

## The skills

- **`wcag-checklist`** — the twelve most important WCAG 2.2 AA success criteria with bad/good code examples, the mandatory contents of a BITV §12 accessibility statement, and recurring WordPress accessibility pitfalls (`wp_body_open()`, skip links, Gutenberg output, unescaped custom fields, …).
- **`finding-format`** — the canonical finding schema, the severity rules (HIGH = legal/security/blocker, MEDIUM = noticeable impairment, LOW = polish), the effort/impact scale (S/M/L), and the per-domain ID prefixes.

## The commands

| Command | Purpose | Output |
|---|---|---|
| `/analyze` | Full audit across all five domains (optional live probe) | `reports/FINDINGS-<date>.{md,json}` |
| `/analyze-live` | Fresh probe + performance audit + re-check of the last run's HIGH findings | `reports/RECHECK-<date>.md` |
| `/deepdive <ID>` | Deep analysis of one finding incl. unified-diff patch proposal | `reports/deepdives/<ID>.md` |

## Running the live probe

**Prerequisites:** Node.js 18+.

```bash
npm install
npx playwright install chromium     # downloads the headless browser
cp scripts/routes.example.json scripts/routes.json   # then edit baseUrl + routes
npm run probe                       # writes artifacts to reports/live/<date>/
```

Lighthouse runs are optional — if `lighthouse` is available it is used, otherwise those steps are skipped with a warning. The probe is **read-only**: it only reads the target site, respecting `robots.txt`, with a polite delay between requests.

### Tests

The pure helper functions of the live probe — most notably the **`robots.txt` parser** (group selection, `*`/`$` wildcard matching, longest-match rule resolution) — are covered by unit tests:

```bash
npm test            # node --test, no Playwright/Lighthouse needed
```

## Output format

Every finding follows the `finding-format` schema:

```json
{
  "id": "A11Y-2",
  "severity": "HIGH",
  "title": "Secondary buttons at 2.9:1 contrast",
  "description": "…",
  "files": ["assets/css/main.css:210"],
  "url": "https://…/program",
  "evidence": "Lighthouse color-contrast: ratio 2.85, expected 4.5",
  "wcag": "1.4.3",
  "suggested_fix": ".btn-secondary { color: #5f6368; }",
  "effort": "S",
  "impact": "L"
}
```

See [`examples/FINDINGS-example.md`](examples/FINDINGS-example.md) for a full (fictional) sample report, sorted by severity and, within each tier, by impact ↓ / effort ↑ so high-impact quick wins surface first.

## Design principles

- **Strict read-only separation** — agents document, they never change code. Reports are written by the orchestrator, not by the sub-agents.
- **Normative compliance mapping** — every accessibility finding is tied to a concrete WCAG 2.2 success criterion, ready for a BITV complaint context.
- **Reproducible & machine-readable** — JSON for tooling, a prioritized Markdown report for humans.
- **Separation of concerns** — five narrow agents with explicit cross-references beat one monolithic prompt.

## Tech stack

Claude Code (sub-agents, skills, slash commands) · Node.js (ESM) · Playwright · Lighthouse.

> Built on Claude Code's native primitives — **not** on the Model Context Protocol (MCP).

## License

[MIT](LICENSE)

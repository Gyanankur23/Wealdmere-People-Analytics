# Wealdmere People Analytics

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Recharts](https://img.shields.io/badge/Recharts-2-22B5BF?logo=recharts&logoColor=white)](https://recharts.org)
[![Build](https://img.shields.io/badge/build-passing-brightgreen)]()

A multi-page, interactive people-analytics dashboard built for the **DataDNA December 2026 challenge** — *Wealdmere Group: Year-End Review (Jan 2024 – Sep 2026)*. It evaluates the Store Rota & Pay Reset, pinpoints where the business loses people, benchmarks recruitment channels, analyses sickness absence, and explains the gender pay gap — all computed client-side from the raw challenge CSVs.

> **Synthetic data.** Wealdmere Group is a fictional UK retailer. All figures are simulated for the DataDNA December 2026 challenge and are not evidence about any real organisation.

## Features

- **9 analytical pages** covering the full brief: executive overview, reset evaluation, retention, recruitment, absence, pay equity, engagement, the 2027 people plan, and methodology.
- **Global filter bar** — period (Pre-Reset / Transition / Post-Reset), site type, region, store format, job family, grade and gender filters re-compute every KPI and chart on every page.
- **Working interactions** — scope toggles, chart drill-downs, a site absence modal, a reorderable/persistable priorities board, and CSV / Markdown exports.
- **Methodology transparency** — every headline number maps to a documented measure (turnover without a leaver flag, median pay gap at a month-end snapshot, eNPS, median time-to-fill) with the synthetic-data footer on every page.

## Screenshots

| Executive Overview | The Reset |
|---|---|
| ![Executive Overview](screenshots/overview.png) | ![The Reset](screenshots/reset.png) |

| People Loss | Recruitment |
|---|---|
| ![People Loss](screenshots/retention.png) | ![Recruitment](screenshots/recruitment.png) |

| Absence | Pay & Equity |
|---|---|
| ![Absence](screenshots/absence.png) | ![Pay & Equity](screenshots/pay.png) |

| Engagement | 2027 People Plan |
|---|---|
| ![Engagement](screenshots/engagement.png) | ![2027 People Plan](screenshots/plan.png) |

| Methodology | |
|---|---|
| ![Methodology](screenshots/method.png) | |

## Pages

| Route | Page | Highlights |
|---|---|---|
| `/` | Executive Overview | KPI cards with sparklines, reset verdict banner, risks & opportunities, CSV export |
| `/reset` | The Reset | Store vs non-store turnover, leaver reasons, eNPS waves, eNPS–turnover scatter, store delta table |
| `/retention` | People Loss | Tenure at exit, first-year resignation by source, age-band turnover |
| `/recruitment` | Recruitment | Median time-to-fill, funnel, acceptance by source, channel scorecard |
| `/absence` | Absence | Rates by site type / shift / quarter, site drill-down modal |
| `/pay` | Pay & Equity | Month-end snapshot picker, median pay gap, grade × gender breakdown, structure vs fairness |
| `/engagement` | Engagement | Wave selector, radar, statement trends, eNPS distribution, site table (n ≥ 10 anonymity rule) |
| `/plan` | 2027 People Plan | Evidence-backed priorities, reorderable board, Markdown export |
| `/method` | Methodology | Data dictionary, relationship map, measure definitions |

## Tech Stack

- **React 18** + **TypeScript** (strict) + **Vite 6**
- **Recharts** for all visualisations; **Lucide** icons; **React Router** for navigation
- Custom design system in `src/index.css` — no UI kit dependency
- Zero-backend: CSVs are parsed and joined in the browser (`src/data/`), analytics live in `src/analytics.ts`

## Getting Started

```bash
cd dashboard
npm install
npm run dev        # → http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build
```

The nine challenge CSVs are served from `dashboard/public/data/` (copied from the challenge `data/` folder).

## Project Structure

```
dashboard/
├── public/data/          # challenge CSVs (dim_*, fact_*)
└── src/
    ├── data/             # CSV parser, dataset loader, joined row types
    ├── analytics.ts      # all metric definitions (turnover, absence, eNPS, pay gap, …)
    ├── filters.tsx       # global filter state + filtered datasets
    ├── components.tsx    # KPI cards, chart wrappers, tables, modal, tags
    ├── Layout.tsx        # sidebar, topbar, filter bar, footer
    └── pages/            # one file per route
```

## Methodology Notes

- **Turnover** is derived, not flagged: a leaver row is the monthly snapshot containing `termination_date`; annualised rate = voluntary leavers ÷ month-end headcount rows × 12.
- **Snapshots are not additive** — headcount is always counted at a single month-end (`headcount_flag = TRUE`).
- **Pre/post comparisons exclude the Transition quarter** and contrast stores against non-store control sites.
- **Pay gap** uses median base `hourly_rate` at one month-end snapshot — not the statutory calculation.
- **Survey anonymity** — site-level results are only shown where a site has ≥ 10 responses per wave.

---

Built for the DataDNA December 2026 dataset challenge. Synthetic data, DataDNA December 2026 challenge.

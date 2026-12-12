# Wealdmere People Analytics

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Recharts](https://img.shields.io/badge/Recharts-2-22B5BF?logo=recharts&logoColor=white)](https://recharts.org)
[![Build](https://img.shields.io/badge/build-passing-brightgreen)]()
[![DataDNA](https://img.shields.io/badge/DataDNA-Dec%202026%20Challenge-0F4C5C)]()

A multi-page, interactive people-analytics dashboard built for the **DataDNA December 2026 challenge** — *Wealdmere Group: Year-End Review (Jan 2024 – Sep 2026)*. It evaluates the Store Rota & Pay Reset, pinpoints where the business loses people, benchmarks recruitment channels, analyses sickness absence, and explains the gender pay gap — all computed client-side from the raw challenge CSVs.

> **Synthetic data.** Wealdmere Group is a fictional UK home and living retailer. Every colleague, site, survey response and figure was simulated for this challenge — no real employer, employee or survey is described. Pay rates sit above the UK National Living Wage and workforce metrics are centred on published UK benchmarks. Figures are not evidence about any real organisation.

---

## The Challenge

In April 2025 Wealdmere introduced the **Store Rota and Pay Reset** for store colleagues: rotas published four weeks ahead, a guaranteed minimum of 16 contracted hours for part-time store colleagues, and store pay moved above the National Living Wage uprating. Distribution centres, the contact centre and head office did **not** take part — making them the control group.

Every day is labelled with a `reset_period` in `dim_date`:

| Period | Date range | Note |
|---|---|---|
| Pre-Reset | 2024-01-01 → 2025-03-31 | Baseline before the reset |
| Transition | 2025-04-01 → 2025-06-30 | Rollout quarter — excluded from pre/post comparisons |
| Post-Reset | 2025-07-01 → 2026-09-30 | After full rollout (stores only) |

The core question: **did the reset work, where are we losing people, which channels deserve investment, and is the gender pay gap a fairness or structure issue?**

## Screenshots

| Executive Overview | The Reset |
|---|---|
| ![Executive Overview](dashboard/screenshots/overview.png) | ![The Reset](dashboard/screenshots/reset.png) |

| People Loss | Recruitment |
|---|---|
| ![People Loss](dashboard/screenshots/retention.png) | ![Recruitment](dashboard/screenshots/recruitment.png) |

| Absence | Pay & Equity |
|---|---|
| ![Absence](dashboard/screenshots/absence.png) | ![Pay & Equity](dashboard/screenshots/pay.png) |

| Engagement | 2027 People Plan |
|---|---|
| ![Engagement](dashboard/screenshots/engagement.png) | ![2027 People Plan](dashboard/screenshots/plan.png) |

| Methodology | |
|---|---|
| ![Methodology](dashboard/screenshots/method.png) | |

## Dashboard Pages

| Route | Page | Highlights |
|---|---|---|
| `/` | Executive Overview | KPI cards with sparklines, computed reset verdict, auto-generated risks & opportunities, CSV export |
| `/reset` | The Reset | Store vs non-store turnover lines, scope toggles, leaver reasons before/after, eNPS waves, eNPS–turnover scatter, store delta table |
| `/retention` | People Loss | Tenure-at-exit histogram, first-year resignation by recruitment source, age-band turnover, reason donut |
| `/recruitment` | Recruitment | Median time-to-fill by family, funnel, offer acceptance by source, composite channel scorecard |
| `/absence` | Absence | Rates by site type / shift / quarter / month, top-site table with spell drill-down modal |
| `/pay` | Pay & Equity | Month-end snapshot picker, median pay gap, grade × gender rates, mix charts, fairness-vs-structure split |
| `/engagement` | Engagement | Wave selector, eNPS gauges, statement radar, trends, distribution, site table (n ≥ 10 anonymity rule) |
| `/plan` | 2027 People Plan | Evidence-backed priority cards, reorderable board (persisted), include/remove toggles, Markdown export |
| `/method` | Methodology | Data dictionary, relationship map, measure definitions, period definitions |

## Features

- **9 analytical pages** covering every analysis area in the brief.
- **Global filter bar** on every page — period, site type, region, store format, job family, grade and gender filters re-compute all KPIs and charts.
- **Working interactions** — scope toggles, chart drill-downs, modals, a reorderable priorities board, and CSV / Markdown exports.
- **Methodology transparency** — every headline number maps to a documented measure, with the synthetic-data footer on every page.

## Tech Stack

- **React 18** + **TypeScript** (strict) + **Vite 6**
- **Recharts** for all visualisations; **Lucide** icons; **React Router** navigation
- Custom design system (`dashboard/src/index.css`) — no UI kit dependency
- **Zero backend** — the nine CSVs are parsed and joined in the browser; all analytics live in `dashboard/src/analytics.ts`

## Dataset

Files are UTF-8 CSV with header rows; dates are ISO 8601, booleans are `TRUE`/`FALSE`, currency is GBP. Scope: 2024-01-01 → 2026-09-30 (33 months) with monthly month-end workforce snapshots.

| File | Rows | Contents |
|---|---|---|
| `data/dim_date.csv` | 1,004 | One row per calendar day; `reset_period`, quarter, `year_month` |
| `data/dim_location.csv` | 64 | One row per site; `site_type`, region, store format, planned headcount |
| `data/dim_grade.csv` | 8 | Grades G1–G8 with pay band min/max per pay year |
| `data/dim_job.csv` | 57 | Job title, job family, grade, manager flag |
| `data/dim_employee.csv` | 5,492 | One row per colleague; demographics, hire/termination, leaver type & reason, source |
| `data/fact_headcount_monthly.csv` | 94,223 | Monthly snapshot per colleague; `headcount_flag`, contracted hours, FTE, pay, tenure |
| `data/fact_recruitment.csv` | 2,921 | One row per requisition; funnel counts, `days_to_fill`, status |
| `data/fact_absence.csv` | 7,260 | One row per sickness absence spell; `working_days_lost`, reason, long-term flag |
| `data/fact_engagement_survey.csv` | 4,948 | Anonymous survey responses; eNPS 0–10 plus five 1–5 statements across three waves |

### Data model

The dashboard mirrors the brief's relationship map (all many-to-one):

- `fact_headcount_monthly` → `dim_date.date`, `dim_employee`, `dim_location`, `dim_job` → `dim_grade`
- `fact_recruitment` → `dim_date.date`, `dim_location`, `dim_job` (hired employee kept inactive-equivalent)
- `fact_absence` → `dim_date.date`, `dim_employee`, `dim_location`
- `fact_engagement_survey` → `dim_date.date`, `dim_location` (no employee identifier — anonymity preserved)
- `dim_employee.manager_employee_id` is a self-reference used for hierarchy only

Full column-level documentation: [`docs/DATA_DICTIONARY.md`](docs/DATA_DICTIONARY.md). Challenge brief: [`CHALLENGE_BRIEF.md`](CHALLENGE_BRIEF.md).

## Getting Started

```bash
cd dashboard
npm install
npm run dev        # → http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build
```

The nine challenge CSVs are served from `dashboard/public/data/` (copied from `data/`).

### Regenerating screenshots

With the dev server running:

```bash
cd dashboard
node scripts/screenshot.mjs   # exact-height full-page PNGs → screenshots/
```

## Project Structure

```
├── CHALLENGE_BRIEF.md          # challenge statement, analysis areas, deliverables
├── docs/DATA_DICTIONARY.md     # column-level documentation for all tables
├── data/                       # the nine source CSVs
├── MASTER_PROMPT.md            # the dashboard build specification
└── dashboard/
    ├── public/data/            # CSVs served to the app
    ├── screenshots/            # full-page captures of every route
    ├── scripts/screenshot.mjs  # puppeteer-core screenshot pipeline
    └── src/
        ├── data/               # CSV parser, dataset loader, joined row types
        ├── analytics.ts        # all metric definitions
        ├── filters.tsx         # global filter state + filtered datasets
        ├── components.tsx      # KPI cards, chart wrappers, tables, modal, tags
        ├── Layout.tsx          # sidebar, topbar, filter bar, footer
        └── pages/              # one file per route
```

## Methodology Notes

- **Turnover is derived, not flagged** — there is no leaver flag. A leaver row is the monthly snapshot containing `termination_date` (`month_end_date = EOMONTH(termination_date)`); annualised rate = voluntary leavers ÷ month-end headcount rows × 12.
- **Snapshots are not additive** — headcount is counted at a single month-end (`headcount_flag = TRUE`), never summed across months.
- **Pre/post comparisons exclude the Transition quarter** and contrast stores against non-store control sites.
- **First-year resignation** uses a hire cohort ≤ 2025-09-30 so every hire had a full year at risk.
- **Absence rate** = Σ `working_days_lost` ÷ Σ `available_working_days`, both sides filtered to the same population.
- **Pay gap** = median base `hourly_rate` gap at one month-end snapshot — not the statutory calculation (no premiums/bonus).
- **eNPS** = % promoters (9–10) − % detractors (0–6); site-level reporting only where n ≥ 10 per wave.
- **Time-to-fill** uses the median of `days_to_fill` (right-skewed) over Filled / Offer Accepted requisitions.

## Licence

The simulated data is released under **CC BY 4.0** for learning and portfolio use — please credit "DataDNA December 2026 challenge (synthetic data)". Dashboard code is provided as a portfolio artefact.

---

Built for the DataDNA December 2026 dataset challenge. Synthetic data, DataDNA December 2026 challenge.

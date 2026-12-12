# MASTER PROMPT — Wealdmere People Analytics Dashboard

Build a polished, multi-page React + TypeScript dashboard called **"Wealdmere People Analytics"** — a year-end people analytics review for Wealdmere Group, a fictional UK home and living retailer. The dashboard is a project showcase piece: it must look like a professional BI product (think Power BI / Tableau aesthetics), be fully interactive, and be backed by real computed analytics over the provided CSV datasets.

## 1. Tech Stack & Project Setup

- **Framework:** React 18 + TypeScript + Vite.
- **Styling:** TailwindCSS with a custom design system. Dark sidebar, light content area, Wealdmere brand palette (deep teal `#0F4C5C`, warm amber `#F2A541`, slate neutrals, white cards).
- **Charts:** Recharts (line, bar, area, pie, radar, scatter, funnel). All charts must be responsive, animated on mount, and tooltipped.
- **Icons:** Lucide React.
- **Routing:** React Router with a persistent layout (sidebar + topbar + footer).
- **State:** React Context + `useReducer` for global filters; no external state library.
- **Data layer:** A typed data-access module (`src/data/`) that loads the 9 CSVs from `data/`, parses them once into typed arrays, and exposes query functions. Pre-compute derived metrics (turnover, absence rate, eNPS, pay gap, time-to-fill) in a `src/analytics/` layer so every page reads from one source of truth.
- **Quality:** Strict TypeScript (`strict: true`), ESLint clean, `npm run build` must pass with zero errors.

## 2. Global Filter Bar (present on every page)

A sticky filter bar under the topbar with working controls:

- **Period selector:** Pre-Reset / Transition / Post-Reset / All (drives `reset_period`).
- **Site type multi-select:** Store, Distribution Centre, Contact Centre, Head Office.
- **Region dropdown** and **Store format dropdown** (populated from `dim_location`).
- **Job family dropdown** and **Grade dropdown** (G1–G8).
- **Gender toggle** (All / Male / Female).
- **Reset to defaults** button and a **"Filters active"** badge showing count.
- Every filter must actually re-compute every KPI, chart and table on the page. No decorative controls.

## 3. Pages (minimum 8 routes)

### Page 1 — Executive Overview (`/`)
- KPI card row: Total Headcount (latest month-end), Voluntary Turnover (annualised %), Sickness Absence Rate, Median Gender Pay Gap, Average eNPS, Median Time-to-Fill.
- Headline finding banner: "Did the Store Rota and Pay Reset work?" with a verdict chip (Improved / Mixed / Declined) computed from store vs non-store turnover deltas.
- Sparkline mini-charts inside each KPI card.
- "Top 3 risks" and "Top 3 opportunities" cards generated from the analytics layer.
- Export button (CSV download of the current KPI snapshot).

### Page 2 — The Reset Evaluation (`/reset`)
- Line/area chart: monthly voluntary turnover for Stores vs Non-Store sites, with `reset_period` shaded as background bands (Pre-Reset grey, Transition amber, Post-Reset teal).
- Before/after comparison table: Pre-Reset vs Post-Reset turnover by site type with delta % and a "better/worse" arrow.
- Stacked bar: leaver reasons before vs after the reset (stores only).
- Store-by-store heatmap/table: each store's turnover delta, sorted, with colour scale.
- eNPS trend line across the three survey waves (Oct 2024, Oct 2025, Jun 2026) with a scatter overlay of store eNPS vs following-6-month turnover.
- Toggle buttons: "Stores only" / "All sites" / "Non-store only".

### Page 3 — People Loss & Retention (`/retention`)
- Histogram/area: tenure-at-exit distribution of voluntary leavers.
- Bar chart: first-year resignation rate by recruitment source (hire cohort ≤ Sep 2025).
- Bar chart: voluntary turnover by age band.
- Funnel visual: applications → screened → interviewed → offers → accepted.
- Table: leaver reason breakdown with share % and YoY change.

### Page 4 — Recruitment Analytics (`/recruitment`)
- Horizontal bar: median days-to-fill by job family (sorted, with mean shown as a dot).
- Bar: offer acceptance rate by recruitment source (Internal excluded toggle).
- Funnel by job family (interactive dropdown to switch family).
- Time-to-fill trend by quarter.
- "Channel scorecard" table combining time-to-fill, acceptance rate and first-year retention per source, with a composite score and ranking badges.

### Page 5 — Absence & Wellbeing (`/absence`)
- Heatmap: sickness absence rate by site × quarter of year.
- Bar: absence rate by shift (Day / Night / Weekend) vs company average line.
- Line: monthly absence rate with long-term vs short-term split (stacked area).
- Top-10 highest-absence sites table with drill-down click → site detail modal.
- Correlation note card: absence vs eNPS `q_wellbeing` score by site.

### Page 6 — Pay & Equity (`/pay`)
- Big-number card: median gender pay gap at a selectable month-end snapshot (month picker, default Apr 2026).
- Grouped bar: median hourly rate by grade × gender.
- 100% stacked bar: gender mix by grade and by site type.
- "Explained vs unexplained" waterfall-style breakdown: how much of the gap is grade mix vs within-grade.
- Method note panel (collapsible) stating base-pay-only caveat.

### Page 7 — Engagement (`/engagement`)
- Radar chart: five survey statements (rota_hours, fair_pay, career, manager, wellbeing) latest wave.
- Grouped bar: statement scores across all three waves.
- eNPS gauge per wave + distribution histogram of 0–10 scores.
- Site-level eNPS table (only sites with ≥10 responses, per anonymity rule) with turnover correlation column.

### Page 8 — 2027 People Plan (`/plan`)
- Priorities board: auto-generated ranked recommendation cards, each citing its measured finding (e.g., "Extend rota reset to DCs — stores improved X pts vs DCs").
- Each card has an "Evidence" expandable section showing the exact measure, filter and period.
- Interactive: user can toggle priorities on/off and reorder (up/down buttons); order persists in `localStorage`.
- "Export plan" button → downloads a Markdown summary.

### Page 9 — Methodology & Data (`/method`)
- Data dictionary table (all 9 tables, row counts, key columns).
- Relationship diagram (static SVG or styled grid).
- Measure definitions with the DAX-equivalent formulas translated to TS.
- Synthetic data footer on every page: *"Synthetic data, DataDNA December 2026 challenge."*

## 4. Interactivity Requirements (must all work)

- Global filters propagate everywhere.
- Every chart has a tooltip and (where meaningful) click-to-drill or click-to-filter.
- Working buttons: period toggles, export CSV/Markdown, reset filters, collapse panels, modal open/close, priority reorder, wave/site selectors, "compare" mode on at least 3 charts (overlay two series).
- Loading skeletons while CSVs parse; error boundary with retry.
- Keyboard-accessible sidebar nav; responsive down to 1280px.

## 5. Deliverable

A single `npm run dev`-runnable app, `npm run build` clean, README with run instructions, and a `docs/` note mapping each dashboard number to its source table and filter. The visual bar is "boardroom-ready": consistent spacing, no chart overlaps, number formatting (%, 1 decimal, £ where relevant), and deltas always shown with direction arrows.

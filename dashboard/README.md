# Wealdmere People Analytics

A multi-page, interactive people-analytics dashboard for the DataDNA December 2026 challenge — "Wealdmere Group: Year-End Review". Built with React 18 + TypeScript + Vite + Recharts.

## Pages

| Route | Page |
|---|---|
| `/` | Executive Overview — KPIs, reset verdict, risks/opportunities, CSV export |
| `/reset` | The Reset — store vs non-store turnover, leaver reasons, eNPS waves, store heat table |
| `/retention` | People Loss — tenure at exit, first-year resignation by source, age bands |
| `/recruitment` | Recruitment — time-to-fill, funnel, acceptance by source, channel scorecard |
| `/absence` | Absence — rates by site type/shift/quarter, site drill-down modal |
| `/pay` | Pay & Equity — median gender pay gap at selectable month-end snapshot |
| `/engagement` | Engagement — radar, statement trends, eNPS distribution, site table |
| `/plan` | 2027 People Plan — ranked, reorderable priorities with evidence, Markdown export |
| `/method` | Methodology — data dictionary, relationship map, measure definitions |

## Run

```bash
cd dashboard
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
```

CSV data is served from `dashboard/public/data/` (copied from the challenge `data/` folder).

## Notes

- All analytics are computed client-side in `src/analytics.ts` from the raw CSVs.
- Global filters (period, site type, region, format, job family, grade, gender) re-compute every page.
- Synthetic data footer shown on every page per the challenge brief.

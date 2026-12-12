import React from 'react'
import { useData } from '../data/store'
import { DataTable } from '../components'
import { fmtNum } from '../analytics'

const TABLES = [
  { name: 'dim_date', desc: 'One row per calendar day; carries reset_period, quarter, year_month', key: 'date' },
  { name: 'dim_location', desc: 'One row per site; site_type, region, store_format, planned_headcount', key: 'location' },
  { name: 'dim_grade', desc: 'Grades G1–G8 with pay band min/max per pay year', key: 'grade' },
  { name: 'dim_job', desc: 'Job title, job_family, grade_id, is_manager', key: 'job' },
  { name: 'dim_employee', desc: 'One row per colleague; demographics, hire/termination, leaver fields, source', key: 'employee' },
  { name: 'fact_headcount_monthly', desc: 'Monthly snapshot per colleague; headcount_flag, pay, hours, tenure', key: 'headcount' },
  { name: 'fact_recruitment', desc: 'One row per requisition; funnel counts, days_to_fill, status', key: 'recruitment' },
  { name: 'fact_absence', desc: 'One row per sickness absence spell; working_days_lost, reason', key: 'absence' },
  { name: 'fact_engagement_survey', desc: 'Anonymous survey responses; enps_score + 5 statements × 3 waves', key: 'survey' },
]

const MEASURES = [
  { name: 'Voluntary turnover (annualised)', formula: 'voluntary leaver rows ÷ month-end headcount rows × 12', note: 'Leaver row = month_end_date = EOMONTH(termination_date); no leaver flag exists' },
  { name: 'Month-end headcount', formula: 'COUNTROWS where headcount_flag = TRUE', note: 'Snapshots are not additive over time' },
  { name: 'Absence rate', formula: 'Σ working_days_lost ÷ Σ available_working_days', note: 'Both sides filtered to same population' },
  { name: 'eNPS', formula: '% scoring 9–10 − % scoring 0–6', note: 'Site-level only where n ≥ 10 (anonymity)' },
  { name: 'Median gender pay gap', formula: '(median_male − median_female) ÷ median_male × 100', note: 'Single month-end snapshot; base pay only — not statutory calc' },
  { name: 'Time to fill', formula: 'MEDIAN(days_to_fill), status ∈ {Filled, Offer Accepted}', note: 'Median used — distribution is right-skewed' },
  { name: 'Offer acceptance', formula: 'Σ offers_accepted ÷ Σ offers', note: 'Internal excluded for external channel comparison' },
  { name: 'First-year resignation', formula: 'voluntary exits <12m ÷ hires, cohort ≤ 2025-09-30', note: 'Full-year-at-risk cohort restriction' },
]

export default function Method() {
  const { data } = useData()
  if (!data) return null
  const counts: Record<string, number> = {
    date: data.date.length, location: data.location.length, grade: data.grade.length, job: data.job.length,
    employee: data.employee.length, headcount: data.headcount.length, recruitment: data.recruitment.length,
    absence: data.absence.length, survey: data.survey.length,
  }
  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card">
        <h3>Data model</h3>
        <div className="sub">Nine CSV tables · joined in-browser · relationships mirror the challenge brief</div>
        <DataTable
          columns={[
            { key: 'name', label: 'Table' }, { key: 'rows', label: 'Rows', num: true, render: r => fmtNum(counts[r.key] ?? 0) },
            { key: 'desc', label: 'Contents' },
          ]}
          rows={TABLES}
        />
      </div>

      <div className="card">
        <h3>Relationship map</h3>
        <div className="sub">Many-to-one joins used by the dashboard</div>
        <pre style={{ background: '#f6f8fa', border: '1px solid var(--line)', borderRadius: 8, padding: 14, fontSize: 12, overflowX: 'auto' }}>{`fact_headcount_monthly ─┬─ month_end_date → dim_date.date
                        ├─ employee_id    → dim_employee.employee_id
                        ├─ location_id    → dim_location.location_id
                        └─ job_id         → dim_job.job_id → dim_grade.grade_id
fact_recruitment     ─┬─ opened_date     → dim_date.date
                        ├─ location_id    → dim_location.location_id
                        └─ job_id         → dim_job.job_id
fact_absence         ─┬─ start_date      → dim_date.date
                        └─ employee_id    → dim_employee.employee_id
fact_engagement_survey ─ wave_close_date → dim_date.date
                        └─ location_id    → dim_location.location_id
(dim_employee self-reference manager_employee_id used for hierarchy only)`}</pre>
      </div>

      <div className="card">
        <h3>Measure definitions</h3>
        <div className="sub">Every headline number maps to one of these definitions</div>
        <DataTable
          columns={[
            { key: 'name', label: 'Measure' }, { key: 'formula', label: 'Definition' }, { key: 'note', label: 'Caveat' },
          ]}
          rows={MEASURES}
        />
      </div>

      <div className="card">
        <h3>Period definitions</h3>
        <DataTable
          columns={[
            { key: 'p', label: 'Period' }, { key: 'range', label: 'Date range' }, { key: 'note', label: 'Note' },
          ]}
          rows={[
            { p: 'Pre-Reset', range: '2024-01-01 → 2025-03-31', note: 'Baseline before the Store Rota & Pay Reset' },
            { p: 'Transition', range: '2025-04-01 → 2025-06-30', note: 'Rollout quarter — excluded from pre/post comparisons' },
            { p: 'Post-Reset', range: '2025-07-01 → 2026-09-30', note: 'After full rollout; stores only took part' },
          ]}
        />
      </div>
      <div className="small muted">Synthetic data, DataDNA December 2026 challenge. Wealdmere Group is fictional; figures are simulated for the DataDNA December 2026 challenge.</div>
    </div>
  )
}

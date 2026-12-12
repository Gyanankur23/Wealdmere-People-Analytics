import React, { useMemo } from 'react'
import { useFilters } from '../filters'
import { tenureAtExit, firstYearStats, turnoverByAgeBand, leaverReasons, fmtPct, fmtNum } from '../analytics'
import { ChartCard, SimpleBar, SimplePie, DataTable, Tag } from '../components'

export default function Retention() {
  const { hc, data } = useFilters()

  const tenure = useMemo(() => tenureAtExit(hc), [hc])
  const firstYear = useMemo(() => firstYearStats(data, hc), [data, hc])
  const ageBands = useMemo(() => turnoverByAgeBand(hc), [hc])
  const reasons = useMemo(() => leaverReasons(hc), [hc])

  const totalLeavers = tenure.reduce((a, b) => a + b.count, 0)
  const under1yr = tenure.slice(0, 3).reduce((a, b) => a + b.count, 0)

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="grid cols-4">
        <div className="card kpi"><div className="label">Voluntary leavers</div><div className="value">{fmtNum(totalLeavers)}</div><div className="delta flat">in filtered scope</div></div>
        <div className="card kpi"><div className="label">Left within 1 year</div><div className="value">{fmtPct((under1yr / Math.max(totalLeavers, 1)) * 100)}</div><div className="delta flat">of voluntary leavers</div></div>
        <div className="card kpi"><div className="label">Worst age band</div><div className="value" style={{ fontSize: 20 }}>{ageBands[0]?.band ?? '—'}</div><div className="delta flat">{ageBands[0] ? fmtPct(ageBands[0].annualised) + ' annualised' : ''}</div></div>
        <div className="card kpi"><div className="label">Top leaver reason</div><div className="value" style={{ fontSize: 20 }}>{reasons[0]?.reason ?? '—'}</div><div className="delta flat">{reasons[0] ? fmtPct(reasons[0].share) + ' of leavers' : ''}</div></div>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Tenure at exit — voluntary leavers" sub="Completed months of service when they left">
          <SimpleBar data={tenure.map(t => ({ band: t.band, count: t.count }))} x="band" y="count" name="Leavers" color="#0f4c5c" />
        </ChartCard>
        <ChartCard title="First-year resignation by recruitment source" sub="Hire cohort ≤ Sep 2025 · voluntary exits within 12 months" tall>
          <SimpleBar data={firstYear.slice(0, 10).map(s => ({ source: s.source.length > 20 ? s.source.slice(0, 20) + '…' : s.source, rate: +s.rate.toFixed(1) }))} x="source" y="rate" name="First-year rate %" color="#e76f51" horizontal height={320} />
        </ChartCard>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Voluntary turnover by age band" sub="Annualised %">
          <SimpleBar data={ageBands.map(a => ({ band: a.band, turnover: +a.annualised.toFixed(1) }))} x="band" y="turnover" name="Turnover %" color="#f2a541" />
        </ChartCard>
        <ChartCard title="Leaver reasons" sub="Share of all voluntary leavers (%)">
          <SimplePie data={reasons.slice(0, 6).map(r => ({ name: r.reason, value: +r.share.toFixed(1) }))} nameKey="name" valueKey="value" />
        </ChartCard>
      </div>

      <div className="card">
        <h3>First-year resignation detail</h3>
        <div className="sub">Sources ranked by first-year voluntary resignation rate · cohort hired on/before 30 Sep 2025</div>
        <DataTable
          columns={[
            { key: 'source', label: 'Recruitment source' },
            { key: 'hires', label: 'Hires', num: true },
            { key: 'firstYearLeavers', label: 'First-year leavers', num: true },
            { key: 'rate', label: 'Rate %', num: true, render: r => <Tag tone={r.rate > 25 ? 'red' : r.rate > 15 ? 'amber' : 'green'}>{r.rate.toFixed(1)}%</Tag> },
          ]}
          rows={firstYear}
        />
      </div>
      <div className="small muted">Method: first-year = voluntary termination within 12 months of hire_date; cohort restricted to hires ≤ 2025-09-30 so every hire had a full year at risk. Turnover annualised as leavers ÷ month-end headcount rows × 12. Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

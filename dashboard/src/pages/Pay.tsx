import React, { useMemo, useState } from 'react'
import { useFilters } from '../filters'
import { payGapAt, payByGradeGender, genderMixByGrade, availableMonthEnds, fmtPct } from '../analytics'
import { ChartCard, SimpleBar, StackedBar, DataTable, Tag } from '../components'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

export default function Pay() {
  const { hcME, data, filters } = useFilters()
  const monthEnds = useMemo(() => availableMonthEnds(hcME), [hcME])
  const [monthEnd, setMonthEnd] = useState('2026-04-30')
  const effectiveMonth = monthEnds.includes(monthEnd) ? monthEnd : (monthEnds.at(-1) ?? '')

  const gap = useMemo(() => payGapAt(hcME, effectiveMonth), [hcME, effectiveMonth])
  const byGrade = useMemo(() => payByGradeGender(hcME, effectiveMonth), [hcME, effectiveMonth])
  const mixGrade = useMemo(() => genderMixByGrade(hcME, effectiveMonth), [hcME, effectiveMonth])

  // gender mix by site type
  const mixSite = useMemo(() => {
    const rows = hcME.filter(h => String(h.month_end_date) === effectiveMonth && h._hc === 1)
    const types = Array.from(new Set(rows.map(r => r.site_type)))
    return types.map(t => {
      const sub = rows.filter(r => r.site_type === t)
      const m = sub.filter(r => r.gender === 'Male').length
      const malePct = (m / Math.max(sub.length, 1)) * 100
      return { type: t, malePct: +malePct.toFixed(1), femalePct: +(100 - malePct).toFixed(1) }
    })
  }, [hcME, effectiveMonth])

  // explained vs unexplained: gap overall vs average within-grade gap
  const withinGradeGap = useMemo(() => {
    const rows = hcME.filter(h => String(h.month_end_date) === effectiveMonth && h._hc === 1)
    const grades = Array.from(new Set(rows.map(r => r.grade_code)))
    const gaps = grades.map(g => {
      const gr = rows.filter(r => r.grade_code === g)
      const m = gr.filter(r => r.gender === 'Male').map(r => r._rate).sort((a, b) => a - b)
      const f = gr.filter(r => r.gender === 'Female').map(r => r._rate).sort((a, b) => a - b)
      const med = (xs: number[]) => xs.length ? (xs.length % 2 ? xs[Math.floor(xs.length / 2)] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2) : 0
      const mm = med(m), ff = med(f)
      return mm && ff ? (mm - ff) / mm * 100 : 0
    }).filter(g => Math.abs(g) > 0.01)
    return gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0
  }, [hcME, effectiveMonth])

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ margin: 0 }}>Snapshot month-end</h3>
          <div className="sub" style={{ margin: 0 }}>Pay gap is a point-in-time measure · base hourly rate only (excl. premiums & bonus)</div>
        </div>
        <select value={effectiveMonth} onChange={e => setMonthEnd(e.target.value)}>
          {monthEnds.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div className="grid cols-4">
        <div className="card kpi"><div className="label">Median pay gap</div><div className="value">{gap.gap.toFixed(1)}%</div><div className="delta flat">male vs female median hourly</div></div>
        <div className="card kpi"><div className="label">Male median rate</div><div className="value">£{gap.male.toFixed(2)}</div><div className="delta flat">n={gap.maleN}</div></div>
        <div className="card kpi"><div className="label">Female median rate</div><div className="value">£{gap.female.toFixed(2)}</div><div className="delta flat">n={gap.femaleN}</div></div>
        <div className="card kpi"><div className="label">Avg within-grade gap</div><div className="value">{withinGradeGap.toFixed(1)}%</div><div className="delta flat">structure vs fairness split</div></div>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Median hourly rate by grade × gender" sub="Base pay only · single month-end snapshot">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byGrade.map(g => ({ grade: g.grade, Male: +g.male.toFixed(2), Female: +g.female.toFixed(2) }))} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
              <XAxis dataKey="grade" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={45} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Male" fill="#0f4c5c" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Female" fill="#f2a541" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Gender mix by grade" sub={`% of headcount at ${effectiveMonth}`}>
          <StackedBar data={mixGrade.map(g => ({ grade: g.grade, Male: +g.malePct.toFixed(1), Female: +g.femalePct.toFixed(1) }))} x="grade" keys={[{ key: 'Male', name: 'Male', color: '#0f4c5c' }, { key: 'Female', name: 'Female', color: '#f2a541' }]} />
        </ChartCard>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Gender mix by site type" sub="Composition effect on company gap">
          <StackedBar data={mixSite.map(s => ({ type: s.type, Male: s.malePct, Female: s.femalePct }))} x="type" keys={[{ key: 'Male', name: 'Male', color: '#0f4c5c' }, { key: 'Female', name: 'Female', color: '#f2a541' }]} />
        </ChartCard>
        <div className="card">
          <h3>Fairness vs structure</h3>
          <div className="sub">How much of the gap is grade/site composition</div>
          <DataTable
            columns={[
              { key: 'k', label: 'Component' },
              { key: 'v', label: 'Value', num: true, render: r => typeof r.v === 'number' ? `${r.v.toFixed(1)}%` : r.v },
            ]}
            rows={[
              { k: 'Company median gap', v: +gap.gap.toFixed(1) },
              { k: 'Average within-grade gap', v: +withinGradeGap.toFixed(1) },
              { k: 'Approx. composition effect', v: +(gap.gap - withinGradeGap).toFixed(1) },
              { k: 'Interpretation', v: Math.abs(gap.gap - withinGradeGap) > Math.abs(withinGradeGap) ? 'Mostly structure' : 'Mostly within-grade' },
            ]}
          />
          <details className="evidence mt">
            <summary>Method note</summary>
            <pre>{`hourly_rate = base pay only (no shift premiums, no bonus).
Gap = (median_male - median_female) / median_male * 100
at month_end_date = ${effectiveMonth}, headcount_flag = TRUE.
This is NOT the statutory gender pay gap calculation.`}</pre>
          </details>
        </div>
      </div>
      <div className="small muted">Method: single month-end snapshot, headcount_flag = TRUE; median (not mean) hourly_rate by gender; grade mix explains part of the company-level gap. Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

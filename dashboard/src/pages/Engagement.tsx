import React, { useMemo, useState } from 'react'
import { useFilters } from '../filters'
import { enpsByWave, statementScores, enps, fmtPct } from '../analytics'
import { num, str } from '../data/csv'
import { ChartCard, SimpleBar, Radar, DataTable, Tag, COLORS } from '../components'
import { useData } from '../data/store'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const STATEMENTS = ['q_rota_hours', 'q_fair_pay', 'q_career', 'q_manager', 'q_wellbeing'] as const
const LABELS: Record<string, string> = {
  q_rota_hours: 'Rota & Hours', q_fair_pay: 'Fair Pay', q_career: 'Career Growth', q_manager: 'Manager', q_wellbeing: 'Wellbeing',
}

export default function Engagement() {
  const { data, filters } = useFilters()
  const { data: full } = useData()
  const [wave, setWave] = useState('June 2026')

  const surveyFiltered = useMemo(() => data.survey.filter(s => {
    const loc = data.locById.get(s.location_id)
    if (!loc) return false
    if (!filters.siteTypes.includes(str(loc.site_type))) return false
    if (filters.region !== 'All' && str(loc.region) !== filters.region) return false
    return true
  }), [data, filters])

  const waves = enpsByWave(surveyFiltered)
  const effectiveWave = waves.some(w => w.wave === wave) ? wave : (waves.at(-1)?.wave ?? '')
  const waveRows = surveyFiltered.filter(s => s.survey_wave === effectiveWave)

  const radarData = useMemo(() => statementScores(waveRows).map(s => ({ subject: s.statement, value: +s.avg.toFixed(2) })), [waveRows])
  const byWaveStatements = useMemo(() => {
    const wavesList = Array.from(new Set(surveyFiltered.map(s => s.survey_wave)))
    const order = ['October 2024', 'October 2025', 'June 2026']
    return wavesList.sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(w => {
      const rows = surveyFiltered.filter(s => s.survey_wave === w)
      const row: any = { wave: w }
      for (const k of STATEMENTS) row[LABELS[k]] = +(rows.reduce((a, r) => a + num(r[k]), 0) / Math.max(rows.length, 1)).toFixed(2)
      return row
    })
  }, [surveyFiltered])

  const enpsDist = useMemo(() => {
    const bins = Array.from({ length: 11 }, (_, i) => ({ score: i, count: 0 }))
    for (const r of waveRows) { const s = Math.round(num(r.enps_score)); if (s >= 0 && s <= 10) bins[s].count++ }
    return bins
  }, [waveRows])

  // site-level table with anonymity >=10
  const siteTable = useMemo(() => {
    if (!full) return []
    const map = new Map<string, typeof waveRows>()
    for (const r of waveRows) {
      if (!map.has(r.location_id)) map.set(r.location_id, [])
      map.get(r.location_id)!.push(r)
    }
    const out: any[] = []
    for (const [lid, rows] of map) {
      if (rows.length < 10) continue
      const loc = data.locById.get(lid)
      // turnover in 6 months after wave close
      const close = rows[0]?.wave_close_date ?? ''
      const closeMonth = str(close).slice(0, 7)
      const hcRows = full.headcount.filter(h => h.location_id === lid)
      const leavers = hcRows.filter(h => h.leaver_type === 'Voluntary' && h.termination_date && h.month_key >= closeMonth && h.month_key <= addMonths(closeMonth, 6) && h.month_key === String(h.termination_date).slice(0, 7)).length
      const hcs = hcRows.filter(h => h._hc === 1 && h.month_key >= closeMonth && h.month_key <= addMonths(closeMonth, 6))
      const t = hcs.length ? (leavers / hcs.length) * 12 * 100 : 0
      out.push({ site: str(loc?.site_name), n: rows.length, e: +enps(rows).toFixed(1), turnover: +t.toFixed(1) })
    }
    return out.sort((a, b) => b.e - a.e)
  }, [waveRows, data, full])

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card row" style={{ justifyContent: 'space-between' }}>
        <div><h3 style={{ margin: 0 }}>Survey wave</h3><div className="sub" style={{ margin: 0 }}>Anonymous responses · site-level reporting only where n ≥ 10</div></div>
        <select value={effectiveWave} onChange={e => setWave(e.target.value)}>
          {waves.map(w => <option key={w.wave} value={w.wave}>{w.wave} (n={w.n})</option>)}
        </select>
      </div>

      <div className="grid cols-4">
        {waves.map(w => (
          <div key={w.wave} className="card kpi">
            <div className="label">{w.wave}</div>
            <div className="value">{w.enps >= 0 ? '+' : ''}{w.enps.toFixed(0)}</div>
            <div className="delta flat">eNPS · n={w.n}</div>
          </div>
        ))}
      </div>

      <div className="grid cols-2">
        <ChartCard title="Statement scores — radar" sub={`${effectiveWave} · mean 1–5`}>
          <Radar data={radarData} />
        </ChartCard>
        <ChartCard title="eNPS distribution" sub={`Responses scoring 0–10 · ${effectiveWave}`}>
          <SimpleBar data={enpsDist.map(d => ({ score: d.score, count: d.count }))} x="score" y="count" name="Responses" color="#2a9d8f" />
        </ChartCard>
      </div>

      <ChartCard title="Statement scores across waves" sub="Mean agreement 1 (strongly disagree) → 5 (strongly agree)">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={byWaveStatements} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
            <XAxis dataKey="wave" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={30} />
            <Tooltip contentStyle={{ fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {Object.values(LABELS).map((l, i) => <Bar key={l} dataKey={l} fill={COLORS[i % COLORS.length]} radius={[3, 3, 0, 0]} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="card">
        <h3>Site-level eNPS vs subsequent turnover</h3>
        <div className="sub">{effectiveWave} wave · sites with ≥10 responses · turnover over 6 months after wave close</div>
        <DataTable
          columns={[
            { key: 'site', label: 'Site' }, { key: 'n', label: 'Responses', num: true },
            { key: 'e', label: 'eNPS', num: true, render: r => <Tag tone={r.e > 20 ? 'green' : r.e > 0 ? 'teal' : r.e > -20 ? 'amber' : 'red'}>{r.e >= 0 ? '+' : ''}{r.e}</Tag> },
            { key: 'turnover', label: 'Turnover % (6m)', num: true, render: r => fmtPct(r.turnover) },
          ]}
          rows={siteTable} maxRows={30}
        />
      </div>
      <div className="small muted">Method: eNPS = % scoring 9–10 minus % scoring 0–6; site rows suppressed below 10 responses per anonymity rule; turnover = annualised voluntary rate over the 6 months following wave close. Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

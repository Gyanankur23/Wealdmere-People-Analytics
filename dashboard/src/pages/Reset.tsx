import React, { useMemo, useState } from 'react'
import { useFilters } from '../filters'
import { monthlyTurnover, leaverReasons, enpsByWave, enps, fmtPct } from '../analytics'
import { ChartCard, MultiLine, SimpleBar, StackedBar, DataTable, Tag } from '../components'
import { useData } from '../data/store'

export default function Reset() {
  const { hc, data } = useFilters()
  const { data: full } = useData()
  const [scope, setScope] = useState<'stores' | 'nonstore' | 'all'>('stores')

  const scoped = useMemo(() => {
    if (scope === 'stores') return hc.filter(h => h.site_type === 'Store')
    if (scope === 'nonstore') return hc.filter(h => h.site_type !== 'Store')
    return hc
  }, [hc, scope])

  const series = useMemo(() => {
    const stores = monthlyTurnover(hc.filter(h => h.site_type === 'Store'))
    const non = monthlyTurnover(hc.filter(h => h.site_type !== 'Store'))
    const map = new Map<string, any>()
    for (const r of stores) map.set(r.month, { month: r.month, stores: +r.annualised.toFixed(2) })
    for (const r of non) { const e = map.get(r.month) ?? { month: r.month }; e.nonstore = +r.annualised.toFixed(2); map.set(r.month, e) }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month))
  }, [hc])

  const siteRows = useMemo(() => {
    const names = Array.from(new Set(scoped.map(h => h.site_name))).sort()
    return names.map(n => {
      const sub = scoped.filter(h => h.site_name === n)
      const periods = ['Pre-Reset', 'Post-Reset'] as const
      const vals = periods.map(p => {
        const rows = sub.filter(h => h.reset_period === p)
        const leavers = rows.filter(h => h.leaver_type === 'Voluntary' && h.termination_date && h.month_key === String(h.termination_date).slice(0, 7)).length
        const hcRows = rows.filter(h => h._hc === 1).length
        return hcRows ? (leavers / hcRows) * 12 * 100 : 0
      })
      return { site: n, type: sub[0]?.site_type ?? '', pre: vals[0], post: vals[1], delta: vals[1] - vals[0] }
    }).sort((a, b) => a.delta - b.delta)
  }, [scoped])

  const reasonsPre = leaverReasons(scoped.filter(h => h.reset_period === 'Pre-Reset'))
  const reasonsPost = leaverReasons(scoped.filter(h => h.reset_period === 'Post-Reset'))
  const reasonKeys = Array.from(new Set([...reasonsPre, ...reasonsPost].map(r => r.reason))).slice(0, 8)
  const reasonData = reasonKeys.map(r => ({
    reason: r.length > 22 ? r.slice(0, 22) + '…' : r,
    'Pre-Reset': +(reasonsPre.find(x => x.reason === r)?.share ?? 0).toFixed(1),
    'Post-Reset': +(reasonsPost.find(x => x.reason === r)?.share ?? 0).toFixed(1),
  }))

  const surveyFiltered = useMemo(() => {
    if (!full) return []
    const siteOk = (lid: string) => {
      const loc = full.locById.get(lid)
      return loc && scoped.length >= 0 && (scope === 'all' || (scope === 'stores' ? loc.site_type === 'Store' : loc.site_type !== 'Store'))
    }
    return full.survey.filter(s => siteOk(s.location_id))
  }, [full, scope, scoped])
  const waves = enpsByWave(surveyFiltered)

  // eNPS vs turnover scatter (store level)
  const scatter = useMemo(() => {
    if (!full) return [] as any[]
    const out: any[] = []
    for (const loc of full.location.filter(l => l.site_type === 'Store')) {
      const lid = loc.location_id
      const waveRows = full.survey.filter(s => s.location_id === lid && s.survey_wave === 'October 2025')
      if (waveRows.length < 10) continue
      const e = enps(waveRows)
      // turnover in 6 months after wave close (Nov 2025 - Apr 2026)
      const rows = full.headcount.filter(h => h.location_id === lid && h.month_key >= '2025-11' && h.month_key <= '2026-04')
      const leavers = rows.filter(h => h.leaver_type === 'Voluntary' && h.termination_date && h.month_key === String(h.termination_date).slice(0, 7)).length
      const hcRows = rows.filter(h => h._hc === 1).length
      const t = hcRows ? (leavers / hcRows) * 12 * 100 : 0
      out.push({ site: loc.site_name, enps: +e.toFixed(1), turnover: +t.toFixed(1) })
    }
    return out
  }, [full])

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card row" style={{ justifyContent: 'space-between' }}>
        <div><h3 style={{ margin: 0 }}>Reset evaluation scope</h3><div className="sub" style={{ margin: 0 }}>Compare stores (treated) with non-store sites (control)</div></div>
        <div className="site-chips">
          {([['stores', 'Stores only'], ['nonstore', 'Non-store only'], ['all', 'All sites']] as const).map(([k, l]) => (
            <button key={k} className={`chip-btn ${scope === k ? 'on' : ''}`} onClick={() => setScope(k)}>{l}</button>
          ))}
        </div>
      </div>

      <ChartCard title="Voluntary turnover: stores vs non-store" sub="Annualised % by month · shaded periods reflect reset_period" tall>
        <MultiLine data={series} x="month" lines={[
          { key: 'stores', name: 'Stores', color: '#0f4c5c' },
          { key: 'nonstore', name: 'Non-store', color: '#f2a541', dashed: true },
        ]} />
      </ChartCard>

      <div className="grid cols-2">
        <ChartCard title="Leaver reasons: before vs after" sub="Share of voluntary leavers (% of reasons)">
          <StackedBar data={reasonData} x="reason" keys={[
            { key: 'Pre-Reset', name: 'Pre-Reset', color: '#94a3b8' },
            { key: 'Post-Reset', name: 'Post-Reset', color: '#0f4c5c' },
          ]} />
        </ChartCard>
        <ChartCard title="eNPS by survey wave" sub="Stores in scope · anonymity threshold ≥10 responses/site">
          <SimpleBar data={waves.map(w => ({ wave: w.wave, enps: +w.enps.toFixed(1) }))} x="wave" y="enps" name="eNPS" color="#2a9d8f" />
        </ChartCard>
      </div>

      <ChartCard title="Store eNPS vs following-6-month turnover" sub="October 2025 wave vs Nov 2025–Apr 2026 turnover · one point per store" tall>
        <ScatterFallback data={scatter} />
      </ChartCard>

      <div className="card">
        <h3>Store-by-store turnover delta</h3>
        <div className="sub">Post-Reset minus Pre-Reset annualised voluntary turnover · green = improved, red = worsened</div>
        <DataTable
          columns={[
            { key: 'site', label: 'Site' }, { key: 'type', label: 'Type' },
            { key: 'pre', label: 'Pre-Reset %', num: true, render: r => fmtPct(r.pre) },
            { key: 'post', label: 'Post-Reset %', num: true, render: r => fmtPct(r.post) },
            { key: 'delta', label: 'Δ pp', num: true, render: r => <Tag tone={r.delta < 0 ? 'green' : r.delta > 0 ? 'red' : 'grey'}>{r.delta >= 0 ? '+' : ''}{r.delta.toFixed(1)}</Tag> },
          ]}
          rows={siteRows} maxRows={25}
        />
      </div>
      <div className="small muted">Method: turnover annualised = voluntary leavers ÷ month-end headcount rows × 12, Transition quarter excluded from pre/post comparison. eNPS = % promoters (9–10) − % detractors (0–6). Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis } from 'recharts'
function ScatterFallback({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 8, right: 16, bottom: 20, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
        <XAxis dataKey="enps" name="eNPS (Oct 2025)" tick={{ fontSize: 11 }} label={{ value: 'eNPS Oct 2025', position: 'insideBottom', offset: -8, fontSize: 11, fill: '#64748b' }} />
        <YAxis dataKey="turnover" name="Turnover %" tick={{ fontSize: 11 }} label={{ value: 'Vol. turnover % (next 6m)', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }} />
        <ZAxis range={[60, 60]} />
        <Tooltip contentStyle={{ fontSize: 12 }} cursor={{ strokeDasharray: '3 3' }} />
        <Scatter data={data} fill="#0f4c5c" isAnimationActive={false} />
      </ScatterChart>
    </ResponsiveContainer>
  )
}

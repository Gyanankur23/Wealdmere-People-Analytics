import React, { useMemo } from 'react'
import { useFilters } from '../filters'
import {
  headcountLatest, monthlyTurnover, turnoverByPeriod, absenceRate, payGapAt, availableMonthEnds,
  enpsByWave, timeToFillByFamily, median, fmtPct, fmtNum,
} from '../analytics'
import { KpiCard, ChartCard, SimpleLine, SimpleBar, DataTable, Tag } from '../components'
import { num, str } from '../data/csv'
import { Download, AlertTriangle, Lightbulb } from 'lucide-react'

export default function Overview() {
  const { hc, hcME, data } = useFilters()

  const m = useMemo(() => {
    const mt = monthlyTurnover(hc)
    const latestME = availableMonthEnds(hcME).pop() ?? ''
    const pay = payGapAt(hcME, latestME)
    const waves = enpsByWave(data.survey)
    const storeTurn = turnoverByPeriod(hc.filter(h => h.site_type === 'Store'))
    const nonStoreTurn = turnoverByPeriod(hc.filter(h => h.site_type !== 'Store'))
    const pre = storeTurn['Pre-Reset'] ?? 0, post = storeTurn['Post-Reset'] ?? 0
    const nsPre = nonStoreTurn['Pre-Reset'] ?? 0, nsPost = nonStoreTurn['Post-Reset'] ?? 0
    const storeDelta = post - pre, nsDelta = nsPost - nsPre
    const verdict = storeDelta < -1 && storeDelta < nsDelta - 0.5 ? 'improved' : storeDelta > 1 ? 'worsened' : 'mixed'
    return { mt, pay, waves, storeDelta, nsDelta, verdict, latestME }
  }, [hc, hcME, data])

  const ttf = useMemo(() => timeToFillByFamily(data.recruitment, data).slice(0, 5), [data])
  const sparkTurn = m.mt.map(r => r.annualised)
  const sparkHC = useMemo(() => {
    const map = new Map<string, number>()
    for (const h of hcME) if (h._hc === 1) map.set(h.month_key, (map.get(h.month_key) ?? 0) + 1)
    return Array.from(map.entries()).sort().map(([, v]) => v)
  }, [hcME])

  const exportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Headcount (latest month-end)', headcountLatest(hcME)],
      ['Voluntary turnover Pre-Reset %', (turnoverByPeriod(hc)['Pre-Reset'] ?? 0).toFixed(2)],
      ['Voluntary turnover Post-Reset %', (turnoverByPeriod(hc)['Post-Reset'] ?? 0).toFixed(2)],
      ['Absence rate %', absenceRate(hc, data.absence, data).toFixed(3)],
      ['Gender pay gap %', m.pay.gap.toFixed(2)],
      ['eNPS latest', m.waves.at(-1)?.enps.toFixed(1) ?? ''],
    ]
    const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'wealdmere-kpi-snapshot.csv'; a.click()
  }

  const risks = [
    { icon: AlertTriangle, text: `Store voluntary turnover moved ${m.storeDelta >= 0 ? '+' : ''}${m.storeDelta.toFixed(1)}pp Pre→Post-Reset vs ${m.nsDelta >= 0 ? '+' : ''}${m.nsDelta.toFixed(1)}pp at non-store sites.`, tone: 'red' as const },
    { icon: AlertTriangle, text: `Median gender pay gap of ${m.pay.gap.toFixed(1)}% at ${m.latestME} snapshot (base pay only).`, tone: 'amber' as const },
    { icon: AlertTriangle, text: `Sickness absence rate ${absenceRate(hc, data.absence, data).toFixed(2)}% of available working days.`, tone: 'amber' as const },
  ]
  const opps = [
    { icon: Lightbulb, text: `eNPS across survey waves: ${m.waves.map(w => `${w.wave.split(' ')[0]} ${w.enps >= 0 ? '+' : ''}${w.enps.toFixed(0)}`).join(' → ')}.`, tone: 'green' as const },
    { icon: Lightbulb, text: `Longest time-to-fill family: ${ttf[0]?.family ?? '—'} at ${ttf[0]?.medianDays ?? '—'} days median.`, tone: 'teal' as const },
    { icon: Lightbulb, text: `Headcount stands at ${fmtNum(headcountLatest(hcME))} across ${new Set(hcME.map(h => h.site_name)).size} sites.`, tone: 'teal' as const },
  ]

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="small muted">Headline question</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--teal-dark)' }}>Did the Store Rota & Pay Reset work?</div>
        </div>
        <div className={`verdict ${m.verdict === 'improved' ? 'good' : m.verdict === 'worsened' ? 'bad' : 'mixed'}`}>
          {m.verdict === 'improved' ? '▲ Reset appears to be working' : m.verdict === 'worsened' ? '▼ Reset needs review' : '◆ Mixed / inconclusive'}
          <span className="small" style={{ fontWeight: 500 }}>
            stores {m.storeDelta >= 0 ? '+' : ''}{m.storeDelta.toFixed(1)}pp vs non-store {m.nsDelta >= 0 ? '+' : ''}{m.nsDelta.toFixed(1)}pp
          </span>
        </div>
        <button className="btn ghost" onClick={exportCSV}><Download size={15} /> Export KPI snapshot</button>
      </div>

      <div className="grid cols-4">
        <KpiCard label="Headcount" value={fmtNum(headcountLatest(hcME))} spark={sparkHC} hint="latest month-end" />
        <KpiCard label="Vol. turnover" value={fmtPct(turnoverByPeriod(hc)['Post-Reset'] ?? 0)} delta={`${(turnoverByPeriod(hc)['Post-Reset'] ?? 0) - (turnoverByPeriod(hc)['Pre-Reset'] ?? 0) >= 0 ? '+' : ''}${((turnoverByPeriod(hc)['Post-Reset'] ?? 0) - (turnoverByPeriod(hc)['Pre-Reset'] ?? 0)).toFixed(1)}pp vs pre`} deltaGoodWhen="down" spark={sparkTurn} suffix="" />
        <KpiCard label="Absence rate" value={absenceRate(hc, data.absence, data).toFixed(2)} suffix="%" deltaGoodWhen="down" hint="of available days" />
        <KpiCard label="Gender pay gap" value={m.pay.gap.toFixed(1)} suffix="%" deltaGoodWhen="down" hint={`median ${m.latestME}`} />
        <KpiCard label="eNPS (latest)" value={(m.waves.at(-1)?.enps ?? 0).toFixed(0)} delta={`${(m.waves.at(-1)?.enps ?? 0) - (m.waves[0]?.enps ?? 0) >= 0 ? '+' : ''}${((m.waves.at(-1)?.enps ?? 0) - (m.waves[0]?.enps ?? 0)).toFixed(0)} since Oct 24`} deltaGoodWhen="up" />
        <KpiCard label="Median time-to-fill" value={fmtNum(median(ttf.map(t => t.medianDays)))} suffix="days" deltaGoodWhen="down" hint="across families" />
      </div>

      <div className="grid cols-2">
        <ChartCard title="Voluntary turnover by month" sub="Annualised % · all filtered sites">
          <SimpleLine data={m.mt.map(r => ({ month: r.month, turnover: +r.annualised.toFixed(2) }))} x="month" y="turnover" name="Vol. turnover %" color="#0f4c5c" />
        </ChartCard>
        <ChartCard title="Time-to-fill by job family" sub="Median days · filled requisitions">
          <SimpleBar data={ttf.map(t => ({ family: t.family, days: +t.medianDays.toFixed(0) }))} x="family" y="days" name="Median days" color="#f2a541" horizontal height={280} />
        </ChartCard>
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h3>Top risks</h3>
          <div className="sub">Auto-generated from measured findings</div>
          {risks.map((r, i) => <div key={i} className="row mb" style={{ alignItems: 'flex-start' }}><Tag tone={r.tone}>!</Tag><span className="small">{r.text}</span></div>)}
        </div>
        <div className="card">
          <h3>Opportunities</h3>
          <div className="sub">Where the data supports investment</div>
          {opps.map((o, i) => <div key={i} className="row mb" style={{ alignItems: 'flex-start' }}><Tag tone={o.tone}>★</Tag><span className="small">{o.text}</span></div>)}
        </div>
      </div>

      <div className="card">
        <h3>Site-type turnover snapshot</h3>
        <div className="sub">Annualised voluntary turnover by site type, Pre vs Post-Reset</div>
        <DataTable
          columns={[
            { key: 'site_type', label: 'Site type' },
            { key: 'pre', label: 'Pre-Reset %', num: true, render: r => fmtPct(r.pre) },
            { key: 'post', label: 'Post-Reset %', num: true, render: r => fmtPct(r.post) },
            { key: 'delta', label: 'Change', num: true, render: r => <Tag tone={r.delta < 0 ? 'green' : 'red'}>{r.delta >= 0 ? '+' : ''}{r.delta.toFixed(1)}pp</Tag> },
          ]}
          rows={['Store', 'Distribution Centre', 'Contact Centre', 'Head Office'].map(st => {
            const sub = hc.filter(h => h.site_type === st)
            const t = turnoverByPeriod(sub)
            return { site_type: st, pre: t['Pre-Reset'] ?? 0, post: t['Post-Reset'] ?? 0, delta: (t['Post-Reset'] ?? 0) - (t['Pre-Reset'] ?? 0) }
          })}
        />
      </div>
      <div className="small muted">Measures: turnover = voluntary leavers ÷ month-end headcount rows × 12; absence = working days lost ÷ available working days; pay gap = median hourly rate gap at {m.latestME}; eNPS = % promoters − % detractors. Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

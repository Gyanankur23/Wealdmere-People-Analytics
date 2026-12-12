import React, { useEffect, useMemo, useState } from 'react'
import { useFilters } from '../filters'
import {
  turnoverByPeriod, absenceRate, payGapAt, availableMonthEnds, enpsByWave, timeToFillByFamily,
  firstYearStats, turnoverByGroup, fmtPct, fmtNum,
} from '../analytics'
import { Tag } from '../components'
import { ArrowDown, ArrowUp, Download, Check } from 'lucide-react'

interface Priority { id: string; title: string; evidence: string; impact: 'High' | 'Medium' | 'Low'; measure: string; enabled: boolean }

export default function Plan() {
  const { hc, hcME, data } = useFilters()
  const [items, setItems] = useState<Priority[]>([])
  const [loaded, setLoaded] = useState(false)

  const findings = useMemo(() => {
    const storeT = turnoverByPeriod(hc.filter(h => h.site_type === 'Store'))
    const nonT = turnoverByPeriod(hc.filter(h => h.site_type !== 'Store'))
    const storeDelta = (storeT['Post-Reset'] ?? 0) - (storeT['Pre-Reset'] ?? 0)
    const nonDelta = (nonT['Post-Reset'] ?? 0) - (nonT['Pre-Reset'] ?? 0)
    const abs = absenceRate(hc, data.absence, data)
    const latestME = availableMonthEnds(hcME).pop() ?? ''
    const gap = payGapAt(hcME, latestME)
    const waves = enpsByWave(data.survey)
    const ttf = timeToFillByFamily(data.recruitment, data)
    const fy = firstYearStats(data, hc)
    const worstSource = fy[0]
    const age = turnoverByGroup(hc, 'age_band')
    return { storeDelta, nonDelta, abs, gap, waves, ttf, worstSource, age, latestME }
  }, [hc, hcME, data])

  useEffect(() => {
    if (loaded) return
    const f = findings
    const gen: Priority[] = [
      {
        id: 'p1', title: 'Decide the future of the Store Rota & Pay Reset',
        evidence: `Store voluntary turnover moved ${f.storeDelta >= 0 ? '+' : ''}${f.storeDelta.toFixed(1)}pp Pre→Post-Reset vs ${f.nonDelta >= 0 ? '+' : ''}${f.nonDelta.toFixed(1)}pp at non-store control sites.`,
        impact: Math.abs(f.storeDelta - f.nonDelta) > 2 ? 'High' : 'Medium',
        measure: 'Vol Turnover Annualised · stores vs non-store · Pre vs Post-Reset', enabled: true,
      },
      {
        id: 'p2', title: 'Investigate within-grade pay equity',
        evidence: `Median gender pay gap ${f.gap.gap.toFixed(1)}% at ${f.latestME} snapshot; male median £${f.gap.male.toFixed(2)} vs female £${f.gap.female.toFixed(2)} (base pay only).`,
        impact: 'High', measure: 'Median hourly_rate by gender · month-end snapshot · headcount_flag=TRUE', enabled: true,
      },
      {
        id: 'p3', title: 'Target absence hotspots by site type and quarter',
        evidence: `Company sickness absence rate ${f.abs.toFixed(2)}% of available working days; peak quarter and site-type outliers visible on the Absence page.`,
        impact: 'Medium', measure: 'working_days_lost ÷ available_working_days by site_type/shift/quarter', enabled: true,
      },
      {
        id: 'p5', title: 'Rebalance recruitment channel investment',
        evidence: `Slowest family to fill: ${f.ttf[0]?.family ?? '—'} at ${f.ttf[0]?.medianDays.toFixed(0) ?? '—'} days median; fastest source acceptance varies widely — see channel scorecard.`,
        impact: 'Medium', measure: 'Median days_to_fill by job_family · acceptance by source', enabled: true,
      },
      {
        id: 'p4', title: 'Fix early-tenure attrition from weak sources',
        evidence: f.worstSource ? `Highest first-year resignation: ${f.worstSource.source} at ${f.worstSource.rate.toFixed(1)}% (cohort hired ≤ Sep 2025).` : 'First-year resignation analysis pending.',
        impact: 'High', measure: 'Voluntary exits <12 months ÷ hires by recruitment_source', enabled: true,
      },
      {
        id: 'p6', title: 'Address engagement drivers behind eNPS',
        evidence: `eNPS trajectory: ${f.waves.map(w => `${w.wave.split(' ')[0]} ${w.enps >= 0 ? '+' : ''}${w.enps.toFixed(0)}`).join(' → ')}.`,
        impact: 'Medium', measure: 'eNPS = % promoters − % detractors per survey wave', enabled: true,
      },
    ]
    setItems(gen)
    try {
      const saved = localStorage.getItem('wealdmere-plan-order')
      if (saved) {
        const order = JSON.parse(saved) as string[]
        setItems(prev => [...prev].sort((a, b) => {
          const ia = order.indexOf(a.id), ib = order.indexOf(b.id)
          return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        }))
      }
    } catch { /* ignore */ }
    setLoaded(true)
  }, [findings, loaded])

  const move = (i: number, dir: -1 | 1) => {
    setItems(prev => {
      const next = [...prev]
      const j = i + dir
      if (j < 0 || j >= next.length) return prev
      ;[next[i], next[j]] = [next[j], next[i]]
      localStorage.setItem('wealdmere-plan-order', JSON.stringify(next.map(x => x.id)))
      return next
    })
  }
  const toggle = (id: string) => setItems(prev => prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p))

  const exportMD = () => {
    const lines = ['# Wealdmere 2027 People Plan — priorities', '']
    items.filter(i => i.enabled).forEach((p, i) => {
      lines.push(`## ${i + 1}. ${p.title} (${p.impact} impact)`)
      lines.push(`- **Evidence:** ${p.evidence}`)
      lines.push(`- **Measure:** \`${p.measure}\``)
      lines.push('')
    })
    lines.push('Synthetic data, DataDNA December 2026 challenge.')
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'wealdmere-2027-people-plan.md'; a.click()
  }

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card row" style={{ justifyContent: 'space-between' }}>
        <div><h3 style={{ margin: 0 }}>2027 People Plan — prioritised recommendations</h3>
          <div className="sub" style={{ margin: 0 }}>Each card cites its measured finding · reorder persists in this browser</div></div>
        <button className="btn" onClick={exportMD}><Download size={15} /> Export plan (Markdown)</button>
      </div>

      {items.map((p, i) => (
        <div key={p.id} className="card priority-card" style={{ opacity: p.enabled ? 1 : 0.55 }}>
          <div className="between">
            <div className="row">
              <span className="muted small" style={{ fontWeight: 700 }}>#{i + 1}</span>
              <h3 style={{ margin: 0 }}>{p.title}</h3>
              <Tag tone={p.impact === 'High' ? 'red' : p.impact === 'Medium' ? 'amber' : 'grey'}>{p.impact} impact</Tag>
              {p.enabled && <Tag tone="green"><Check size={11} /> In plan</Tag>}
            </div>
            <div className="row">
              <button className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} title="Move up"><ArrowUp size={14} /></button>
              <button className="icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} title="Move down"><ArrowDown size={14} /></button>
              <button className={`btn sm ${p.enabled ? 'ghost' : ''}`} onClick={() => toggle(p.id)}>{p.enabled ? 'Remove' : 'Include'}</button>
            </div>
          </div>
          <p className="small" style={{ margin: '8px 0' }}>{p.evidence}</p>
          <details className="evidence">
            <summary>Evidence & method</summary>
            <pre>{p.measure}
Period: {data.dateByDate.size ? 'per global filters' : ''} · Synthetic data, DataDNA December 2026 challenge.</pre>
          </details>
        </div>
      ))}
      <div className="small muted">Recommendations are generated from the same measures shown across the dashboard; caveats apply where the data cannot establish causation (e.g., reset effect vs seasonality). Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

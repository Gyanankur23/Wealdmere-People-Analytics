import React, { useMemo, useState } from 'react'
import { useFilters } from '../filters'
import { recruitmentBySource, timeToFillByFamily, recruitmentFunnel, fmtNum } from '../analytics'
import { ChartCard, SimpleBar, Funnel, DataTable, Tag } from '../components'
import { num, str } from '../data/csv'

export default function Recruitment() {
  const { data, filters } = useFilters()
  const [excludeInternal, setExcludeInternal] = useState(true)
  const [family, setFamily] = useState('All')

  // filter recruitment rows by global site/region filters via location
  const recFiltered = useMemo(() => {
    return data.recruitment.filter(r => {
      const loc = data.locById.get(r.location_id)
      if (!loc) return false
      if (!filters.siteTypes.includes(str(loc.site_type))) return false
      if (filters.region !== 'All' && str(loc.region) !== filters.region) return false
      if (filters.storeFormat !== 'All' && str(loc.store_format) !== filters.storeFormat) return false
      if (filters.period !== 'All') {
        const d = data.dateByDate.get(str(r.opened_date))
        if (str(d?.reset_period) !== filters.period) return false
      }
      return true
    })
  }, [data, filters])

  const families = useMemo(() => Array.from(new Set(data.job.map(j => str(j.job_family)).filter(Boolean))).sort(), [data])
  const recByFamily = useMemo(() => {
    if (family === 'All') return recFiltered
    return recFiltered.filter(r => str(data.jobById.get(r.job_id)?.job_family) === family)
  }, [recFiltered, family, data])

  const sources = useMemo(() => recruitmentBySource(recByFamily, data, excludeInternal), [recByFamily, data, excludeInternal])
  const ttf = useMemo(() => timeToFillByFamily(recByFamily, data), [recByFamily, data])
  const funnel = useMemo(() => recruitmentFunnel(recByFamily), [recByFamily])

  const scorecard = useMemo(() => {
    // composite: faster fill + higher acceptance = better; normalise roughly
    const maxDays = Math.max(...sources.map(s => s.medianDays), 1)
    const maxAcc = Math.max(...sources.map(s => s.acceptance), 1)
    return sources.map(s => ({
      ...s,
      score: Math.round(100 * (0.5 * (1 - s.medianDays / maxDays) + 0.5 * (s.acceptance / maxAcc))),
    })).sort((a, b) => b.score - a.score)
  }, [sources])

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div className="row">
          <label className="small muted">Job family</label>
          <select value={family} onChange={e => setFamily(e.target.value)}>
            <option value="All">All families</option>{families.map(f => <option key={f}>{f}</option>)}
          </select>
        </div>
        <label className="row small" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={excludeInternal} onChange={e => setExcludeInternal(e.target.checked)} /> Exclude Internal source
        </label>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Median days-to-fill by job family" sub="Filled / Offer Accepted requisitions · mean shown as label">
          <SimpleBar data={ttf.map(t => ({ family: t.family.length > 18 ? t.family.slice(0, 18) + '…' : t.family, median: +t.medianDays.toFixed(0), mean: +t.meanDays.toFixed(0) }))} x="family" y="median" name="Median days" color="#0f4c5c" horizontal height={300} />
        </ChartCard>
        <ChartCard title="Recruitment funnel" sub="All filtered requisitions · stage volumes">
          <Funnel data={funnel} />
        </ChartCard>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Offer acceptance by source" sub="offers_accepted ÷ offers (%)">
          <SimpleBar data={sources.map(s => ({ source: s.source.length > 18 ? s.source.slice(0, 18) + '…' : s.source, acceptance: +s.acceptance.toFixed(1) }))} x="source" y="acceptance" name="Acceptance %" color="#2a9d8f" horizontal height={300} />
        </ChartCard>
        <ChartCard title="Time-to-fill vs acceptance" sub="Each bubble = one recruitment source">
          <SimpleBar data={sources.map(s => ({ source: s.source, days: +s.medianDays.toFixed(0) }))} x="source" y="days" name="Median days" color="#f2a541" horizontal height={300} />
        </ChartCard>
      </div>

      <div className="card">
        <h3>Channel scorecard</h3>
        <div className="sub">Composite score blends speed (median days-to-fill) and offer acceptance · ranked best → worst</div>
        <DataTable
          columns={[
            { key: 'rank', label: '#', render: (_, i) => i + 1 },
            { key: 'source', label: 'Source' },
            { key: 'medianDays', label: 'Median days', num: true, render: r => fmtNum(r.medianDays, 1) },
            { key: 'meanDays', label: 'Mean days', num: true, render: r => fmtNum(r.meanDays, 1) },
            { key: 'acceptance', label: 'Acceptance %', num: true, render: r => <Tag tone={r.acceptance > 60 ? 'green' : r.acceptance > 40 ? 'amber' : 'red'}>{r.acceptance.toFixed(1)}%</Tag> },
            { key: 'score', label: 'Score', num: true, render: r => <Tag tone={r.score >= 70 ? 'green' : r.score >= 45 ? 'amber' : 'red'}>{r.score}</Tag> },
          ]}
          rows={scorecard}
        />
      </div>
      <div className="small muted">Method: time-to-fill uses median days_to_fill (distribution is right-skewed); only Filled / Offer Accepted requisitions; Internal excluded by default for external channel comparison. Acceptance = Σ offers_accepted ÷ Σ offers. Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

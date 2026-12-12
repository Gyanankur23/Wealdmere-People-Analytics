import React, { useMemo, useState } from 'react'
import { useFilters } from '../filters'
import { absenceRate, absenceByGroup, absenceByQuarter, fmtPct } from '../analytics'
import { num, str } from '../data/csv'
import { ChartCard, SimpleBar, SimpleArea, DataTable, Modal, Tag } from '../components'
import { useData } from '../data/store'

export default function Absence() {
  const { hc, data, filters } = useFilters()
  const { data: full } = useData()
  const [siteModal, setSiteModal] = useState<string | null>(null)

  // filter absence rows by global filters via location + period via start_date
  const absenceFiltered = useMemo(() => data.absence.filter(a => {
    const loc = data.locById.get(a.location_id)
    if (!loc) return false
    if (!filters.siteTypes.includes(str(loc.site_type))) return false
    if (filters.region !== 'All' && str(loc.region) !== filters.region) return false
    if (filters.storeFormat !== 'All' && str(loc.store_format) !== filters.storeFormat) return false
    if (filters.period !== 'All') {
      const d = data.dateByDate.get(str(a.start_date))
      if (str(d?.reset_period) !== filters.period) return false
    }
    return true
  }), [data, filters])

  const rate = absenceRate(hc, absenceFiltered, data)
  const byType = absenceByGroup(hc, absenceFiltered, data, 'site_type')
  const byShift = absenceByGroup(hc, absenceFiltered, data, 'shift')
  const byQuarter = absenceByQuarter(hc, absenceFiltered, data)
  const bySite = absenceByGroup(hc, absenceFiltered, data, 'site_name')

  // monthly absence: lost days / available days
  const monthly = useMemo(() => {
    const daysMap = new Map<string, number>()
    for (const h of hc) if (h._hc === 1) daysMap.set(`${h.employee_id}|${h.month_key}`, (daysMap.get(`${h.employee_id}|${h.month_key}`) ?? 0) + h._days)
    const lost = new Map<string, number>()
    for (const a of absenceFiltered) {
      const m = str(a.start_date).slice(0, 7)
      lost.set(m, (lost.get(m) ?? 0) + num(a.working_days_lost))
    }
    const avail = new Map<string, number>()
    for (const [k, v] of daysMap) { const m = k.split('|')[1]; avail.set(m, (avail.get(m) ?? 0) + v) }
    return Array.from(new Set([...lost.keys(), ...avail.keys()])).sort().map(m => ({
      month: m, rate: +(avail.get(m) ? (lost.get(m)! / avail.get(m)!) * 100 : 0).toFixed(2),
    }))
  }, [hc, absenceFiltered])

  const modalSite = siteModal ? bySite.find(s => s.name === siteModal) : null
  const modalRows = siteModal ? absenceFiltered.filter(a => {
    const loc = data.locById.get(a.location_id)
    return str(loc?.site_name) === siteModal
  }).slice(0, 50) : []

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="grid cols-4">
        <div className="card kpi"><div className="label">Company absence rate</div><div className="value">{rate.toFixed(2)}%</div><div className="delta flat">working days lost ÷ available</div></div>
        <div className="card kpi"><div className="label">Highest site type</div><div className="value" style={{ fontSize: 20 }}>{byType[0]?.name ?? '—'}</div><div className="delta flat">{byType[0] ? byType[0].rate.toFixed(2) + '%' : ''}</div></div>
        <div className="card kpi"><div className="label">Highest shift</div><div className="value" style={{ fontSize: 20 }}>{byShift[0]?.name ?? '—'}</div><div className="delta flat">{byShift[0] ? byShift[0].rate.toFixed(2) + '%' : ''}</div></div>
        <div className="card kpi"><div className="label">Peak quarter</div><div className="value" style={{ fontSize: 20 }}>{byQuarter.sort((a, b) => b.rate - a.rate)[0]?.q ?? '—'}</div><div className="delta flat">seasonality check</div></div>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Absence rate by site type" sub="% of available working days lost">
          <SimpleBar data={byType.map(t => ({ type: t.name, rate: +t.rate.toFixed(2) }))} x="type" y="rate" name="Absence %" color="#0f4c5c" />
        </ChartCard>
        <ChartCard title="Absence rate by shift" sub="Day / Night / Weekend vs company average">
          <SimpleBar data={[...byShift.map(s => ({ shift: s.name, rate: +s.rate.toFixed(2) })), { shift: 'Company avg', rate: +rate.toFixed(2) }]} x="shift" y="rate" name="Absence %" color="#f2a541" />
        </ChartCard>
      </div>

      <div className="grid cols-2">
        <ChartCard title="Absence by quarter of year" sub="Same quarter across years pooled">
          <SimpleBar data={byQuarter.map(q => ({ q: q.q, rate: +q.rate.toFixed(2) }))} x="q" y="rate" name="Absence %" color="#2a9d8f" />
        </ChartCard>
        <ChartCard title="Monthly absence rate" sub="Working days lost ÷ available working days">
          <SimpleArea data={monthly} x="month" y="rate" name="Absence %" color="#e76f51" />
        </ChartCard>
      </div>

      <div className="card">
        <h3>Highest-absence sites</h3>
        <div className="sub">Click a row to inspect absence spells · rate = days lost ÷ available days</div>
        <DataTable
          columns={[
            { key: 'name', label: 'Site' },
            { key: 'rate', label: 'Absence %', num: true, render: r => <Tag tone={r.rate > rate * 1.5 ? 'red' : r.rate > rate ? 'amber' : 'green'}>{r.rate.toFixed(2)}%</Tag> },
          ]}
          rows={bySite.slice(0, 15)}
          onRowClick={r => setSiteModal(r.name)}
        />
      </div>

      {siteModal && (
        <Modal title={`Absence spells — ${siteModal}`} onClose={() => setSiteModal(null)}>
          {modalSite && <p className="small muted">Rate: <b>{modalSite.rate.toFixed(2)}%</b> · showing up to 50 spells</p>}
          <DataTable
            columns={[
              { key: 'start_date', label: 'Start' }, { key: 'end_date', label: 'End' },
              { key: 'duration_working_days', label: 'Days', num: true },
              { key: 'absence_reason', label: 'Reason' },
              { key: 'is_long_term', label: 'Long-term', render: r => r.is_long_term === 'TRUE' ? <Tag tone="amber">Yes</Tag> : <Tag> No</Tag> },
            ]}
            rows={modalRows}
          />
        </Modal>
      )}
      <div className="small muted">Method: absence rate = Σ working_days_lost ÷ Σ available_working_days, both filtered to the same population; quarter uses dim_date.quarter_of_year. Synthetic data, DataDNA December 2026 challenge.</div>
    </div>
  )
}

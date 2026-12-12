import { num, str } from './data/csv'
import type { Dataset, HCRow } from './data/types'

export const median = (xs: number[]): number => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
export const mean = (xs: number[]): number => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0
export const pct = (n: number, d: number) => d ? (n / d) * 100 : 0
export const fmtPct = (v: number, dp = 1) => `${v.toFixed(dp)}%`
export const fmtNum = (v: number, dp = 0) => v.toLocaleString(undefined, { maximumFractionDigits: dp })

// ---------- Turnover ----------
export interface MonthTurnover { month: string; leavers: number; headcount: number; annualised: number }

export function isVoluntaryLeaverRow(h: HCRow): boolean {
  return h.leaver_type === 'Voluntary' && !!h.termination_date && h.month_key === String(h.termination_date).slice(0, 7)
}

export function monthlyTurnover(hc: HCRow[]): MonthTurnover[] {
  const map = new Map<string, { leavers: number; hc: number }>()
  for (const h of hc) {
    const m = h.month_key
    if (!map.has(m)) map.set(m, { leavers: 0, hc: 0 })
    const e = map.get(m)!
    if (h._hc === 1) e.hc++
    if (isVoluntaryLeaverRow(h)) e.leavers++
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, e]) => ({ month, leavers: e.leavers, headcount: e.hc, annualised: pct(e.leavers, e.hc) * 12 }))
}

export function turnoverByPeriod(hc: HCRow[]): Record<string, number> {
  const map = new Map<string, { leavers: number; hc: number }>()
  for (const h of hc) {
    const p = h.reset_period || 'Unknown'
    if (!map.has(p)) map.set(p, { leavers: 0, hc: 0 })
    const e = map.get(p)!
    if (h._hc === 1) e.hc++
    if (isVoluntaryLeaverRow(h)) e.leavers++
  }
  const out: Record<string, number> = {}
  for (const [p, e] of map) out[p] = pct(e.leavers, e.hc) * 12
  return out
}

export function turnoverByGroup(hc: HCRow[], key: 'site_type' | 'site_name' | 'region' | 'job_family' | 'grade_code' | 'age_band' | 'shift'): { name: string; annualised: number; leavers: number; hc: number }[] {
  const map = new Map<string, { leavers: number; hc: number }>()
  for (const h of hc) {
    const name = str(h[key]) || 'Unknown'
    if (!map.has(name)) map.set(name, { leavers: 0, hc: 0 })
    const e = map.get(name)!
    if (h._hc === 1) e.hc++
    if (isVoluntaryLeaverRow(h)) e.leavers++
  }
  return Array.from(map.entries())
    .map(([name, e]) => ({ name, leavers: e.leavers, hc: e.hc, annualised: pct(e.leavers, e.hc) * 12 }))
    .sort((a, b) => b.annualised - a.annualised)
}

export function turnoverByPeriodAndGroup(hc: HCRow[], groupKey: 'site_type' | 'site_name'): Record<string, Record<string, number>> {
  const map = new Map<string, Map<string, { leavers: number; hc: number }>>()
  for (const h of hc) {
    const p = h.reset_period || 'Unknown'
    const g = str(h[groupKey]) || 'Unknown'
    if (!map.has(p)) map.set(p, new Map())
    const pm = map.get(p)!
    if (!pm.has(g)) pm.set(g, { leavers: 0, hc: 0 })
    const e = pm.get(g)!
    if (h._hc === 1) e.hc++
    if (isVoluntaryLeaverRow(h)) e.leavers++
  }
  const out: Record<string, Record<string, number>> = {}
  for (const [p, pm] of map) {
    out[p] = {}
    for (const [g, e] of pm) out[p][g] = pct(e.leavers, e.hc) * 12
  }
  return out
}

export function leaverReasons(hc: HCRow[], period?: string): { reason: string; count: number; share: number }[] {
  const rows = hc.filter(h => isVoluntaryLeaverRow(h) && (!period || h.reset_period === period))
  const map = new Map<string, number>()
  for (const h of rows) map.set(h.leaver_reason || 'Unknown', (map.get(h.leaver_reason || 'Unknown') ?? 0) + 1)
  const total = rows.length
  return Array.from(map.entries()).map(([reason, count]) => ({ reason, count, share: pct(count, total) })).sort((a, b) => b.count - a.count)
}

export function tenureAtExit(hc: HCRow[]): { band: string; count: number }[] {
  const bands = ['< 3 months', '3-6 months', '6-12 months', '1-2 years', '2-5 years', '5+ years']
  const counts = new Array(bands.length).fill(0)
  for (const h of hc) {
    if (!isVoluntaryLeaverRow(h)) continue
    const t = h._tenure
    const i = t < 3 ? 0 : t < 6 ? 1 : t < 12 ? 2 : t < 24 ? 3 : t < 60 ? 4 : 5
    counts[i]++
  }
  return bands.map((band, i) => ({ band, count: counts[i] }))
}

// ---------- Absence ----------
export function absenceRate(hc: HCRow[], absence: Dataset['absence'], data: Dataset): number {
  // denominator: available working days in filtered headcount for months containing absence
  const daysMap = new Map<string, number>()
  for (const h of hc) {
    if (h._hc !== 1) continue
    const k = `${h.employee_id}|${h.month_key}`
    daysMap.set(k, (daysMap.get(k) ?? 0) + h._days)
  }
  let lost = 0, avail = 0
  for (const a of absence) {
    const loc = data.locById.get(a.location_id)
    if (!loc) continue
    const month = String(a.start_date).slice(0, 7)
    const k = `${a.employee_id}|${month}`
    const d = daysMap.get(k)
    if (d !== undefined) { lost += num(a.working_days_lost); avail += d }
  }
  return pct(lost, avail)
}

export function absenceByGroup(hc: HCRow[], absence: Dataset['absence'], data: Dataset, key: 'site_type' | 'shift' | 'site_name'): { name: string; rate: number }[] {
  const daysMap = new Map<string, { days: number; site_type: string; shift: string; site_name: string }>()
  for (const h of hc) {
    if (h._hc !== 1) continue
    const k = `${h.employee_id}|${h.month_key}`
    const cur = daysMap.get(k) ?? { days: 0, site_type: h.site_type, shift: str(h.shift), site_name: h.site_name }
    cur.days += h._days
    daysMap.set(k, cur)
  }
  const agg = new Map<string, { lost: number; avail: number }>()
  for (const a of absence) {
    const month = String(a.start_date).slice(0, 7)
    const info = daysMap.get(`${a.employee_id}|${month}`)
    if (!info) continue
    const name = key === 'site_type' ? info.site_type : key === 'shift' ? info.shift : info.site_name
    if (!agg.has(name)) agg.set(name, { lost: 0, avail: 0 })
    const e = agg.get(name)!
    e.lost += num(a.working_days_lost); e.avail += info.days
  }
  return Array.from(agg.entries()).map(([name, e]) => ({ name, rate: pct(e.lost, e.avail) })).sort((a, b) => b.rate - a.rate)
}

export function absenceByQuarter(hc: HCRow[], absence: Dataset['absence'], data: Dataset): { q: string; rate: number }[] {
  const daysMap = new Map<string, { days: number; q: string }>()
  for (const h of hc) {
    if (h._hc !== 1) continue
    const d = data.dateByDate.get(String(h.month_end_date))
    const k = `${h.employee_id}|${h.month_key}`
    const cur = daysMap.get(k) ?? { days: 0, q: str(d?.quarter_of_year) }
    cur.days += h._days
    daysMap.set(k, cur)
  }
  const agg = new Map<string, { lost: number; avail: number }>()
  for (const a of absence) {
    const info = daysMap.get(`${a.employee_id}|${String(a.start_date).slice(0, 7)}`)
    if (!info || !info.q) continue
    if (!agg.has(info.q)) agg.set(info.q, { lost: 0, avail: 0 })
    const e = agg.get(info.q)!
    e.lost += num(a.working_days_lost); e.avail += info.days
  }
  return Array.from(agg.entries()).map(([q, e]) => ({ q: `Q${q}`, rate: pct(e.lost, e.avail) })).sort((a, b) => a.q.localeCompare(b.q))
}

// ---------- eNPS ----------
export function enps(rows: Dataset['survey']): number {
  if (!rows.length) return 0
  const promoters = rows.filter(r => num(r.enps_score) >= 9).length
  const detractors = rows.filter(r => num(r.enps_score) <= 6).length
  return pct(promoters, rows.length) - pct(detractors, rows.length)
}

export function enpsByWave(rows: Dataset['survey']): { wave: string; enps: number; n: number }[] {
  const map = new Map<string, Dataset['survey']>()
  for (const r of rows) {
    if (!map.has(r.survey_wave)) map.set(r.survey_wave, [])
    map.get(r.survey_wave)!.push(r)
  }
  const order = ['October 2024', 'October 2025', 'June 2026']
  return Array.from(map.entries())
    .map(([wave, rs]) => ({ wave, enps: enps(rs), n: rs.length }))
    .sort((a, b) => order.indexOf(a.wave) - order.indexOf(b.wave))
}

export function statementScores(rows: Dataset['survey']): { statement: string; avg: number }[] {
  const keys = ['q_rota_hours', 'q_fair_pay', 'q_career', 'q_manager', 'q_wellbeing'] as const
  const labels: Record<string, string> = {
    q_rota_hours: 'Rota & Hours', q_fair_pay: 'Fair Pay', q_career: 'Career', q_manager: 'Manager', q_wellbeing: 'Wellbeing',
  }
  return keys.map(k => ({ statement: labels[k], avg: mean(rows.map(r => num(r[k]))) }))
}

// ---------- Pay gap ----------
export function payGapAt(hcME: HCRow[], monthEnd: string): { male: number; female: number; gap: number; maleN: number; femaleN: number } {
  const rows = hcME.filter(h => String(h.month_end_date) === monthEnd)
  const male = median(rows.filter(r => r.gender === 'Male').map(r => r._rate))
  const female = median(rows.filter(r => r.gender === 'Female').map(r => r._rate))
  const maleN = rows.filter(r => r.gender === 'Male').length
  const femaleN = rows.filter(r => r.gender === 'Female').length
  return { male, female, gap: male && female ? pct(male - female, male) : 0, maleN, femaleN }
}

export function payByGradeGender(hcME: HCRow[], monthEnd: string): { grade: string; male: number; female: number }[] {
  const rows = hcME.filter(h => String(h.month_end_date) === monthEnd)
  const grades = Array.from(new Set(rows.map(r => r.grade_code))).sort()
  return grades.map(g => ({
    grade: g,
    male: median(rows.filter(r => r.grade_code === g && r.gender === 'Male').map(r => r._rate)),
    female: median(rows.filter(r => r.grade_code === g && r.gender === 'Female').map(r => r._rate)),
  }))
}

export function genderMixByGrade(hcME: HCRow[], monthEnd: string): { grade: string; malePct: number; femalePct: number }[] {
  const rows = hcME.filter(h => String(h.month_end_date) === monthEnd)
  const grades = Array.from(new Set(rows.map(r => r.grade_code))).sort()
  return grades.map(g => {
    const gr = rows.filter(r => r.grade_code === g)
    const m = gr.filter(r => r.gender === 'Male').length
    return { grade: g, malePct: pct(m, gr.length), femalePct: pct(gr.length - m, gr.length) }
  })
}

// ---------- Recruitment ----------
export interface SourceStats { source: string; medianDays: number; meanDays: number; acceptance: number; offers: number; accepted: number }

export function recruitmentBySource(rec: Dataset['recruitment'], data: Dataset, excludeInternal = true): SourceStats[] {
  const map = new Map<string, { days: number[]; offers: number; accepted: number }>()
  for (const r of rec) {
    if (excludeInternal && r.recruitment_source === 'Internal') continue
    if (r.status !== 'Filled' && r.status !== 'Offer Accepted') continue
    const s = r.recruitment_source || 'Unknown'
    if (!map.has(s)) map.set(s, { days: [], offers: 0, accepted: 0 })
    const e = map.get(s)!
    e.days.push(num(r.days_to_fill))
    e.offers += num(r.offers); e.accepted += num(r.offers_accepted)
  }
  return Array.from(map.entries()).map(([source, e]) => ({
    source, medianDays: median(e.days), meanDays: mean(e.days),
    acceptance: pct(e.accepted, e.offers), offers: e.offers, accepted: e.accepted,
  })).sort((a, b) => a.medianDays - b.medianDays)
}

export function timeToFillByFamily(rec: Dataset['recruitment'], data: Dataset): { family: string; medianDays: number; meanDays: number; n: number }[] {
  const map = new Map<string, number[]>()
  for (const r of rec) {
    if (r.status !== 'Filled' && r.status !== 'Offer Accepted') continue
    const jb = data.jobById.get(r.job_id)
    const fam = str(jb?.job_family) || 'Unknown'
    if (!map.has(fam)) map.set(fam, [])
    map.get(fam)!.push(num(r.days_to_fill))
  }
  return Array.from(map.entries()).map(([family, days]) => ({ family, medianDays: median(days), meanDays: mean(days), n: days.length })).sort((a, b) => b.medianDays - a.medianDays)
}

export function recruitmentFunnel(rec: Dataset['recruitment']): { stage: string; value: number }[] {
  const stages = ['applications', 'screened', 'interviewed', 'offers', 'offers_accepted'] as const
  const labels = ['Applications', 'Screened', 'Interviewed', 'Offers', 'Accepted']
  return stages.map((s, i) => ({ stage: labels[i], value: rec.reduce((a, r) => a + num(r[s]), 0) }))
}

// ---------- First-year leavers ----------
export function firstYearStats(data: Dataset, hc: HCRow[]): { source: string; hires: number; firstYearLeavers: number; rate: number }[] {
  // hires cohort: hired on/before 2025-09-30; leaver if voluntary and tenure at exit < 12 months
  const cutoff = '2025-09-30'
  const map = new Map<string, { hires: number; leavers: number }>()
  const seen = new Set<string>()
  for (const h of hc) {
    const empId = String(h.employee_id)
    if (seen.has(empId)) continue
    if (String(h.hire_date) > cutoff) continue
    const src = h.recruitment_source || 'Unknown'
    if (!map.has(src)) map.set(src, { hires: 0, leavers: 0 })
    const e = map.get(src)!
    e.hires++
    seen.add(empId)
    if (isVoluntaryLeaverRow(h)) {
      const hire = new Date(h.hire_date).getTime()
      const term = new Date(String(h.termination_date)).getTime()
      const months = (term - hire) / (1000 * 60 * 60 * 24 * 30.44)
      if (months < 12) e.leavers++
    }
  }
  return Array.from(map.entries()).map(([source, e]) => ({ source, hires: e.hires, firstYearLeavers: e.leavers, rate: pct(e.leavers, e.hires) })).sort((a, b) => b.rate - a.rate)
}

export function turnoverByAgeBand(hc: HCRow[]): { band: string; annualised: number }[] {
  return turnoverByGroup(hc, 'age_band').map(r => ({ band: r.name, annualised: r.annualised }))
}

// ---------- Headcount ----------
export function headcountLatest(hcME: HCRow[]): number {
  if (!hcME.length) return 0
  const latest = hcME.reduce((a, b) => String(a.month_end_date) > String(b.month_end_date) ? a : b)
  return hcME.filter(h => h.month_end_date === latest.month_end_date && h._hc === 1).length
}

export function headcountByMonth(hcME: HCRow[]): { month: string; headcount: number }[] {
  const map = new Map<string, number>()
  for (const h of hcME) if (h._hc === 1) map.set(h.month_key, (map.get(h.month_key) ?? 0) + 1)
  return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([month, headcount]) => ({ month, headcount }))
}

export function availableMonthEnds(hcME: HCRow[]): string[] {
  return Array.from(new Set(hcME.map(h => String(h.month_end_date)))).sort()
}

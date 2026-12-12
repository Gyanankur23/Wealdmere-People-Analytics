import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { loadCSV, num, bool, str } from './csv'
import type { Dataset, HCRow } from './types'

interface DataState { data: Dataset | null; error: string | null; reload: () => void }
const Ctx = createContext<DataState>({ data: null, error: null, reload: () => {} })

function buildDataset(raw: Record<string, RowAlias[]>) {
  const date = raw.date, employee = raw.employee, grade = raw.grade, job = raw.job
  const location = raw.location, absence = raw.absence, survey = raw.survey
  const headcountRaw = raw.headcount, recruitment = raw.recruitment

  const empById = new Map(employee.map(e => [e.employee_id, e]))
  const locById = new Map(location.map(l => [l.location_id, l]))
  const jobById = new Map(job.map(j => [j.job_id, j]))
  const gradeById = new Map(grade.map(g => [g.grade_id, g]))
  const dateByDate = new Map(date.map(d => [d.date, d]))

  const headcount: HCRow[] = headcountRaw.map(h => {
    const loc = locById.get(h.location_id) ?? {}
    const jb = jobById.get(h.job_id) ?? {}
    const gr = gradeById.get(jb.grade_id ?? '') ?? {}
    const emp = empById.get(h.employee_id) ?? {}
    const d = dateByDate.get(h.month_end_date) ?? {}
    return {
      ...h,
      site_type: str(loc.site_type), site_name: str(loc.site_name),
      region: str(loc.region), store_format: str(loc.store_format),
      job_family: str(jb.job_family), grade_code: str(gr.grade_code),
      gender: str(emp.gender),
      termination_date: str(emp.termination_date), leaver_type: str(emp.leaver_type),
      leaver_reason: str(emp.leaver_reason), recruitment_source: str(emp.recruitment_source),
      hire_date: str(emp.hire_date),
      month_key: String(h.month_end_date).slice(0, 7),
      reset_period: str(d.reset_period),
      _hc: num(h.headcount_flag ? '1' : '0'),
      _fte: num(h.fte), _rate: num(h.hourly_rate), _days: num(h.available_working_days),
      _hours: num(h.contracted_hours_per_week), _tenure: num(h.tenure_months),
      _salary: num(h.base_salary_fte),
    } as unknown as HCRow
  })

  const monthEndHC = headcount.filter(h => bool(h.headcount_flag))

  return { date, employee, grade, job, location, absence, survey, headcount, recruitment, empById, locById, jobById, dateByDate, monthEndHC } as Dataset
}

type RowAlias = Record<string, string>

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Dataset | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    setError(null)
    Promise.all([
      loadCSV('dim_date'), loadCSV('dim_employee'), loadCSV('dim_grade'), loadCSV('dim_job'),
      loadCSV('dim_location'), loadCSV('fact_absence'), loadCSV('fact_engagement_survey'),
      loadCSV('fact_headcount_monthly'), loadCSV('fact_recruitment'),
    ]).then(([date, employee, grade, job, location, absence, survey, headcount, recruitment]) => {
      if (!alive) return
      setData(buildDataset({ date, employee, grade, job, location, absence, survey, headcount, recruitment }))
    }).catch(e => { if (alive) setError(String(e)) })
    return () => { alive = false }
  }, [tick])

  const value = useMemo(() => ({ data, error, reload: () => setTick(t => t + 1) }), [data, error, tick])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData() { return useContext(Ctx) }

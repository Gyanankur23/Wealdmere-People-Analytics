import React, { createContext, useContext, useMemo, useState } from 'react'
import { useData } from './data/store'
import type { Dataset, HCRow } from './data/types'
import { str } from './data/csv'

export type Period = 'All' | 'Pre-Reset' | 'Transition' | 'Post-Reset'

export interface Filters {
  period: Period
  siteTypes: string[]
  region: string
  storeFormat: string
  jobFamily: string
  grade: string
  gender: string
}

const ALL_SITE_TYPES = ['Store', 'Distribution Centre', 'Contact Centre', 'Head Office']

const defaultFilters: Filters = {
  period: 'All', siteTypes: ALL_SITE_TYPES, region: 'All', storeFormat: 'All',
  jobFamily: 'All', grade: 'All', gender: 'All',
}

interface FilterCtx {
  filters: Filters
  setFilters: React.Dispatch<React.SetStateAction<Filters>>
  reset: () => void
  activeCount: number
  options: { regions: string[]; formats: string[]; families: string[]; grades: string[]; genders: string[] }
  hc: HCRow[]            // filtered headcount (all rows)
  hcME: HCRow[]          // filtered month-end headcount
  data: Dataset
}

const Ctx = createContext<FilterCtx | null>(null)

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const { data } = useData()
  const [filters, setFilters] = useState<Filters>(defaultFilters)

  const options = useMemo(() => {
    if (!data) return { regions: [], formats: [], families: [], grades: [], genders: [] }
    const uniq = (arr: (string | undefined)[]) => Array.from(new Set(arr.map(str).filter(Boolean))).sort()
    return {
      regions: uniq(data.location.map(l => l.region)),
      formats: uniq(data.location.map(l => l.store_format)),
      families: uniq(data.job.map(j => j.job_family)),
      grades: uniq(data.grade.map(g => g.grade_code)),
      genders: uniq(data.employee.map(e => e.gender)),
    }
  }, [data])

  const value = useMemo<FilterCtx | null>(() => {
    if (!data) return null
    const f = filters
    const siteOk = (r: { site_type?: string }) => f.siteTypes.includes(str(r.site_type))
    const dimOk = (r: { region?: string; store_format?: string; job_family?: string; grade_code?: string; gender?: string }) =>
      (f.region === 'All' || str(r.region) === f.region) &&
      (f.storeFormat === 'All' || str(r.store_format) === f.storeFormat) &&
      (f.jobFamily === 'All' || str(r.job_family) === f.jobFamily) &&
      (f.grade === 'All' || str(r.grade_code) === f.grade) &&
      (f.gender === 'All' || str(r.gender) === f.gender)
    const periodOk = (p: string) => f.period === 'All' || p === f.period

    const hc = data.headcount.filter(r => siteOk(r) && dimOk(r) && periodOk(r.reset_period))
    const hcME = data.monthEndHC.filter(r => siteOk(r) && dimOk(r) && periodOk(r.reset_period))

    const activeCount =
      (f.period !== 'All' ? 1 : 0) +
      (f.siteTypes.length !== ALL_SITE_TYPES.length ? 1 : 0) +
      (f.region !== 'All' ? 1 : 0) + (f.storeFormat !== 'All' ? 1 : 0) +
      (f.jobFamily !== 'All' ? 1 : 0) + (f.grade !== 'All' ? 1 : 0) + (f.gender !== 'All' ? 1 : 0)

    return {
      filters, setFilters, options, hc, hcME, data,
      activeCount,
      reset: () => setFilters(defaultFilters),
    }
  }, [data, filters])

  if (!value) return null
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useFilters() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useFilters outside provider')
  return c
}

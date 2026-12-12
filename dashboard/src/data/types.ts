import type { Row } from './csv'

export interface HCRow {
  [k: string]: string | number
  // joined fields added at load time
  site_type: string; site_name: string; region: string; store_format: string
  job_family: string; grade_code: string; gender: string
  termination_date: string; leaver_type: string; leaver_reason: string
  recruitment_source: string; hire_date: string
  month_key: string // yyyy-mm of month_end_date
  reset_period: string
  // numeric helpers
  _hc: number; _fte: number; _rate: number; _days: number
  _hours: number; _tenure: number; _salary: number
}

export interface Dataset {
  date: Row[]
  employee: Row[]
  grade: Row[]
  job: Row[]
  location: Row[]
  absence: Row[]
  survey: Row[]
  headcount: HCRow[]
  recruitment: Row[]
  // lookup maps
  empById: Map<string, Row>
  locById: Map<string, Row>
  jobById: Map<string, Row>
  dateByDate: Map<string, Row>
  // month-end headcount only
  monthEndHC: HCRow[]
}

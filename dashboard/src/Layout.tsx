import React from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, RotateCcw, UserMinus, UserPlus, CalendarOff, Scale, MessageSquareHeart, ClipboardList, BookOpen,
} from 'lucide-react'
import { useData } from './data/store'
import { useFilters, type Period } from './filters'
import { Skeleton } from './components'

type NavItem = { group: string } | { to: string; label: string; icon: React.ElementType; end?: boolean }
const NAV: NavItem[] = [
  { group: 'Overview' },
  { to: '/', label: 'Executive Overview', icon: LayoutDashboard, end: true },
  { group: 'Analysis' },
  { to: '/reset', label: 'The Reset', icon: RotateCcw },
  { to: '/retention', label: 'People Loss', icon: UserMinus },
  { to: '/recruitment', label: 'Recruitment', icon: UserPlus },
  { to: '/absence', label: 'Absence', icon: CalendarOff },
  { to: '/pay', label: 'Pay & Equity', icon: Scale },
  { to: '/engagement', label: 'Engagement', icon: MessageSquareHeart },
  { group: 'Plan' },
  { to: '/plan', label: '2027 People Plan', icon: ClipboardList },
  { to: '/method', label: 'Methodology', icon: BookOpen },
]

const TITLES: Record<string, string> = {
  '/': 'Executive Overview', '/reset': 'Did the Store Rota & Pay Reset Work?', '/retention': 'Where Are We Losing People?',
  '/recruitment': 'Recruitment Channel Analytics', '/absence': 'Sickness Absence & Wellbeing', '/pay': 'Gender Pay Gap Analysis',
  '/engagement': 'Employee Engagement', '/plan': '2027 People Plan', '/method': 'Methodology & Data',
}

const PERIODS: Period[] = ['All', 'Pre-Reset', 'Transition', 'Post-Reset']

export default function Layout() {
  const { data, error, reload } = useData()
  const { filters, setFilters, reset, activeCount, options } = useFilters()
  const loc = useLocation()

  if (error) {
    return (
      <div className="app"><div className="main" style={{ margin: 'auto', textAlign: 'center', padding: 60 }}>
        <h2>Failed to load data</h2><p className="muted">{error}</p>
        <button className="btn" onClick={reload}>Retry</button>
      </div></div>
    )
  }
  if (!data) {
    return <div className="app"><div className="main" style={{ padding: 40 }}><Skeleton height={400} /><div className="mt"><Skeleton height={300} /></div></div></div>
  }

  const set = (patch: Partial<typeof filters>) => setFilters(f => ({ ...f, ...patch }))
  const toggleSite = (s: string) => setFilters(f => ({
    ...f,
    siteTypes: f.siteTypes.includes(s) ? f.siteTypes.filter(x => x !== s) : [...f.siteTypes, s],
  }))

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <h1>Wealdmere</h1>
          <p>People Analytics · 2024–2026</p>
        </div>
        <nav className="nav">
          {NAV.map((n, i) => 'group' in n
            ? <div key={i} className="group-label">{n.group}</div>
            : <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => isActive ? 'active' : ''}>
                {React.createElement(n.icon, { size: 16 })}{n.label}
              </NavLink>)}
        </nav>
        <div className="sidebar-foot">Year-end review · Jan 2024 – Sep 2026</div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div>
            <h2>{TITLES[loc.pathname] ?? 'Wealdmere People Analytics'}</h2>
            <div className="crumb">Wealdmere Group · People Director year-end review</div>
          </div>
          {activeCount > 0 && <span className="badge">{activeCount} filter{activeCount > 1 ? 's' : ''} active</span>}
        </header>

        <div className="filterbar">
          <div className="fgroup">
            <label>Period</label>
            <div className="site-chips">
              {PERIODS.map(p => (
                <button key={p} className={`chip-btn ${filters.period === p ? 'on' : ''}`} onClick={() => set({ period: p })}>{p}</button>
              ))}
            </div>
          </div>
          <div className="fgroup">
            <label>Site type</label>
            <div className="site-chips">
              {['Store', 'Distribution Centre', 'Contact Centre', 'Head Office'].map(s => (
                <button key={s} className={`chip-btn ${filters.siteTypes.includes(s) ? 'on' : ''}`} onClick={() => toggleSite(s)}>{s}</button>
              ))}
            </div>
          </div>
          <div className="fgroup"><label>Region</label>
            <select value={filters.region} onChange={e => set({ region: e.target.value })}>
              <option value="All">All regions</option>{options.regions.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="fgroup"><label>Format</label>
            <select value={filters.storeFormat} onChange={e => set({ storeFormat: e.target.value })}>
              <option value="All">All formats</option>{options.formats.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="fgroup"><label>Job family</label>
            <select value={filters.jobFamily} onChange={e => set({ jobFamily: e.target.value })}>
              <option value="All">All families</option>{options.families.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="fgroup"><label>Grade</label>
            <select value={filters.grade} onChange={e => set({ grade: e.target.value })}>
              <option value="All">All grades</option>{options.grades.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="fgroup"><label>Gender</label>
            <select value={filters.gender} onChange={e => set({ gender: e.target.value })}>
              <option value="All">All</option>{options.genders.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <button className="btn ghost sm" onClick={reset}>Reset filters</button>
        </div>

        <main className="content"><Outlet /></main>
        <footer className="footer-note">Synthetic data, DataDNA December 2026 challenge. Wealdmere Group is a fictional retailer; all figures are simulated.</footer>
      </div>
    </div>
  )
}

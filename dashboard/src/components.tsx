import React from 'react'
import { ArrowDownRight, ArrowUpRight, Minus, TrendingUp, TrendingDown } from 'lucide-react'
import {
  ResponsiveContainer, LineChart, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ScatterChart, Scatter, ZAxis, RadarChart,
  Radar as RRadar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, FunnelChart, Funnel as RFunnel, LabelList, Line as RechartsLine,
} from 'recharts'

export const COLORS = ['#0f4c5c', '#f2a541', '#7c9eb2', '#2a9d8f', '#e76f51', '#8d99ae', '#b5838d', '#6d6875']
export const PERIOD_COLORS: Record<string, string> = { 'Pre-Reset': '#cbd5e1', 'Transition': '#f2a541', 'Post-Reset': '#0f4c5c' }

export function KpiCard({ label, value, delta, deltaGoodWhen, spark, suffix, hint }: {
  label: string; value: string; delta?: string; deltaGoodWhen?: 'up' | 'down'; spark?: number[]; suffix?: string; hint?: string
}) {
  let cls = 'flat'
  if (delta && deltaGoodWhen) {
    const up = delta.trim().startsWith('+') || delta.trim().startsWith('↑')
    cls = (up && deltaGoodWhen === 'up') || (!up && deltaGoodWhen === 'down') ? 'up-good' : 'up-bad'
  }
  const Icon = delta && (delta.includes('+') || delta.trim().startsWith('↑')) ? TrendingUp : TrendingDown
  return (
    <div className="card kpi">
      <div className="label">{label}</div>
      <div className="value">{value}{suffix && <span className="small muted"> {suffix}</span>}</div>
      {delta && <div className={`delta ${cls}`}><Icon size={14} />{delta}{hint && <span className="muted small"> {hint}</span>}</div>}
      {spark && spark.length > 1 && (
        <div className="spark">
          <ResponsiveContainer>
            <AreaChart data={spark.map((v, i) => ({ i, v }))}>
              <Area type="monotone" dataKey="v" stroke="#0f4c5c" fill="#0f4c5c22" strokeWidth={1.5} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

export function ChartCard({ title, sub, children, actions, tall }: {
  title: string; sub?: string; children: React.ReactNode; actions?: React.ReactNode; tall?: boolean
}) {
  return (
    <div className="card">
      <div className="card-head">
        <div><h3>{title}</h3>{sub && <div className="sub">{sub}</div>}</div>
        {actions}
      </div>
      <div className={tall ? 'chart-box tall' : 'chart-box'}>{children}</div>
    </div>
  )
}

const tooltipStyle = { fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,.08)' }

export function SimpleLine({ data, x, y, name, color = '#0f4c5c', dashed, height }: {
  data: any[]; x: string; y: string; name?: string; color?: string; dashed?: boolean; height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
        <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={45} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <RechartsLine type="monotone" dataKey={y} name={name ?? y} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '6 4' : undefined} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function MultiLine({ data, lines, x = 'name', height }: { data: any[]; lines: { key: string; name?: string; color?: string; dashed?: boolean }[]; x?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
        <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={45} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {lines.map(l => <RechartsLine key={l.key} type="monotone" dataKey={l.key} name={l.name ?? l.key} stroke={l.color ?? '#0f4c5c'} strokeWidth={2} strokeDasharray={l.dashed ? '6 4' : undefined} dot={false} isAnimationActive={false} />)}
      </LineChart>
    </ResponsiveContainer>
  )
}

export function SimpleBar({ data, x, y, name, color = '#0f4c5c', horizontal, height, onClick, layout }: {
  data: any[]; x: string; y: string; name?: string; color?: string | ((d: any) => string); horizontal?: boolean; height?: number; onClick?: (d: any) => void; layout?: 'vertical' | 'horizontal'
}) {
  const horiz = horizontal || layout === 'vertical'
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <BarChart data={data} layout={horiz ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 0, left: horiz ? 10 : -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
        {horiz ? (<>
          <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={110} />
        </>) : (<>
          <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={45} />
        </>)}
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#0f4c5c10' }} />
        <Bar dataKey={y} name={name ?? y} fill={typeof color === 'string' ? color : undefined} radius={[4, 4, 0, 0]} isAnimationActive={false}
          onClick={onClick ? (d: any) => onClick(d) : undefined}>
          {typeof color === 'function' && data.map((d, i) => <Cell key={i} fill={color(d)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function StackedBar({ data, x, keys, height }: { data: any[]; x: string; keys: { key: string; name: string; color: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
        <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={45} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {keys.map(k => <Bar key={k.key} dataKey={k.key} name={k.name} stackId="a" fill={k.color} isAnimationActive={false} />)}
      </BarChart>
    </ResponsiveContainer>
  )
}

export function SimplePie({ data, nameKey, valueKey, height, colors = COLORS, centerLabel }: {
  data: any[]; nameKey: string; valueKey: string; height?: number; colors?: string[]; centerLabel?: string
}) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <PieChart>
        <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius="55%" outerRadius="80%" paddingAngle={2} isAnimationActive={false}>
          {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
          <LabelList dataKey={valueKey} position="outside" style={{ fontSize: 11, fill: '#64748b' }} />
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {centerLabel && <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 18, fontWeight: 700, fill: '#0f4c5c' }}>{centerLabel}</text>}
      </PieChart>
    </ResponsiveContainer>
  )
}

export function SimpleArea({ data, x, y, name, color = '#0f4c5c', height, stacked }: {
  data: any[]; x: string; y: string; name?: string; color?: string; height?: number; stacked?: boolean
}) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
        <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={45} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey={y} name={name ?? y} stroke={color} fill={color} fillOpacity={0.18} stackId={stacked ? 'a' : undefined} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function ScatterPlot({ data, x, y, z, xLabel, yLabel, height, onClick }: {
  data: any[]; x: string; y: string; z?: string; xLabel: string; yLabel: string; height?: number; onClick?: (d: any) => void
}) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <ScatterChart margin={{ top: 8, right: 16, bottom: 20, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f5" />
        <XAxis dataKey={x} name={xLabel} tick={{ fontSize: 11 }} label={{ value: xLabel, position: 'insideBottom', offset: -8, fontSize: 11, fill: '#64748b' }} />
        <YAxis dataKey={y} name={yLabel} tick={{ fontSize: 11 }} label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }} />
        {z && <ZAxis dataKey={z} range={[40, 400]} />}
        <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: '3 3' }} />
        <Scatter data={data} fill="#0f4c5c" isAnimationActive={false} onClick={onClick ? (d: any) => onClick(d) : undefined} />
      </ScatterChart>
    </ResponsiveContainer>
  )
}

export function Radar({ data, height }: { data: { subject: string; value: number; fullMark?: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="#e2e8f0" />
        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#475569' }} />
        <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 10 }} tickCount={6} />
        <RRadar dataKey="value" stroke="#0f4c5c" fill="#0f4c5c" fillOpacity={0.3} isAnimationActive={false} />
        <Tooltip contentStyle={tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

export function Funnel({ data, height }: { data: { stage: string; value: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height ?? '100%'}>
      <FunnelChart>
        <Tooltip contentStyle={tooltipStyle} />
        <RFunnel data={data} dataKey="value" nameKey="stage" isAnimationActive={false}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          <LabelList position="right" fill="#475569" fontSize={11} />
        </RFunnel>
      </FunnelChart>
    </ResponsiveContainer>
  )
}

export function DataTable({ columns, rows, onRowClick, maxRows }: {
  columns: { key: string; label: string; num?: boolean; render?: (row: any, index: number) => React.ReactNode }[]
  rows: any[]; onRowClick?: (row: any) => void; maxRows?: number
}) {
  const shown = maxRows ? rows.slice(0, maxRows) : rows
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="dt">
        <thead><tr>{columns.map(c => <th key={c.key} className={c.num ? 'num' : ''}>{c.label}</th>)}</tr></thead>
        <tbody>
          {shown.map((r, i) => (
            <tr key={i} onClick={onRowClick ? () => onRowClick(r) : undefined} style={onRowClick ? { cursor: 'pointer' } : undefined}>
              {columns.map(c => <td key={c.key} className={c.num ? 'num' : ''}>{c.render ? c.render(r, i) : r[c.key]}</td>)}
            </tr>
          ))}
          {!shown.length && <tr><td colSpan={columns.length} className="muted" style={{ textAlign: 'center', padding: 20 }}>No data for current filters</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="between"><h3>{title}</h3><button className="icon-btn" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  )
}

export function Tag({ children, tone = 'grey' }: { children: React.ReactNode; tone?: 'green' | 'red' | 'amber' | 'teal' | 'grey' }) {
  return <span className={`tag ${tone}`}>{children}</span>
}

export function Delta({ value, invertGood = false, suffix = 'pp' }: { value: number; invertGood?: boolean; suffix?: string }) {
  if (Math.abs(value) < 0.05) return <span className="delta flat"><Minus size={13} />0.0{suffix}</span>
  const up = value > 0
  const good = invertGood ? !up : up
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return <span className={`delta ${good ? 'up-good' : 'up-bad'}`}><Icon size={13} />{up ? '+' : ''}{value.toFixed(1)}{suffix}</span>
}

export function Skeleton({ height = 120 }: { height?: number }) {
  return <div className="skeleton" style={{ height }} />
}

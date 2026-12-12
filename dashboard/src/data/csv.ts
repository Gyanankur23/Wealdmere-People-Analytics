export type Row = Record<string, string>

export function parseCSV(text: string): Row[] {
  const rows: string[][] = []
  let cur: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ }
        else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === ',') { cur.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      cur.push(field); field = ''
      if (cur.length > 1 || cur[0] !== '') rows.push(cur)
      cur = []
    } else field += c
  }
  if (field !== '' || cur.length) { cur.push(field); rows.push(cur) }
  if (!rows.length) return []
  const header = rows[0]
  return rows.slice(1).map(r => {
    const o: Row = {}
    header.forEach((h, i) => { o[h] = r[i] ?? '' })
    return o
  })
}

export async function loadCSV(name: string): Promise<Row[]> {
  const res = await fetch(`/data/${name}.csv`)
  if (!res.ok) throw new Error(`Failed to load ${name}.csv (${res.status})`)
  return parseCSV(await res.text())
}

export const num = (v: string | number | undefined | null): number => {
  const n = parseFloat(String(v ?? ''))
  return Number.isFinite(n) ? n : 0
}
export const str = (v: string | number | undefined | null): string => v == null ? '' : String(v)
export const bool = (v: string | number | undefined | null): boolean => v === 'TRUE' || v === 'true' || v === '1' || v === 1

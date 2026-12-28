import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { idCounters } from '@/lib/db/schema'

type Executor = Pick<typeof db, 'insert'>

/** Atomically allocates the next sequential ID, e.g. AFQ-T-2026-0007 or AFQ-S-2026-0153. */
export async function nextCode(exec: Executor, orgId: string, prefix: string, kind: 'T' | 'S') {
  const year = new Date().getFullYear()
  const [row] = await exec
    .insert(idCounters)
    .values({ orgId, kind, year, value: 1 })
    .onConflictDoUpdate({
      target: [idCounters.orgId, idCounters.kind, idCounters.year],
      set: { value: sql`${idCounters.value} + 1` },
    })
    .returning({ value: idCounters.value })
  return `${prefix}-${kind}-${year}-${String(row.value).padStart(4, '0')}`
}

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). Returns header-keyed rows. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let field = ''
  let row: string[] = []
  let inQuotes = false
  const input = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  if (field.length || row.length) {
    row.push(field)
    rows.push(row)
  }
  const nonEmpty = rows.filter((r) => r.some((c) => c.trim() !== ''))
  if (nonEmpty.length < 2) return []
  const header = nonEmpty[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'))
  return nonEmpty.slice(1).map((r) => Object.fromEntries(header.map((h, idx) => [h, (r[idx] ?? '').trim()])))
}

export function letterGrade(percent: number) {
  if (percent >= 90) return { letter: 'A', points: 4, remark: 'Excellent (Mumtaz)' }
  if (percent >= 80) return { letter: 'B', points: 3, remark: 'Very Good (Jayyid Jiddan)' }
  if (percent >= 70) return { letter: 'C', points: 2, remark: 'Good (Jayyid)' }
  if (percent >= 60) return { letter: 'D', points: 1, remark: 'Pass (Maqbul)' }
  return { letter: 'F', points: 0, remark: 'Fail' }
}

export const TERMS = ['Term 1', 'Term 2', 'Term 3', 'Final'] as const

export type ActionResult = { ok: boolean; message: string } | null

export function errorMessage(err: unknown) {
  if (err instanceof Error && err.name === 'AuthzError') return err.message
  if (err instanceof Error && 'issues' in err) return 'Please check the form fields and try again.'
  console.error('[action error]', err)
  return 'Something went wrong. Please try again.'
}

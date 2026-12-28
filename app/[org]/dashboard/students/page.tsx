import Link from 'next/link'
import { and, asc, desc, eq, ilike, inArray, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { branches, studentSubjects, students } from '@/lib/db/schema'
import { requireStaffPage } from '@/lib/authz'
import { setStudentStatus } from '@/app/actions/staff'
import { PageHeader, Panel, StatusPill, fieldClass } from '@/components/dashboard/page-header'
import { ActionButton } from '@/components/dashboard/action-button'
import { Button } from '@/components/ui/button'

const STATUSES = ['PENDING', 'ACTIVE', 'COMPLETED', 'WITHDRAWN', 'SUSPENDED']

export default async function StudentsPage({ params, searchParams }: { params: Promise<{ org: string }>; searchParams: Promise<{ status?: string; q?: string }> }) {
  const { org: slug } = await params
  const { status, q } = await searchParams
  const ctx = await requireStaffPage(slug)
  const orgId = ctx.org.id

  let scopedIds: string[] | undefined
  if (ctx.subjectIds !== 'ALL') {
    const rows = ctx.subjectIds.length
      ? await db.selectDistinct({ id: studentSubjects.studentId }).from(studentSubjects).where(inArray(studentSubjects.subjectId, ctx.subjectIds))
      : []
    scopedIds = rows.map((r) => r.id)
  }

  const term = q?.trim().slice(0, 80)
  const rows = scopedIds?.length === 0 ? [] : await db
    .select({ s: students, branch: branches.name })
    .from(students)
    .leftJoin(branches, eq(branches.id, students.branchId))
    .where(and(
      eq(students.orgId, orgId),
      STATUSES.includes(status ?? '') ? eq(students.status, status as 'ACTIVE') : undefined,
      scopedIds ? inArray(students.id, scopedIds) : undefined,
      term ? or(ilike(students.fullName, `%${term}%`), ilike(students.studentCode, `%${term}%`)) : undefined,
    ))
    .orderBy(asc(students.status), desc(students.createdAt))
    .limit(300)

  return (
    <>
      <PageHeader title={`Students (${rows.length})`} description={ctx.isAdmin ? 'Approve registrations, update status and open transcripts.' : 'Students enrolled in your subjects.'} />
      <form className="flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search students</label>
        <input id="q" name="q" defaultValue={term} placeholder="Search name or ID" className={`${fieldClass} max-w-xs`} />
        <label htmlFor="status" className="sr-only">Filter status</label>
        <select id="status" name="status" defaultValue={status ?? ''} className={`${fieldClass} w-auto`}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Button type="submit" variant="outline">Filter</Button>
      </form>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-2 pr-3">ID</th><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Branch</th>
                <th className="py-2 pr-3">Guardian</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ s, branch }) => (
                <tr key={s.id} className="border-b border-border">
                  <td className="py-2.5 pr-3 font-mono text-xs">{s.studentCode}</td>
                  <td className="py-2.5 pr-3 font-semibold">{s.fullName}</td>
                  <td className="py-2.5 pr-3">{branch ?? '-'}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{[s.guardianName, s.guardianPhone].filter(Boolean).join(' · ') || '-'}</td>
                  <td className="py-2.5 pr-3"><StatusPill status={s.status} /></td>
                  <td className="py-2.5">
                    <div className="flex justify-end gap-2">
                      {ctx.isAdmin && s.status === 'PENDING' && <ActionButton variant="default" action={setStudentStatus.bind(null, orgId, s.id, 'ACTIVE')}>Approve</ActionButton>}
                      {ctx.isAdmin && s.status === 'ACTIVE' && <ActionButton action={setStudentStatus.bind(null, orgId, s.id, 'COMPLETED')} confirm="Mark as graduated / completed?">Graduate</ActionButton>}
                      <Link href={`/${slug}/dashboard/students/${s.id}`} className="inline-flex h-7 items-center rounded-md px-2.5 text-sm font-medium hover:bg-muted">Transcript</Link>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No students found.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  )
}

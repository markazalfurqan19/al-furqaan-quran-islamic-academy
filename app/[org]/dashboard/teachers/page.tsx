import { asc, desc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { branches, subjects, teacherBranches, teacherSubjects, teachers } from '@/lib/db/schema'
import { requireStaffPage } from '@/lib/authz'
import { setTeacherStatus } from '@/app/actions/staff'
import { PageHeader, Panel, StatusPill } from '@/components/dashboard/page-header'
import { ActionButton } from '@/components/dashboard/action-button'
import { AssignmentEditor } from '@/components/dashboard/assignment-editor'

export default async function TeachersPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params
  const ctx = await requireStaffPage(slug, { adminOnly: true })
  const orgId = ctx.org.id
  const rows = await db.select().from(teachers).where(eq(teachers.orgId, orgId)).orderBy(asc(teachers.status), desc(teachers.createdAt))
  const ids = rows.map((t) => t.id)
  const [ts, tb, subjectRows, branchRows] = await Promise.all([
    ids.length ? db.select().from(teacherSubjects).where(inArray(teacherSubjects.teacherId, ids)) : [],
    ids.length ? db.select().from(teacherBranches).where(inArray(teacherBranches.teacherId, ids)) : [],
    db.select().from(subjects).where(eq(subjects.orgId, orgId)).orderBy(asc(subjects.name)),
    db.select().from(branches).where(eq(branches.orgId, orgId)).orderBy(asc(branches.name)),
  ])
  const subjectName = new Map(subjectRows.map((s) => [s.id, s.name]))
  const branchName = new Map(branchRows.map((b) => [b.id, b.name]))

  return (
    <>
      <PageHeader title={`Teachers (${rows.length})`} description="Approve applications and manage which branches and subjects each teacher covers. Teachers only see data for their assigned subjects." />
      <Panel>
        {rows.length === 0 && <p className="text-sm text-muted-foreground">No teachers yet. Share the teacher registration link or use bulk import.</p>}
        <ul className="flex flex-col divide-y divide-border">
          {rows.map((t) => {
            const sIds = ts.filter((x) => x.teacherId === t.id).map((x) => x.subjectId)
            const bIds = tb.filter((x) => x.teacherId === t.id).map((x) => x.branchId)
            return (
              <li key={t.id} className="flex flex-col gap-3 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="flex items-center gap-2 font-bold">{t.fullName} <StatusPill status={t.status} /></span>
                    <span className="text-xs text-muted-foreground">
                      <span className="font-mono">{t.teacherCode}</span> · {[t.email, t.phone, t.qualification].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {t.status !== 'APPROVED' && <ActionButton variant="default" action={setTeacherStatus.bind(null, orgId, t.id, 'APPROVED')}>Approve</ActionButton>}
                    {t.status === 'PENDING' && <ActionButton action={setTeacherStatus.bind(null, orgId, t.id, 'REJECTED')}>Reject</ActionButton>}
                    {t.status === 'APPROVED' && <ActionButton action={setTeacherStatus.bind(null, orgId, t.id, 'SUSPENDED')} confirm="Suspend this teacher?">Suspend</ActionButton>}
                  </div>
                </div>
                <p className="text-sm">
                  <span className="text-muted-foreground">Branches: </span>{bIds.map((id) => branchName.get(id)).filter(Boolean).join(', ') || '-'}
                  <span className="text-muted-foreground"> · Subjects: </span>{sIds.map((id) => subjectName.get(id)).filter(Boolean).join(', ') || '-'}
                </p>
                <AssignmentEditor
                  orgId={orgId}
                  teacherId={t.id}
                  subjects={subjectRows.map((s) => ({ id: s.id, label: s.name }))}
                  branches={branchRows.map((b) => ({ id: b.id, label: b.name }))}
                  initialSubjects={sIds}
                  initialBranches={bIds}
                />
              </li>
            )
          })}
        </ul>
      </Panel>
    </>
  )
}

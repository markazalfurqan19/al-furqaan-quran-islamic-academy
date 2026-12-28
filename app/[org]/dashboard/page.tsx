import Link from 'next/link'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { contactMessages, exams, students, subjects, teachers } from '@/lib/db/schema'
import { requireStaffPage } from '@/lib/authz'
import { PageHeader, Panel, StatusPill } from '@/components/dashboard/page-header'

export default async function DashboardHome({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params
  const ctx = await requireStaffPage(slug)
  const orgId = ctx.org.id
  const base = `/${slug}/dashboard`
  const subjectFilter = ctx.subjectIds === 'ALL' ? undefined : ctx.subjectIds

  const [studentCount, teacherCount, pendingStudents, pendingTeachers, unread, mySubjects, recentExams] = await Promise.all([
    db.$count(students, eq(students.orgId, orgId)),
    db.$count(teachers, and(eq(teachers.orgId, orgId), eq(teachers.status, 'APPROVED'))),
    db.$count(students, and(eq(students.orgId, orgId), eq(students.status, 'PENDING'))),
    db.$count(teachers, and(eq(teachers.orgId, orgId), eq(teachers.status, 'PENDING'))),
    db.$count(contactMessages, and(eq(contactMessages.orgId, orgId), eq(contactMessages.isRead, false))),
    subjectFilter?.length === 0
      ? Promise.resolve([])
      : db.select().from(subjects).where(and(eq(subjects.orgId, orgId), subjectFilter ? inArray(subjects.id, subjectFilter) : undefined)),
    subjectFilter?.length === 0
      ? Promise.resolve([])
      : db.select().from(exams).where(and(eq(exams.orgId, orgId), subjectFilter ? inArray(exams.subjectId, subjectFilter) : undefined)).orderBy(desc(exams.createdAt)).limit(5),
  ])

  const stats = ctx.isAdmin
    ? [
        { label: 'Students', value: studentCount, href: `${base}/students` },
        { label: 'Active teachers', value: teacherCount, href: `${base}/teachers` },
        { label: 'Pending approvals', value: pendingStudents + pendingTeachers, href: `${base}/students?status=PENDING` },
        { label: 'Unread messages', value: unread, href: `${base}/messages` },
      ]
    : [
        { label: 'My subjects', value: mySubjects.length, href: `${base}/attendance` },
        { label: 'My exams', value: recentExams.length, href: `${base}/exams` },
      ]

  return (
    <>
      <PageHeader title={`Assalamu alaikum, ${ctx.user.name.split(' ')[0]}`} description={`${ctx.org.name} management console.`} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary">
            <span className="text-3xl font-extrabold tabular-nums">{s.value}</span>
            <span className="text-sm text-muted-foreground">{s.label}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={ctx.isAdmin ? 'All subjects' : 'My subjects'}>
          {mySubjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No subjects assigned yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {mySubjects.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="font-semibold">{s.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{s.code}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent examinations">
          {recentExams.length === 0 ? (
            <p className="text-sm text-muted-foreground">No exams yet. <Link href={`${base}/exams`} className="font-semibold text-primary hover:underline">Create one</Link></p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {recentExams.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link href={`${base}/exams/${e.id}`} className="font-semibold hover:text-primary">{e.title}</Link>
                  <StatusPill status={e.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  )
}

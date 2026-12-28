import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { branches, subjects } from '@/lib/db/schema'
import { requireStaffPage } from '@/lib/authz'
import { addBranch, addSubject, deleteBranch, toggleSubject } from '@/app/actions/staff'
import { PageHeader, Panel } from '@/components/dashboard/page-header'
import { ActionButton } from '@/components/dashboard/action-button'
import { ActionForm, SubmitButton } from '@/components/action-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default async function StructurePage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params
  const ctx = await requireStaffPage(slug, { adminOnly: true })
  const orgId = ctx.org.id
  const [branchRows, subjectRows] = await Promise.all([
    db.select().from(branches).where(eq(branches.orgId, orgId)).orderBy(asc(branches.name)),
    db.select().from(subjects).where(eq(subjects.orgId, orgId)).orderBy(asc(subjects.code)),
  ])

  return (
    <>
      <PageHeader title="Branches & subjects" description="Branches and subjects appear as choices on the teacher and student registration forms." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title={`Branches (${branchRows.length})`}>
          <ActionForm action={addBranch.bind(null, orgId)} resetOnSuccess className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <div className="flex flex-col gap-1.5"><Label htmlFor="b-name">Name</Label><Input id="b-name" name="name" required /></div>
            <div className="flex flex-col gap-1.5"><Label htmlFor="b-city">City</Label><Input id="b-city" name="city" /></div>
            <div className="flex flex-col gap-1.5"><Label htmlFor="b-phone">Phone</Label><Input id="b-phone" name="phone" /></div>
            <SubmitButton>Add</SubmitButton>
          </ActionForm>
          <ul className="flex flex-col divide-y divide-border">
            {branchRows.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span><span className="font-semibold">{b.name}</span> <span className="text-muted-foreground">{[b.city, b.phone].filter(Boolean).join(' · ')}</span></span>
                <ActionButton variant="ghost" action={deleteBranch.bind(null, orgId, b.id)} confirm={`Delete branch ${b.name}?`}>Remove</ActionButton>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={`Subjects (${subjectRows.length})`}>
          <ActionForm action={addSubject.bind(null, orgId)} resetOnSuccess className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5"><Label htmlFor="s-code">Code</Label><Input id="s-code" name="code" placeholder="HIFZ-201" required /></div>
            <div className="flex flex-col gap-1.5 sm:col-span-2"><Label htmlFor="s-name">Name</Label><Input id="s-name" name="name" required /></div>
            <div className="flex flex-col gap-1.5"><Label htmlFor="s-ar">Arabic name</Label><Input id="s-ar" name="nameAr" dir="rtl" /></div>
            <div className="flex flex-col gap-1.5"><Label htmlFor="s-level">Level</Label><Input id="s-level" name="level" placeholder="Beginner" /></div>
            <div className="flex flex-col gap-1.5"><Label htmlFor="s-cr">Credit hours</Label><Input id="s-cr" name="creditHours" type="number" min={0} max={20} defaultValue={1} /></div>
            <SubmitButton className="sm:col-span-3">Add subject</SubmitButton>
          </ActionForm>
          <ul className="flex flex-col divide-y divide-border">
            {subjectRows.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="flex flex-col">
                  <span className="font-semibold">{s.name} {s.nameAr && <span lang="ar" className="font-arabic text-muted-foreground">{s.nameAr}</span>}</span>
                  <span className="text-xs text-muted-foreground">{[s.code, s.level, `${s.creditHours} cr`].filter(Boolean).join(' · ')}</span>
                </span>
                <ActionButton variant={s.isPublished ? 'outline' : 'default'} action={toggleSubject.bind(null, orgId, s.id, !s.isPublished)}>
                  {s.isPublished ? 'Hide' : 'Open'}
                </ActionButton>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}

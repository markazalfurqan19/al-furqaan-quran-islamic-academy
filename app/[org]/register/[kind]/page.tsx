import { notFound } from 'next/navigation'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { branches, subjects } from '@/lib/db/schema'
import { getOrgBySlug } from '@/lib/org'
import { getSessionUser } from '@/lib/authz'
import { AuthShell } from '@/components/auth/auth-shell'
import { RegistrationForm } from '@/components/register/registration-form'

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params
  return { title: kind === 'teacher' ? 'Teacher registration' : 'Student registration' }
}

export default async function RegisterPage({ params }: { params: Promise<{ org: string; kind: string }> }) {
  const { org: slug, kind } = await params
  if (kind !== 'teacher' && kind !== 'student') notFound()
  const org = await getOrgBySlug(slug)
  if (!org) notFound()

  const [branchRows, subjectRows, user] = await Promise.all([
    db.select().from(branches).where(eq(branches.orgId, org.id)).orderBy(asc(branches.name)),
    db.select().from(subjects).where(and(eq(subjects.orgId, org.id), eq(subjects.isPublished, true))).orderBy(asc(subjects.name)),
    getSessionUser(),
  ])

  return (
    <AuthShell
      org={org}
      wide
      title={kind === 'teacher' ? 'Teacher application' : 'Student registration'}
      subtitle={
        kind === 'teacher'
          ? 'Select every branch you can serve and every subject you are qualified to teach. A Teacher ID is issued instantly.'
          : 'Choose your branch and all the subjects you want to attend. A Student ID is issued instantly.'
      }
    >
      <RegistrationForm
        kind={kind}
        orgId={org.id}
        slug={slug}
        signedInAs={user ? { name: user.name, email: user.email } : null}
        branches={branchRows.map((b) => ({ id: b.id, label: b.name, hint: b.city }))}
        subjects={subjectRows.map((s) => ({ id: s.id, label: s.name, hint: [s.code, s.level, s.nameAr].filter(Boolean).join(' · ') }))}
      />
    </AuthShell>
  )
}

import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { memberships, teachers } from '@/lib/db/schema'
import { getOrgBySlug } from '@/lib/org'
import { buildStaffContext, getSessionUser, getStudentForUser } from '@/lib/authz'
import { AuthShell } from '@/components/auth/auth-shell'
import { ClaimButton } from '@/components/auth/claim-button'
import { SignOutButton } from '@/components/auth/sign-out-button'
import { buttonVariants } from '@/components/ui/button'

export const metadata = { title: 'Portal' }

export default async function PortalPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params
  const org = await getOrgBySlug(slug)
  if (!org) notFound()
  const user = await getSessionUser()
  if (!user) redirect(`/${slug}/sign-in`)

  if (await buildStaffContext(org, user)) redirect(`/${slug}/dashboard`)
  if (await getStudentForUser(org.id, user.id)) redirect(`/${slug}/student`)

  const [teacher] = await db
    .select({ code: teachers.teacherCode, status: teachers.status })
    .from(teachers)
    .where(and(eq(teachers.orgId, org.id), eq(teachers.userId, user.id)))
    .limit(1)
  const [anyOwner] = await db.select({ id: memberships.id }).from(memberships).where(eq(memberships.role, 'SUPER_ADMIN')).limit(1)

  return (
    <AuthShell org={org} title={`Assalamu alaikum, ${user.name}`} subtitle={user.email}>
      {teacher ? (
        <div className="flex flex-col gap-2 rounded-xl bg-secondary p-4">
          <p className="font-bold">{`Teacher ID: ${teacher.code}`}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {teacher.status === 'PENDING'
              ? 'Your application is awaiting administrator approval. You will gain access to the teacher dashboard once approved.'
              : `Your teacher account is ${teacher.status.toLowerCase()}. Please contact the administration.`}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-muted-foreground">Your account is not yet linked to this organization. Choose how you want to join:</p>
          <Link href={`/${slug}/register/student`} className={buttonVariants({ size: 'lg' })}>Register as a student</Link>
          <Link href={`/${slug}/register/teacher`} className={buttonVariants({ variant: 'outline', size: 'lg' })}>Apply as a teacher</Link>
        </div>
      )}
      {!anyOwner && (
        <div className="flex flex-col gap-3 border-t border-border pt-6">
          <p className="text-sm leading-relaxed text-muted-foreground">
            This platform has no owner yet. The first person to claim it becomes the Super Admin for every organization.
          </p>
          <ClaimButton />
        </div>
      )}
      <SignOutButton slug={slug} className="self-start" />
    </AuthShell>
  )
}

import { cache } from 'react'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  auditLogs,
  memberships,
  organizations,
  students,
  teacherSubjects,
  teachers,
  type Role,
} from '@/lib/db/schema'
import { getOrgBySlug, type Org } from '@/lib/org'

export class AuthzError extends Error {}

export const getSessionUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user ?? null
})

export const getUserRoles = cache(async (userId: string) => {
  return db.select({ orgId: memberships.orgId, role: memberships.role }).from(memberships).where(eq(memberships.userId, userId))
})

export async function isSuperAdmin(userId: string) {
  const roles = await getUserRoles(userId)
  return roles.some((r) => r.role === 'SUPER_ADMIN')
}

export type StaffContext = {
  org: Org
  user: { id: string; name: string; email: string }
  isAdmin: boolean
  isSuperAdmin: boolean
  teacher: typeof teachers.$inferSelect | null
  /** 'ALL' for admins; otherwise the subject IDs the approved teacher is assigned to. */
  subjectIds: string[] | 'ALL'
}

export async function buildStaffContext(org: Org, user: StaffContext['user']): Promise<StaffContext | null> {
  const roles = await getUserRoles(user.id)
  const superAdmin = roles.some((r) => r.role === 'SUPER_ADMIN')
  const orgAdmin = roles.some((r) => r.orgId === org.id && r.role === 'ORG_ADMIN')
  if (superAdmin || orgAdmin) {
    return { org, user, isAdmin: true, isSuperAdmin: superAdmin, teacher: null, subjectIds: 'ALL' }
  }
  const [teacher] = await db
    .select()
    .from(teachers)
    .where(and(eq(teachers.orgId, org.id), eq(teachers.userId, user.id), eq(teachers.status, 'APPROVED')))
    .limit(1)
  if (!teacher) return null
  const subjectRows = await db
    .select({ id: teacherSubjects.subjectId })
    .from(teacherSubjects)
    .where(eq(teacherSubjects.teacherId, teacher.id))
  return { org, user, isAdmin: false, isSuperAdmin: false, teacher, subjectIds: subjectRows.map((s) => s.id) }
}

/** For server components: resolves the org and signed-in staff member, redirecting otherwise. */
export async function requireStaffPage(slug: string, opts: { adminOnly?: boolean } = {}) {
  const org = await getOrgBySlug(slug)
  if (!org) notFound()
  const user = await getSessionUser()
  if (!user) redirect(`/${slug}/sign-in`)
  const ctx = await buildStaffContext(org, user)
  if (!ctx) redirect(`/${slug}/portal`)
  if (opts.adminOnly && !ctx.isAdmin) redirect(`/${slug}/dashboard`)
  return ctx
}

/** For server actions: same checks keyed by org ID, throwing instead of redirecting. */
export async function requireStaffAction(orgId: string, opts: { adminOnly?: boolean } = {}) {
  const user = await getSessionUser()
  if (!user) throw new AuthzError('Please sign in again.')
  const [org] = await db.select().from(organizations).where(eq(organizations.id, orgId)).limit(1)
  if (!org) throw new AuthzError('Organization not found.')
  const ctx = await buildStaffContext(org, user)
  if (!ctx) throw new AuthzError('You do not have access to this organization.')
  if (opts.adminOnly && !ctx.isAdmin) throw new AuthzError('Only administrators can do this.')
  return ctx
}

export function canAccessSubject(ctx: StaffContext, subjectId: string) {
  return ctx.subjectIds === 'ALL' || ctx.subjectIds.includes(subjectId)
}

export async function getStudentForUser(orgId: string, userId: string) {
  const [student] = await db
    .select()
    .from(students)
    .where(and(eq(students.orgId, orgId), eq(students.userId, userId)))
    .limit(1)
  return student ?? null
}

export async function requireStudentPage(slug: string) {
  const org = await getOrgBySlug(slug)
  if (!org) notFound()
  const user = await getSessionUser()
  if (!user) redirect(`/${slug}/sign-in`)
  const student = await getStudentForUser(org.id, user.id)
  if (!student) redirect(`/${slug}/portal`)
  return { org, user, student }
}

export async function audit(orgId: string | null, userId: string | null, action: string, detail: Record<string, unknown> = {}) {
  await db.insert(auditLogs).values({ orgId, userId, action, detail })
}

export type Membership = { orgId: string; role: Role }

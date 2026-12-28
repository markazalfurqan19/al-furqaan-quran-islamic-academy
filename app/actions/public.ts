'use server'

import { z } from 'zod'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  branches,
  contactMessages,
  memberships,
  organizations,
  studentSubjects,
  students,
  subjects,
  teacherBranches,
  teacherSubjects,
  teachers,
} from '@/lib/db/schema'
import { audit, getSessionUser } from '@/lib/authz'
import { errorMessage, nextCode, type ActionResult } from '@/lib/school'

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200).optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().min(5).max(3000),
})

export async function submitContact(orgId: string, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  // Honeypot and minimum fill-time checks against automated spam.
  if (formData.get('website')) return { ok: true, message: 'Thank you, your message was sent.' }
  const startedAt = Number(formData.get('startedAt') ?? 0)
  if (startedAt && Date.now() - startedAt < 2500) return { ok: false, message: 'Please take a moment before sending.' }
  try {
    const data = contactSchema.parse({
      name: formData.get('name'),
      email: formData.get('email') ?? '',
      phone: formData.get('phone') ?? '',
      message: formData.get('message'),
    })
    const [org] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, orgId)).limit(1)
    if (!org) return { ok: false, message: 'Organization not found.' }
    await db.insert(contactMessages).values({ orgId, ...data, email: data.email || null })
    return { ok: true, message: 'Thank you, your message was sent. We will reply soon.' }
  } catch (err) {
    return { ok: false, message: errorMessage(err) }
  }
}

async function validOrgIds(table: typeof branches | typeof subjects, orgId: string, ids: string[]) {
  if (ids.length === 0) return []
  const rows = await db
    .select({ id: table.id })
    .from(table)
    .where(and(eq(table.orgId, orgId), inArray(table.id, ids)))
  return rows.map((r) => r.id)
}

const teacherSchema = z.object({
  fullName: z.string().trim().min(3).max(150),
  phone: z.string().trim().min(7).max(40),
  gender: z.enum(['Male', 'Female']),
  qualification: z.string().trim().min(2).max(300),
  bio: z.string().trim().max(2000).optional(),
  branchIds: z.array(z.string().uuid()).min(1, 'Select at least one branch').max(50),
  subjectIds: z.array(z.string().uuid()).min(1, 'Select at least one subject').max(100),
})

export type RegistrationResult = { ok: true; code: string } | { ok: false; message: string }

export async function registerTeacher(orgId: string, input: unknown): Promise<RegistrationResult> {
  try {
    const user = await getSessionUser()
    if (!user) return { ok: false, message: 'Please create an account or sign in first.' }
    const data = teacherSchema.parse(input)
    const [org] = await db.select().from(organizations).where(eq(organizations.id, orgId)).limit(1)
    if (!org) return { ok: false, message: 'Organization not found.' }

    const [existing] = await db
      .select({ code: teachers.teacherCode })
      .from(teachers)
      .where(and(eq(teachers.orgId, orgId), eq(teachers.userId, user.id)))
      .limit(1)
    if (existing) return { ok: true, code: existing.code }

    const branchIds = await validOrgIds(branches, orgId, data.branchIds)
    const subjectIds = await validOrgIds(subjects, orgId, data.subjectIds)
    if (!branchIds.length || !subjectIds.length) return { ok: false, message: 'Please select valid branches and subjects.' }

    const code = await db.transaction(async (tx) => {
      const teacherCode = await nextCode(tx, orgId, org.codePrefix, 'T')
      const [t] = await tx
        .insert(teachers)
        .values({
          orgId,
          userId: user.id,
          teacherCode,
          fullName: data.fullName,
          email: user.email,
          phone: data.phone,
          gender: data.gender,
          qualification: data.qualification,
          bio: data.bio || null,
          status: 'PENDING',
        })
        .returning({ id: teachers.id })
      await tx.insert(teacherBranches).values(branchIds.map((branchId) => ({ teacherId: t.id, branchId })))
      await tx.insert(teacherSubjects).values(subjectIds.map((subjectId) => ({ teacherId: t.id, subjectId })))
      await tx.insert(memberships).values({ orgId, userId: user.id, role: 'TEACHER' }).onConflictDoNothing()
      return teacherCode
    })
    await audit(orgId, user.id, 'teacher.registered', { code })
    return { ok: true, code }
  } catch (err) {
    return { ok: false, message: errorMessage(err) }
  }
}

const studentSchema = z.object({
  fullName: z.string().trim().min(3).max(150),
  gender: z.enum(['Male', 'Female']),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  phone: z.string().trim().min(7).max(40),
  guardianName: z.string().trim().max(150).optional(),
  guardianPhone: z.string().trim().max(40).optional(),
  branchId: z.string().uuid(),
  subjectIds: z.array(z.string().uuid()).min(1, 'Select at least one subject').max(100),
})

export async function registerStudent(orgId: string, input: unknown): Promise<RegistrationResult> {
  try {
    const user = await getSessionUser()
    if (!user) return { ok: false, message: 'Please create an account or sign in first.' }
    const data = studentSchema.parse(input)
    const [org] = await db.select().from(organizations).where(eq(organizations.id, orgId)).limit(1)
    if (!org) return { ok: false, message: 'Organization not found.' }

    const dob = new Date(data.dateOfBirth)
    const age = (Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000)
    if (Number.isNaN(age) || age < 3 || age > 100) return { ok: false, message: 'Please enter a valid date of birth.' }
    if (age < 18 && (!data.guardianName || !data.guardianPhone)) {
      return { ok: false, message: 'Guardian name and phone are required for students under 18.' }
    }

    const [existing] = await db
      .select({ code: students.studentCode })
      .from(students)
      .where(and(eq(students.orgId, orgId), eq(students.userId, user.id)))
      .limit(1)
    if (existing) return { ok: true, code: existing.code }

    const [branchId] = await validOrgIds(branches, orgId, [data.branchId])
    const subjectIds = await validOrgIds(subjects, orgId, data.subjectIds)
    if (!branchId || !subjectIds.length) return { ok: false, message: 'Please select a valid branch and subjects.' }

    const code = await db.transaction(async (tx) => {
      const studentCode = await nextCode(tx, orgId, org.codePrefix, 'S')
      const [s] = await tx
        .insert(students)
        .values({
          orgId,
          userId: user.id,
          studentCode,
          fullName: data.fullName,
          gender: data.gender,
          dateOfBirth: data.dateOfBirth,
          phone: data.phone,
          email: user.email,
          guardianName: data.guardianName || null,
          guardianPhone: data.guardianPhone || null,
          branchId,
          status: 'PENDING',
        })
        .returning({ id: students.id })
      await tx.insert(studentSubjects).values(subjectIds.map((subjectId) => ({ studentId: s.id, subjectId })))
      await tx.insert(memberships).values({ orgId, userId: user.id, role: 'STUDENT' }).onConflictDoNothing()
      return studentCode
    })
    await audit(orgId, user.id, 'student.registered', { code })
    return { ok: true, code }
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, message: err.issues[0]?.message ?? 'Invalid form data.' }
    return { ok: false, message: errorMessage(err) }
  }
}

/** One-time platform bootstrap: the first signed-in user becomes Super Admin. */
export async function claimPlatformOwnership(): Promise<{ ok: boolean; message: string }> {
  const user = await getSessionUser()
  if (!user) return { ok: false, message: 'Please sign in first.' }
  return db.transaction(async (tx) => {
    await tx.execute(`SELECT pg_advisory_xact_lock(424242)` as never)
    const existing = await tx.select({ id: memberships.id }).from(memberships).where(eq(memberships.role, 'SUPER_ADMIN')).limit(1)
    if (existing.length) return { ok: false, message: 'This platform already has an owner.' }
    const orgs = await tx.select({ id: organizations.id }).from(organizations)
    for (const o of orgs) {
      await tx.insert(memberships).values({ orgId: o.id, userId: user.id, role: 'SUPER_ADMIN' }).onConflictDoNothing()
    }
    return { ok: true, message: 'You are now the platform Super Admin.' }
  })
}

'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  announcements,
  attendance,
  branches,
  contactMessages,
  examQuestions,
  exams,
  grades,
  memberships,
  organizations,
  studentSubjects,
  students,
  subjects,
  teacherBranches,
  teacherSubjects,
  teachers,
} from '@/lib/db/schema'
import { audit, AuthzError, canAccessSubject, getSessionUser, isSuperAdmin, requireStaffAction } from '@/lib/authz'
import { errorMessage, nextCode, parseCsv, type ActionResult } from '@/lib/school'
import { DEFAULT_CONTENT } from '@/lib/org'

const ok = (message: string): ActionResult => ({ ok: true, message })
const fail = (message: string): ActionResult => ({ ok: false, message })
const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim()

function refresh(slug: string) {
  revalidatePath(`/${slug}`, 'layout')
}

/* ---------------- Website / organization identity ---------------- */

const titled = z.array(z.object({ title: z.string().trim().min(1).max(120), body: z.string().trim().max(600) })).max(24)
const contentSchema = z.object({
  heroTitle: z.string().trim().min(1).max(200),
  heroSubtitle: z.string().trim().max(600),
  heroImage: z.string().trim().max(500),
  quoteArabic: z.string().trim().max(400),
  quoteTranslation: z.string().trim().max(400),
  quoteReference: z.string().trim().max(120),
  aboutTitle: z.string().trim().max(200),
  aboutBody: z.string().trim().max(4000),
  established: z.object({ gregorian: z.string().max(40), ethiopian: z.string().max(40), hijri: z.string().max(40) }),
  stats: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(30) })).max(12),
  programs: titled,
  features: titled,
  admissionSteps: z.array(z.string().trim().min(1).max(300)).max(12),
  contact: z.object({
    phone: z.string().max(60), email: z.string().max(200), address: z.string().max(300),
    facebook: z.string().max(300), youtube: z.string().max(300), telegram: z.string().max(300), whatsapp: z.string().max(300),
  }),
  gallery: z.array(z.object({ src: z.string().trim().min(1).max(500), caption: z.string().trim().max(200) })).max(24),
})
const identitySchema = z.object({
  name: z.string().trim().min(2).max(200),
  shortName: z.string().trim().min(2).max(60),
  nameAr: z.string().trim().max(200),
  logoUrl: z.string().trim().max(500),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  codePrefix: z.string().trim().regex(/^[A-Z0-9]{2,6}$/, 'ID prefix must be 2-6 capital letters/digits'),
})

const safeUrl = (u: string) => !u || u.startsWith('/') || /^https:\/\//.test(u)

export async function saveWebsite(orgId: string, input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const { identity, content } = z.object({ identity: identitySchema, content: contentSchema }).parse(input)
    const urls = [identity.logoUrl, content.heroImage, ...content.gallery.map((g) => g.src), content.contact.facebook, content.contact.youtube, content.contact.telegram, content.contact.whatsapp]
    if (!urls.every(safeUrl)) return fail('Links and images must start with https:// or /')
    await db.update(organizations).set({ ...identity, nameAr: identity.nameAr || null, logoUrl: identity.logoUrl || null, content }).where(eq(organizations.id, orgId))
    await audit(orgId, ctx.user.id, 'website.updated')
    refresh(ctx.org.slug)
    return ok('Website saved and published.')
  } catch (err) {
    if (err instanceof z.ZodError) return fail(err.issues[0]?.message ?? 'Invalid content')
    return fail(errorMessage(err))
  }
}

/* ---------------- Branches & subjects ---------------- */

export async function addBranch(orgId: string, _p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const data = z.object({ name: z.string().min(2).max(120), city: z.string().max(120), phone: z.string().max(40) }).parse({ name: str(fd, 'name'), city: str(fd, 'city'), phone: str(fd, 'phone') })
    await db.insert(branches).values({ orgId, ...data })
    refresh(ctx.org.slug)
    return ok('Branch added.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function deleteBranch(orgId: string, branchId: string): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const [used] = await db.select({ id: students.id }).from(students).where(and(eq(students.orgId, orgId), eq(students.branchId, branchId))).limit(1)
    if (used) return fail('This branch still has students. Move them first.')
    await db.delete(teacherBranches).where(eq(teacherBranches.branchId, branchId))
    await db.delete(branches).where(and(eq(branches.id, branchId), eq(branches.orgId, orgId)))
    refresh(ctx.org.slug)
    return ok('Branch removed.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function addSubject(orgId: string, _p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const data = z.object({
      code: z.string().min(2).max(20), name: z.string().min(2).max(120), nameAr: z.string().max(120),
      level: z.string().max(60), creditHours: z.coerce.number().int().min(0).max(20),
    }).parse({ code: str(fd, 'code').toUpperCase(), name: str(fd, 'name'), nameAr: str(fd, 'nameAr'), level: str(fd, 'level'), creditHours: str(fd, 'creditHours') || '1' })
    await db.insert(subjects).values({ orgId, ...data, nameAr: data.nameAr || null, level: data.level || null })
    refresh(ctx.org.slug)
    return ok('Subject added.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function toggleSubject(orgId: string, subjectId: string, isPublished: boolean): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    await db.update(subjects).set({ isPublished }).where(and(eq(subjects.id, subjectId), eq(subjects.orgId, orgId)))
    refresh(ctx.org.slug)
    return ok(isPublished ? 'Subject opened for registration.' : 'Subject hidden from registration.')
  } catch (err) { return fail(errorMessage(err)) }
}

/* ---------------- People ---------------- */

const TEACHER_STATUSES = ['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED'] as const
const STUDENT_STATUSES = ['PENDING', 'ACTIVE', 'COMPLETED', 'WITHDRAWN', 'SUSPENDED'] as const

export async function setTeacherStatus(orgId: string, teacherId: string, status: string): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const s = z.enum(TEACHER_STATUSES).parse(status)
    await db.update(teachers).set({ status: s }).where(and(eq(teachers.id, teacherId), eq(teachers.orgId, orgId)))
    await audit(orgId, ctx.user.id, 'teacher.status', { teacherId, status: s })
    refresh(ctx.org.slug)
    return ok(`Teacher marked ${s.toLowerCase()}.`)
  } catch (err) { return fail(errorMessage(err)) }
}

export async function setStudentStatus(orgId: string, studentId: string, status: string): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const s = z.enum(STUDENT_STATUSES).parse(status)
    await db.update(students).set({ status: s }).where(and(eq(students.id, studentId), eq(students.orgId, orgId)))
    await audit(orgId, ctx.user.id, 'student.status', { studentId, status: s })
    refresh(ctx.org.slug)
    return ok(`Student marked ${s.toLowerCase()}.`)
  } catch (err) { return fail(errorMessage(err)) }
}

export async function setTeacherSubjects(orgId: string, teacherId: string, subjectIds: string[], branchIds: string[]): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const [t] = await db.select({ id: teachers.id }).from(teachers).where(and(eq(teachers.id, teacherId), eq(teachers.orgId, orgId))).limit(1)
    if (!t) return fail('Teacher not found.')
    const validS = subjectIds.length ? await db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.orgId, orgId), inArray(subjects.id, subjectIds))) : []
    const validB = branchIds.length ? await db.select({ id: branches.id }).from(branches).where(and(eq(branches.orgId, orgId), inArray(branches.id, branchIds))) : []
    await db.transaction(async (tx) => {
      await tx.delete(teacherSubjects).where(eq(teacherSubjects.teacherId, teacherId))
      await tx.delete(teacherBranches).where(eq(teacherBranches.teacherId, teacherId))
      if (validS.length) await tx.insert(teacherSubjects).values(validS.map((s) => ({ teacherId, subjectId: s.id })))
      if (validB.length) await tx.insert(teacherBranches).values(validB.map((b) => ({ teacherId, branchId: b.id })))
    })
    refresh(ctx.org.slug)
    return ok('Assignments updated.')
  } catch (err) { return fail(errorMessage(err)) }
}

/* ---------------- Bulk import ---------------- */

type ImportKind = 'students' | 'teachers' | 'grades' | 'attendance'

export async function bulkImport(orgId: string, _p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const kind = z.enum(['students', 'teachers', 'grades', 'attendance']).parse(str(fd, 'kind')) as ImportKind
    const file = fd.get('file')
    if (!(file instanceof File) || file.size === 0) return fail('Please choose a CSV file.')
    if (file.size > 2_000_000) return fail('File is too large (max 2 MB).')
    const rows = parseCsv(await file.text())
    if (!rows.length) return fail('The file has no data rows.')
    if (rows.length > 2000) return fail('Import at most 2000 rows at a time.')

    const branchRows = await db.select().from(branches).where(eq(branches.orgId, orgId))
    const subjectRows = await db.select().from(subjects).where(eq(subjects.orgId, orgId))
    const branchByName = new Map(branchRows.map((b) => [b.name.toLowerCase(), b.id]))
    const subjectByCode = new Map(subjectRows.map((s) => [s.code.toUpperCase(), s.id]))
    const subjectIdsFrom = (v: string) => (v || '').split(/[;|]/).map((c) => subjectByCode.get(c.trim().toUpperCase())).filter((x): x is string => !!x)

    let created = 0
    const errors: string[] = []

    if (kind === 'students' || kind === 'teachers') {
      for (const [i, r] of rows.entries()) {
        const line = i + 2
        if (!r.full_name || r.full_name.length < 2) { errors.push(`Row ${line}: full_name missing`); continue }
        await db.transaction(async (tx) => {
          if (kind === 'students') {
            const code = await nextCode(tx, orgId, ctx.org.codePrefix, 'S')
            const [s] = await tx.insert(students).values({
              orgId, studentCode: code, fullName: r.full_name, gender: r.gender || null,
              dateOfBirth: /^\d{4}-\d{2}-\d{2}$/.test(r.date_of_birth ?? '') ? r.date_of_birth : null,
              phone: r.phone || null, email: r.email || null, guardianName: r.guardian_name || null, guardianPhone: r.guardian_phone || null,
              branchId: branchByName.get((r.branch ?? '').toLowerCase()) ?? null, status: 'ACTIVE',
            }).returning({ id: students.id })
            const sids = subjectIdsFrom(r.subjects)
            if (sids.length) await tx.insert(studentSubjects).values(sids.map((subjectId) => ({ studentId: s.id, subjectId })))
          } else {
            const code = await nextCode(tx, orgId, ctx.org.codePrefix, 'T')
            const [t] = await tx.insert(teachers).values({
              orgId, teacherCode: code, fullName: r.full_name, email: r.email || null, phone: r.phone || null,
              gender: r.gender || null, qualification: r.qualification || null, status: 'APPROVED',
            }).returning({ id: teachers.id })
            const sids = subjectIdsFrom(r.subjects)
            if (sids.length) await tx.insert(teacherSubjects).values(sids.map((subjectId) => ({ teacherId: t.id, subjectId })))
            const bids = (r.branches ?? '').split(/[;|]/).map((b) => branchByName.get(b.trim().toLowerCase())).filter((x): x is string => !!x)
            if (bids.length) await tx.insert(teacherBranches).values(bids.map((branchId) => ({ teacherId: t.id, branchId })))
          }
        })
        created++
      }
    } else {
      const studentRows = await db.select({ id: students.id, code: students.studentCode }).from(students).where(eq(students.orgId, orgId))
      const studentByCode = new Map(studentRows.map((s) => [s.code.toUpperCase(), s.id]))
      for (const [i, r] of rows.entries()) {
        const line = i + 2
        const studentId = studentByCode.get((r.student_id ?? '').toUpperCase())
        const subjectId = subjectByCode.get((r.subject_code ?? '').toUpperCase())
        if (!studentId || !subjectId) { errors.push(`Row ${line}: unknown student_id or subject_code`); continue }
        if (kind === 'grades') {
          const score = Number(r.score)
          const max = Number(r.max_score || 100)
          if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0 || score < 0 || score > max) { errors.push(`Row ${line}: invalid score`); continue }
          await db.insert(grades).values({ orgId, studentId, subjectId, term: r.term || 'Term 1', assessment: r.assessment || 'Exam', score: String(score), maxScore: String(max), recordedBy: ctx.user.id })
        } else {
          const status = (r.status ?? '').toUpperCase()
          if (!['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(status) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? '')) { errors.push(`Row ${line}: invalid date or status`); continue }
          await db.delete(attendance).where(and(eq(attendance.studentId, studentId), eq(attendance.subjectId, subjectId), eq(attendance.date, r.date)))
          await db.insert(attendance).values({ orgId, studentId, subjectId, date: r.date, status: status as 'PRESENT', recordedBy: ctx.user.id })
        }
        created++
      }
    }
    await audit(orgId, ctx.user.id, `import.${kind}`, { created, errors: errors.length })
    refresh(ctx.org.slug)
    const summary = `Imported ${created} ${kind} row(s).`
    return errors.length ? { ok: created > 0, message: `${summary} Skipped ${errors.length}: ${errors.slice(0, 3).join('; ')}` } : ok(summary)
  } catch (err) { return fail(errorMessage(err)) }
}

/* ---------------- Attendance & grades ---------------- */

async function enrolledStudentIds(orgId: string, subjectId: string) {
  const rows = await db
    .select({ id: students.id })
    .from(studentSubjects)
    .innerJoin(students, eq(students.id, studentSubjects.studentId))
    .where(and(eq(students.orgId, orgId), eq(studentSubjects.subjectId, subjectId)))
  return new Set(rows.map((r) => r.id))
}

export async function saveAttendance(orgId: string, input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId)
    const data = z.object({
      subjectId: z.string().uuid(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      marks: z.array(z.object({ studentId: z.string().uuid(), status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']) })).max(1000),
    }).parse(input)
    if (!canAccessSubject(ctx, data.subjectId)) throw new AuthzError('You are not assigned to this subject.')
    const enrolled = await enrolledStudentIds(orgId, data.subjectId)
    const marks = data.marks.filter((m) => enrolled.has(m.studentId))
    await db.transaction(async (tx) => {
      await tx.delete(attendance).where(and(eq(attendance.orgId, orgId), eq(attendance.subjectId, data.subjectId), eq(attendance.date, data.date)))
      if (marks.length) await tx.insert(attendance).values(marks.map((m) => ({ orgId, subjectId: data.subjectId, date: data.date, studentId: m.studentId, status: m.status, recordedBy: ctx.user.id })))
    })
    refresh(ctx.org.slug)
    return ok(`Attendance saved for ${marks.length} student(s).`)
  } catch (err) { return fail(errorMessage(err)) }
}

export async function saveGrades(orgId: string, input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId)
    const data = z.object({
      subjectId: z.string().uuid(),
      term: z.string().min(1).max(40),
      assessment: z.string().trim().min(1).max(80),
      maxScore: z.number().positive().max(1000),
      scores: z.array(z.object({ studentId: z.string().uuid(), score: z.number().min(0) })).max(1000),
    }).parse(input)
    if (!canAccessSubject(ctx, data.subjectId)) throw new AuthzError('You are not assigned to this subject.')
    if (data.scores.some((s) => s.score > data.maxScore)) return fail('A score is higher than the maximum.')
    const enrolled = await enrolledStudentIds(orgId, data.subjectId)
    const scores = data.scores.filter((s) => enrolled.has(s.studentId))
    await db.transaction(async (tx) => {
      await tx.delete(grades).where(and(eq(grades.orgId, orgId), eq(grades.subjectId, data.subjectId), eq(grades.term, data.term), eq(grades.assessment, data.assessment)))
      if (scores.length) await tx.insert(grades).values(scores.map((s) => ({ orgId, subjectId: data.subjectId, term: data.term, assessment: data.assessment, studentId: s.studentId, score: String(s.score), maxScore: String(data.maxScore), recordedBy: ctx.user.id })))
    })
    refresh(ctx.org.slug)
    return ok(`Saved ${scores.length} score(s).`)
  } catch (err) { return fail(errorMessage(err)) }
}

/* ---------------- Exams ---------------- */

async function requireExam(orgId: string, examId: string) {
  const ctx = await requireStaffAction(orgId)
  const [exam] = await db.select().from(exams).where(and(eq(exams.id, examId), eq(exams.orgId, orgId))).limit(1)
  if (!exam) throw new AuthzError('Exam not found.')
  if (!canAccessSubject(ctx, exam.subjectId)) throw new AuthzError('You are not assigned to this subject.')
  return { ctx, exam }
}

export async function createExam(orgId: string, _p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId)
    const data = z.object({
      subjectId: z.string().uuid(), title: z.string().min(3).max(200), term: z.string().min(1).max(40),
      durationMinutes: z.coerce.number().int().min(1).max(600),
    }).parse({ subjectId: str(fd, 'subjectId'), title: str(fd, 'title'), term: str(fd, 'term'), durationMinutes: str(fd, 'durationMinutes') })
    if (!canAccessSubject(ctx, data.subjectId)) throw new AuthzError('You are not assigned to this subject.')
    const [s] = await db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.id, data.subjectId), eq(subjects.orgId, orgId))).limit(1)
    if (!s) return fail('Subject not found.')
    await db.insert(exams).values({ orgId, ...data, createdBy: ctx.user.id })
    refresh(ctx.org.slug)
    return ok('Exam created. Open it to add questions.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function updateExamSettings(orgId: string, examId: string, input: unknown): Promise<ActionResult> {
  try {
    const { ctx } = await requireExam(orgId, examId)
    const data = z.object({
      title: z.string().min(3).max(200), instructions: z.string().max(3000), durationMinutes: z.number().int().min(1).max(600),
      status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED']), antiCheat: z.boolean(), maxViolations: z.number().int().min(1).max(20), shuffleQuestions: z.boolean(),
    }).parse(input)
    if (data.status === 'PUBLISHED') {
      const [q] = await db.select({ id: examQuestions.id }).from(examQuestions).where(eq(examQuestions.examId, examId)).limit(1)
      if (!q) return fail('Add at least one question before publishing.')
    }
    await db.update(exams).set(data).where(eq(exams.id, examId))
    await audit(orgId, ctx.user.id, 'exam.updated', { examId, status: data.status, antiCheat: data.antiCheat })
    refresh(ctx.org.slug)
    return ok('Exam settings saved.')
  } catch (err) { return fail(errorMessage(err)) }
}

const questionSchema = z.object({
  type: z.enum(['MCQ', 'TRUE_FALSE', 'SHORT']),
  prompt: z.string().trim().min(2).max(2000),
  options: z.array(z.string().trim().min(1).max(500)).max(8),
  answer: z.string().trim().min(1).max(500),
  points: z.number().positive().max(100),
})

function normalizeQuestion(q: z.infer<typeof questionSchema>) {
  if (q.type === 'TRUE_FALSE') {
    const a = q.answer.toLowerCase()
    if (!['true', 'false'].includes(a)) throw new Error('True/False answer must be "true" or "false"')
    return { ...q, options: ['True', 'False'], answer: a === 'true' ? 'True' : 'False' }
  }
  if (q.type === 'MCQ') {
    if (q.options.length < 2) throw new Error('Multiple choice needs at least 2 options')
    const byLetter = /^[A-H]$/i.test(q.answer) ? q.options[q.answer.toUpperCase().charCodeAt(0) - 65] : undefined
    const answer = byLetter ?? q.options.find((o) => o.toLowerCase() === q.answer.toLowerCase())
    if (!answer) throw new Error('The answer must match one of the options (or a letter A-H)')
    return { ...q, answer }
  }
  return { ...q, options: [] }
}

export async function addQuestion(orgId: string, examId: string, input: unknown): Promise<ActionResult> {
  try {
    const { ctx } = await requireExam(orgId, examId)
    const q = normalizeQuestion(questionSchema.parse(input))
    const count = await db.$count(examQuestions, eq(examQuestions.examId, examId))
    await db.insert(examQuestions).values({ examId, ...q, points: String(q.points), position: count })
    refresh(ctx.org.slug)
    return ok('Question added.')
  } catch (err) {
    if (err instanceof Error && !(err instanceof AuthzError) && !('issues' in err)) return fail(err.message)
    return fail(errorMessage(err))
  }
}

export async function deleteQuestion(orgId: string, examId: string, questionId: string): Promise<ActionResult> {
  try {
    const { ctx } = await requireExam(orgId, examId)
    await db.delete(examQuestions).where(and(eq(examQuestions.id, questionId), eq(examQuestions.examId, examId)))
    refresh(ctx.org.slug)
    return ok('Question removed.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function importQuestions(orgId: string, examId: string, _p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const { ctx } = await requireExam(orgId, examId)
    const file = fd.get('file')
    if (!(file instanceof File) || file.size === 0) return fail('Please choose a CSV file.')
    if (file.size > 2_000_000) return fail('File is too large (max 2 MB).')
    const rows = parseCsv(await file.text())
    if (!rows.length) return fail('The file has no data rows.')
    if (rows.length > 500) return fail('Import at most 500 questions at a time.')
    const valid: ReturnType<typeof normalizeQuestion>[] = []
    const errors: string[] = []
    rows.forEach((r, i) => {
      try {
        const options = ['option_a', 'option_b', 'option_c', 'option_d', 'option_e', 'option_f'].map((k) => r[k]).filter(Boolean)
        valid.push(normalizeQuestion(questionSchema.parse({
          type: (r.type || 'MCQ').toUpperCase().replace(/[\s/-]/g, '_').replace('TF', 'TRUE_FALSE'),
          prompt: r.question ?? r.prompt, options, answer: r.answer, points: Number(r.points || 1),
        })))
      } catch (e) {
        errors.push(`Row ${i + 2}: ${e instanceof z.ZodError ? 'missing or invalid fields' : (e as Error).message}`)
      }
    })
    const count = await db.$count(examQuestions, eq(examQuestions.examId, examId))
    if (valid.length) await db.insert(examQuestions).values(valid.map((q, i) => ({ examId, ...q, points: String(q.points), position: count + i })))
    await audit(orgId, ctx.user.id, 'exam.questions_imported', { examId, created: valid.length, errors: errors.length })
    refresh(ctx.org.slug)
    const summary = `Imported ${valid.length} question(s).`
    return errors.length ? { ok: valid.length > 0, message: `${summary} Skipped ${errors.length}: ${errors.slice(0, 3).join('; ')}` } : ok(summary)
  } catch (err) { return fail(errorMessage(err)) }
}

/* ---------------- Communication ---------------- */

export async function addAnnouncement(orgId: string, _p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const data = z.object({ title: z.string().min(3).max(200), body: z.string().min(3).max(3000), audience: z.enum(['PUBLIC', 'STUDENTS', 'TEACHERS']) })
      .parse({ title: str(fd, 'title'), body: str(fd, 'body'), audience: str(fd, 'audience') || 'PUBLIC' })
    await db.insert(announcements).values({ orgId, ...data })
    refresh(ctx.org.slug)
    return ok('Announcement published.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function deleteAnnouncement(orgId: string, id: string): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    await db.delete(announcements).where(and(eq(announcements.id, id), eq(announcements.orgId, orgId)))
    refresh(ctx.org.slug)
    return ok('Announcement deleted.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function markMessageRead(orgId: string, id: string): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    await db.update(contactMessages).set({ isRead: true }).where(and(eq(contactMessages.id, id), eq(contactMessages.orgId, orgId)))
    refresh(ctx.org.slug)
    return ok('Marked as read.')
  } catch (err) { return fail(errorMessage(err)) }
}

export async function addOrgAdmin(orgId: string, _p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireStaffAction(orgId, { adminOnly: true })
    const email = z.string().email().parse(str(fd, 'email').toLowerCase())
    const { user: userTable } = await import('@/lib/db/schema')
    const [u] = await db.select({ id: userTable.id }).from(userTable).where(eq(userTable.email, email)).limit(1)
    if (!u) return fail('No account with that email. Ask them to create an account first.')
    await db.insert(memberships).values({ orgId, userId: u.id, role: 'ORG_ADMIN' })
    await audit(orgId, ctx.user.id, 'admin.added', { userId: u.id })
    refresh(ctx.org.slug)
    return ok('Administrator added.')
  } catch (err) { return fail(errorMessage(err)) }
}

/* ---------------- Platform (Super Admin) ---------------- */

export async function createOrganization(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const user = await getSessionUser()
    if (!user || !(await isSuperAdmin(user.id))) return fail('Only the platform owner can create organizations.')
    const data = z.object({
      name: z.string().min(3).max(200), shortName: z.string().min(2).max(60),
      slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug: lowercase letters, digits and dashes').min(2).max(50),
      codePrefix: z.string().regex(/^[A-Z0-9]{2,6}$/, 'ID prefix must be 2-6 capital letters/digits'),
    }).parse({ name: str(fd, 'name'), shortName: str(fd, 'shortName'), slug: str(fd, 'slug').toLowerCase(), codePrefix: str(fd, 'codePrefix').toUpperCase() })
    if (['platform', 'api', 'setup', '_next'].includes(data.slug)) return fail('That slug is reserved.')
    const [exists] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.slug, data.slug)).limit(1)
    if (exists) return fail('That slug is already taken.')
    const [org] = await db.insert(organizations).values({ ...data, content: { ...DEFAULT_CONTENT, heroTitle: `Welcome to ${data.name}` } }).returning({ id: organizations.id })
    await db.insert(memberships).values({ orgId: org.id, userId: user.id, role: 'SUPER_ADMIN' })
    await audit(org.id, user.id, 'org.created', data)
    revalidatePath('/platform')
    return ok(`Organization created at /${data.slug}`)
  } catch (err) {
    if (err instanceof z.ZodError) return fail(err.issues[0]?.message ?? 'Invalid data')
    return fail(errorMessage(err))
  }
}

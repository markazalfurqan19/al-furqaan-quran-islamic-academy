import 'server-only'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { attendance, branches, grades, studentSubjects, students, subjects } from '@/lib/db/schema'
import { letterGrade } from '@/lib/school'

export type TranscriptRow = {
  subjectId: string
  code: string
  name: string
  nameAr: string | null
  creditHours: number
  percent: number | null
  letter: string
  points: number | null
  remark: string
  assessments: { term: string; assessment: string; score: number; maxScore: number }[]
  attendance: { present: number; total: number; rate: number | null }
}

export async function getTranscript(orgId: string, studentId: string) {
  const [student] = await db.select().from(students).where(and(eq(students.id, studentId), eq(students.orgId, orgId))).limit(1)
  if (!student) return null
  const [branch] = student.branchId ? await db.select().from(branches).where(eq(branches.id, student.branchId)).limit(1) : []

  const [enrolled, gradeRows, attRows] = await Promise.all([
    db.select({ s: subjects }).from(studentSubjects).innerJoin(subjects, eq(subjects.id, studentSubjects.subjectId)).where(eq(studentSubjects.studentId, studentId)),
    db.select().from(grades).where(and(eq(grades.orgId, orgId), eq(grades.studentId, studentId))),
    db.select().from(attendance).where(and(eq(attendance.orgId, orgId), eq(attendance.studentId, studentId))),
  ])

  const rows: TranscriptRow[] = enrolled.map(({ s }) => {
    const g = gradeRows.filter((r) => r.subjectId === s.id)
    const sum = g.reduce((a, r) => a + Number(r.score), 0)
    const max = g.reduce((a, r) => a + Number(r.maxScore), 0)
    const percent = max > 0 ? Math.round((sum / max) * 1000) / 10 : null
    const lg = percent === null ? null : letterGrade(percent)
    const att = attRows.filter((r) => r.subjectId === s.id)
    const present = att.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length
    return {
      subjectId: s.id, code: s.code, name: s.name, nameAr: s.nameAr, creditHours: s.creditHours,
      percent, letter: lg?.letter ?? '-', points: lg?.points ?? null, remark: lg?.remark ?? 'In progress',
      assessments: g.map((r) => ({ term: r.term, assessment: r.assessment, score: Number(r.score), maxScore: Number(r.maxScore) })),
      attendance: { present, total: att.length, rate: att.length ? Math.round((present / att.length) * 100) : null },
    }
  })

  const graded = rows.filter((r) => r.points !== null)
  const credits = graded.reduce((a, r) => a + r.creditHours, 0)
  const gpa = credits > 0 ? graded.reduce((a, r) => a + (r.points ?? 0) * r.creditHours, 0) / credits : null
  const attTotal = attRows.length
  const attPresent = attRows.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length

  return {
    student,
    branchName: branch?.name ?? null,
    rows,
    gpa: gpa === null ? null : Math.round(gpa * 100) / 100,
    credits,
    attendanceRate: attTotal ? Math.round((attPresent / attTotal) * 100) : null,
  }
}

export type Transcript = NonNullable<Awaited<ReturnType<typeof getTranscript>>>

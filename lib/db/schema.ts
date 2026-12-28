import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export type Role = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'TEACHER' | 'STUDENT'

export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  nameAr: text('name_ar'),
  codePrefix: text('code_prefix').notNull(),
  logoUrl: text('logo_url'),
  primaryColor: text('primary_color').notNull().default('#0b6b4f'),
  accentColor: text('accent_color').notNull().default('#d99a1e'),
  content: jsonb('content').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const memberships = pgTable('memberships', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  userId: text('user_id').notNull(),
  role: text('role').$type<Role>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const idCounters = pgTable(
  'id_counters',
  {
    orgId: uuid('org_id').notNull(),
    kind: text('kind').notNull(),
    year: integer('year').notNull(),
    value: integer('value').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.kind, t.year] })],
)

export const branches = pgTable('branches', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  name: text('name').notNull(),
  city: text('city'),
  address: text('address'),
  phone: text('phone'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const subjects = pgTable('subjects', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  nameAr: text('name_ar'),
  level: text('level'),
  description: text('description'),
  creditHours: integer('credit_hours').notNull().default(1),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export type TeacherStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED'

export const teachers = pgTable('teachers', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  userId: text('user_id'),
  teacherCode: text('teacher_code').notNull(),
  fullName: text('full_name').notNull(),
  email: text('email'),
  phone: text('phone'),
  gender: text('gender'),
  qualification: text('qualification'),
  bio: text('bio'),
  status: text('status').$type<TeacherStatus>().notNull().default('PENDING'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const teacherBranches = pgTable(
  'teacher_branches',
  { teacherId: uuid('teacher_id').notNull(), branchId: uuid('branch_id').notNull() },
  (t) => [primaryKey({ columns: [t.teacherId, t.branchId] })],
)

export const teacherSubjects = pgTable(
  'teacher_subjects',
  { teacherId: uuid('teacher_id').notNull(), subjectId: uuid('subject_id').notNull() },
  (t) => [primaryKey({ columns: [t.teacherId, t.subjectId] })],
)

export type StudentStatus = 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'WITHDRAWN' | 'SUSPENDED'

export const students = pgTable('students', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  userId: text('user_id'),
  studentCode: text('student_code').notNull(),
  fullName: text('full_name').notNull(),
  gender: text('gender'),
  dateOfBirth: date('date_of_birth'),
  phone: text('phone'),
  email: text('email'),
  guardianName: text('guardian_name'),
  guardianPhone: text('guardian_phone'),
  branchId: uuid('branch_id'),
  status: text('status').$type<StudentStatus>().notNull().default('PENDING'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const studentSubjects = pgTable(
  'student_subjects',
  {
    studentId: uuid('student_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
    status: text('status').notNull().default('ACTIVE'),
    enrolledAt: timestamp('enrolled_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.subjectId] })],
)

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'

export const attendance = pgTable('attendance', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  studentId: uuid('student_id').notNull(),
  subjectId: uuid('subject_id').notNull(),
  date: date('date').notNull(),
  status: text('status').$type<AttendanceStatus>().notNull(),
  recordedBy: text('recorded_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const grades = pgTable('grades', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  studentId: uuid('student_id').notNull(),
  subjectId: uuid('subject_id').notNull(),
  term: text('term').notNull(),
  assessment: text('assessment').notNull(),
  score: numeric('score', { precision: 6, scale: 2 }).notNull(),
  maxScore: numeric('max_score', { precision: 6, scale: 2 }).notNull().default('100'),
  recordedBy: text('recorded_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export type ExamStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED'

export const exams = pgTable('exams', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  subjectId: uuid('subject_id').notNull(),
  title: text('title').notNull(),
  instructions: text('instructions'),
  term: text('term').notNull().default('Term 1'),
  durationMinutes: integer('duration_minutes').notNull().default(30),
  status: text('status').$type<ExamStatus>().notNull().default('DRAFT'),
  antiCheat: boolean('anti_cheat').notNull().default(true),
  maxViolations: integer('max_violations').notNull().default(3),
  shuffleQuestions: boolean('shuffle_questions').notNull().default(true),
  createdBy: text('created_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'SHORT'

export const examQuestions = pgTable('exam_questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  examId: uuid('exam_id').notNull(),
  type: text('type').$type<QuestionType>().notNull(),
  prompt: text('prompt').notNull(),
  options: jsonb('options').$type<string[]>().notNull().default([]),
  answer: text('answer').notNull(),
  points: numeric('points', { precision: 6, scale: 2 }).notNull().default('1'),
  position: integer('position').notNull().default(0),
})

export type Violation = { type: string; at: string }

export const examAttempts = pgTable('exam_attempts', {
  id: uuid('id').primaryKey().defaultRandom(),
  examId: uuid('exam_id').notNull(),
  studentId: uuid('student_id').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  status: text('status').$type<'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED'>().notNull().default('IN_PROGRESS'),
  answers: jsonb('answers').$type<Record<string, string>>().notNull().default({}),
  score: numeric('score', { precision: 6, scale: 2 }),
  maxScore: numeric('max_score', { precision: 6, scale: 2 }),
  violations: integer('violations').notNull().default(0),
  violationLog: jsonb('violation_log').$type<Violation[]>().notNull().default([]),
})

export const announcements = pgTable('announcements', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  audience: text('audience').notNull().default('PUBLIC'),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const contactMessages = pgTable('contact_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id'),
  userId: text('user_id'),
  action: text('action').notNull(),
  detail: jsonb('detail').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

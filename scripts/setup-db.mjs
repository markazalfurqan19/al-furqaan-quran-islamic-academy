// Idempotent schema setup. Run with: node --env-file=.env.development.local scripts/setup-db.mjs
import pg from 'pg'

const statements = [
  `CREATE TABLE IF NOT EXISTS "user" ("id" text PRIMARY KEY, "name" text NOT NULL, "email" text NOT NULL UNIQUE, "emailVerified" boolean NOT NULL DEFAULT false, "image" text, "createdAt" timestamp NOT NULL DEFAULT now(), "updatedAt" timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS "session" ("id" text PRIMARY KEY, "expiresAt" timestamp NOT NULL, "token" text NOT NULL UNIQUE, "createdAt" timestamp NOT NULL DEFAULT now(), "updatedAt" timestamp NOT NULL DEFAULT now(), "ipAddress" text, "userAgent" text, "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS "account" ("id" text PRIMARY KEY, "accountId" text NOT NULL, "providerId" text NOT NULL, "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamp, "refreshTokenExpiresAt" timestamp, "scope" text, "password" text, "createdAt" timestamp NOT NULL DEFAULT now(), "updatedAt" timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS "verification" ("id" text PRIMARY KEY, "identifier" text NOT NULL, "value" text NOT NULL, "expiresAt" timestamp NOT NULL, "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now())`,

  `CREATE TABLE IF NOT EXISTS organizations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE, name text NOT NULL, short_name text NOT NULL, name_ar text, code_prefix text NOT NULL, logo_url text, primary_color text NOT NULL DEFAULT '#0b6b4f', accent_color text NOT NULL DEFAULT '#d99a1e', content jsonb NOT NULL DEFAULT '{}'::jsonb, is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS memberships (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, user_id text NOT NULL, role text NOT NULL CHECK (role IN ('SUPER_ADMIN','ORG_ADMIN','TEACHER','STUDENT')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (org_id, user_id, role))`,
  `CREATE INDEX IF NOT EXISTS idx_memberships_user ON memberships (user_id)`,
  `CREATE TABLE IF NOT EXISTS id_counters (org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, kind text NOT NULL, year int NOT NULL, value int NOT NULL DEFAULT 0, PRIMARY KEY (org_id, kind, year))`,
  `CREATE TABLE IF NOT EXISTS branches (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, name text NOT NULL, city text, address text, phone text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (org_id, name))`,
  `CREATE TABLE IF NOT EXISTS subjects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, code text NOT NULL, name text NOT NULL, name_ar text, level text, description text, credit_hours int NOT NULL DEFAULT 1, is_published boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (org_id, code))`,
  `CREATE TABLE IF NOT EXISTS teachers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, user_id text, teacher_code text NOT NULL, full_name text NOT NULL, email text, phone text, gender text, qualification text, bio text, status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','SUSPENDED','REJECTED')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (org_id, teacher_code))`,
  `CREATE INDEX IF NOT EXISTS idx_teachers_org_status ON teachers (org_id, status, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS teacher_branches (teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE, branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE, PRIMARY KEY (teacher_id, branch_id))`,
  `CREATE TABLE IF NOT EXISTS teacher_subjects (teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE, subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE, PRIMARY KEY (teacher_id, subject_id))`,
  `CREATE TABLE IF NOT EXISTS students (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, user_id text, student_code text NOT NULL, full_name text NOT NULL, gender text, date_of_birth date, phone text, email text, guardian_name text, guardian_phone text, branch_id uuid REFERENCES branches(id) ON DELETE SET NULL, status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','ACTIVE','COMPLETED','WITHDRAWN','SUSPENDED')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (org_id, student_code))`,
  `CREATE INDEX IF NOT EXISTS idx_students_org_status ON students (org_id, status, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS student_subjects (student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE, subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE, status text NOT NULL DEFAULT 'ACTIVE', enrolled_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (student_id, subject_id))`,
  `CREATE TABLE IF NOT EXISTS attendance (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE, subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE, date date NOT NULL, status text NOT NULL CHECK (status IN ('PRESENT','ABSENT','LATE','EXCUSED')), recorded_by text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (student_id, subject_id, date))`,
  `CREATE INDEX IF NOT EXISTS idx_attendance_org_date ON attendance (org_id, date DESC)`,
  `CREATE TABLE IF NOT EXISTS grades (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE, subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE, term text NOT NULL, assessment text NOT NULL, score numeric(6,2) NOT NULL, max_score numeric(6,2) NOT NULL DEFAULT 100, recorded_by text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (student_id, subject_id, term, assessment))`,
  `CREATE TABLE IF NOT EXISTS exams (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE, title text NOT NULL, instructions text, term text NOT NULL DEFAULT 'Term 1', duration_minutes int NOT NULL DEFAULT 30, status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED','CLOSED')), anti_cheat boolean NOT NULL DEFAULT true, max_violations int NOT NULL DEFAULT 3, shuffle_questions boolean NOT NULL DEFAULT true, created_by text, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS exam_questions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), exam_id uuid NOT NULL REFERENCES exams(id) ON DELETE CASCADE, type text NOT NULL CHECK (type IN ('MCQ','TRUE_FALSE','SHORT')), prompt text NOT NULL, options jsonb NOT NULL DEFAULT '[]'::jsonb, answer text NOT NULL, points numeric(6,2) NOT NULL DEFAULT 1, position int NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS exam_attempts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), exam_id uuid NOT NULL REFERENCES exams(id) ON DELETE CASCADE, student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE, started_at timestamptz NOT NULL DEFAULT now(), submitted_at timestamptz, status text NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS','SUBMITTED','AUTO_SUBMITTED')), answers jsonb NOT NULL DEFAULT '{}'::jsonb, score numeric(6,2), max_score numeric(6,2), violations int NOT NULL DEFAULT 0, violation_log jsonb NOT NULL DEFAULT '[]'::jsonb, UNIQUE (exam_id, student_id))`,
  `CREATE TABLE IF NOT EXISTS announcements (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, title text NOT NULL, body text NOT NULL, audience text NOT NULL DEFAULT 'PUBLIC', is_published boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS contact_messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE, name text NOT NULL, email text, phone text, message text NOT NULL, is_read boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), org_id uuid REFERENCES organizations(id) ON DELETE SET NULL, user_id text, action text NOT NULL, detail jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now())`,
]

const seedContent = {
  heroTitle: 'Barnoota Qur’aanaa — Ilaalcha Addunyaa',
  heroSubtitle:
    'A Quran memorization and Islamic studies center in Chiro, Ethiopia — nurturing Huffaz with Tajweed, character, and modern learning.',
  quoteArabic: 'إِنَّا نَحْنُ نَزَّلْنَا الذِّكْرَ وَإِنَّا لَهُ لَحَافِظُونَ',
  quoteTranslation:
    'Indeed, it is We who sent down the Reminder, and indeed, We will be its guardian.',
  quoteReference: 'Surah Al-Hijr 15:9',
  aboutTitle: 'About the Center',
  aboutBody:
    'Al-Furqan Quran Memorization Center was founded in Chiro to give every child and adult access to authentic Quran education. Our certified teachers combine traditional Hifz methods with structured assessment, attendance tracking, and transparent reporting for families.',
  established: { gregorian: '2015', ethiopian: '2007', hijri: '1436' },
  stats: [
    { label: 'Students enrolled', value: '600+' },
    { label: 'Certified teachers', value: '25+' },
    { label: 'Huffaz graduated', value: '120+' },
    { label: 'Branches', value: '3' },
  ],
  programs: [
    { title: 'Hifz Program', body: 'Full Quran memorization with daily revision (muraja’ah) and teacher sign-off per juz.' },
    { title: 'Tajweed & Qira’ah', body: 'Rules of recitation, makharij, and fluency from beginner to ijazah-track levels.' },
    { title: 'Islamic Studies', body: 'Aqeedah, Fiqh, Seerah, Hadith, and Arabic language taught by qualified scholars.' },
    { title: 'Weekend & Evening Classes', body: 'Flexible timing for working adults and school-going children.' },
  ],
  features: [
    { title: 'Certified Teachers', body: 'Every teacher is vetted, approved, and assigned to subjects they are qualified to teach.' },
    { title: 'Transparent Progress', body: 'Families can view attendance, grade reports, and transcripts online.' },
    { title: 'Secure Online Exams', body: 'Timed assessments with anti-cheating protection and instant results.' },
  ],
  admissionSteps: [
    'Register online and choose your branch and subjects',
    'Visit the branch for placement assessment',
    'Receive your Student ID and class schedule',
    'Begin classes and track progress in the Student Portal',
  ],
  contact: {
    phone: '+251 900 000 000',
    email: 'info@alfurqan-chiro.org',
    address: 'Chiro, West Hararghe, Oromia, Ethiopia',
    facebook: '',
    youtube: '',
    telegram: '',
    whatsapp: '',
  },
  gallery: [
    { src: '/images/gallery-1.png', caption: 'Morning Hifz circle' },
    { src: '/images/gallery-2.png', caption: 'Tajweed class' },
    { src: '/images/gallery-3.png', caption: 'Graduation ceremony' },
  ],
  heroImage: '/images/hero.png',
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
for (const sql of statements) {
  await client.query(sql)
}

const { rows } = await client.query(
  `INSERT INTO organizations (slug, name, short_name, name_ar, code_prefix, logo_url, content)
   VALUES ($1,$2,$3,$4,$5,$6,$7)
   ON CONFLICT (slug) DO NOTHING RETURNING id`,
  [
    'al-furqan',
    'Al-Furqan Quran Memorization Center',
    'Al-Furqan',
    'مركز الفرقان لتحفيظ القرآن الكريم',
    'AFQ',
    '/images/al-furqan-logo.jpg',
    JSON.stringify(seedContent),
  ],
)

if (rows[0]) {
  const orgId = rows[0].id
  for (const [name, city] of [['Chiro Main Campus', 'Chiro'], ['Chiro Girls Campus', 'Chiro'], ['Online Branch', 'Online']]) {
    await client.query(`INSERT INTO branches (org_id, name, city) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [orgId, name, city])
  }
  const subjects = [
    ['HIFZ-101', 'Quran Memorization (Hifz)', 'تحفيظ القرآن', 'All levels'],
    ['TAJ-101', 'Tajweed', 'التجويد', 'Beginner'],
    ['ARB-101', 'Arabic Language', 'اللغة العربية', 'Beginner'],
    ['AQD-101', 'Aqeedah', 'العقيدة', 'Intermediate'],
    ['FIQ-101', 'Fiqh', 'الفقه', 'Intermediate'],
    ['SEE-101', 'Seerah', 'السيرة النبوية', 'All levels'],
  ]
  for (const [code, name, nameAr, level] of subjects) {
    await client.query(
      `INSERT INTO subjects (org_id, code, name, name_ar, level) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,
      [orgId, code, name, nameAr, level],
    )
  }
  await client.query(
    `INSERT INTO announcements (org_id, title, body) VALUES ($1,$2,$3)`,
    [orgId, 'Admissions open for the new academic year', 'Registration for Hifz, Tajweed, and Islamic Studies is now open at all branches and online.'],
  )
}

await client.end()
console.log('Database ready.')

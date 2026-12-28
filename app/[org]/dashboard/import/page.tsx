import { requireStaffPage } from '@/lib/authz'
import { bulkImport } from '@/app/actions/staff'
import { PageHeader, Panel } from '@/components/dashboard/page-header'
import { ActionForm, SubmitButton } from '@/components/action-form'

const KINDS = [
  { kind: 'students', title: 'Students', columns: 'full_name, gender, date_of_birth, phone, email, guardian_name, guardian_phone, branch, subjects', note: 'subjects = subject codes separated by ; — Student IDs are generated automatically.' },
  { kind: 'teachers', title: 'Teachers', columns: 'full_name, email, phone, gender, qualification, branches, subjects', note: 'branches = branch names separated by ; — Teacher IDs are generated automatically and imported teachers are approved.' },
  { kind: 'grades', title: 'Grades', columns: 'student_id, subject_code, term, assessment, score, max_score', note: 'student_id is the generated Student ID (e.g. ALF-S-2026-0001).' },
  { kind: 'attendance', title: 'Attendance', columns: 'student_id, subject_code, date, status', note: 'date as YYYY-MM-DD; status is PRESENT, ABSENT, LATE or EXCUSED.' },
]

export default async function ImportPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params
  const ctx = await requireStaffPage(slug, { adminOnly: true })
  return (
    <>
      <PageHeader title="Bulk data import" description="Upload CSV files exported from Excel or Google Sheets (File > Download > CSV). Up to 2000 rows per file. Invalid rows are skipped and reported." />
      <div className="grid gap-6 lg:grid-cols-2">
        {KINDS.map((k) => (
          <Panel key={k.kind} title={k.title}>
            <p className="rounded-lg bg-muted px-3 py-2 font-mono text-xs leading-relaxed">{k.columns}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{k.note}</p>
            <ActionForm action={bulkImport.bind(null, ctx.org.id)} resetOnSuccess className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="kind" value={k.kind} />
              <label className="sr-only" htmlFor={`file-${k.kind}`}>{`${k.title} CSV file`}</label>
              <input id={`file-${k.kind}`} type="file" name="file" accept=".csv,text/csv" required className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-semibold" />
              <SubmitButton>Import</SubmitButton>
              <a href={`/templates/${k.kind}.csv`} download className="text-sm font-semibold text-primary hover:underline">Download template</a>
            </ActionForm>
          </Panel>
        ))}
      </div>
    </>
  )
}

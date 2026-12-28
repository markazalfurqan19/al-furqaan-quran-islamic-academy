import Image from 'next/image'
import type { Org } from '@/lib/org'
import type { Transcript } from '@/lib/transcript'
import { PrintButton } from './print-button'

export function TranscriptView({ org, data, showDetail = true }: { org: Org; data: Transcript; showDetail?: boolean }) {
  const { student } = data
  const issued = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end print:hidden">
        <PrintButton />
      </div>
      <article className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 text-card-foreground md:p-10 print:border-0 print:p-0">
        <header className="flex flex-col items-center gap-3 border-b-2 border-primary pb-6 text-center">
          {org.logoUrl && <Image src={org.logoUrl} alt="" width={80} height={80} className="size-20 rounded-full object-cover" />}
          {org.nameAr && <p lang="ar" dir="rtl" className="font-arabic text-xl">{org.nameAr}</p>}
          <h2 className="text-xl font-extrabold uppercase tracking-wide">{org.name}</h2>
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-primary">Official academic transcript</p>
        </header>

        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          {[
            ['Student name', student.fullName],
            ['Student ID', student.studentCode],
            ['Branch', data.branchName ?? '-'],
            ['Status', student.status],
            ['Date of birth', student.dateOfBirth ?? '-'],
            ['Date issued', issued],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-dashed border-border pb-2">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Subject</th>
                <th className="py-2 pr-3 text-right">Credits</th>
                <th className="py-2 pr-3 text-right">Score %</th>
                <th className="py-2 pr-3 text-center">Grade</th>
                <th className="py-2 pr-3">Remark</th>
                <th className="py-2 text-right">Attendance</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.subjectId} className="border-b border-border align-top">
                  <td className="py-2.5 pr-3 font-mono text-xs">{r.code}</td>
                  <td className="py-2.5 pr-3">
                    <span className="font-semibold">{r.name}</span>
                    {showDetail && r.assessments.length > 0 && (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {r.assessments.map((a) => `${a.term} ${a.assessment}: ${a.score}/${a.maxScore}`).join(' · ')}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{r.creditHours}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{r.percent ?? '-'}</td>
                  <td className="py-2.5 pr-3 text-center text-base font-extrabold">{r.letter}</td>
                  <td className="py-2.5 pr-3">{r.remark}</td>
                  <td className="py-2.5 text-right tabular-nums">{r.attendance.rate === null ? '-' : `${r.attendance.rate}%`}</td>
                </tr>
              ))}
              {data.rows.length === 0 && (
                <tr><td colSpan={7} className="py-6 text-center text-muted-foreground">No enrolled subjects.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-3 gap-4 rounded-xl bg-secondary p-4 text-center">
          <div><p className="text-xs uppercase tracking-wider text-muted-foreground">Cumulative GPA</p><p className="text-2xl font-extrabold tabular-nums">{data.gpa?.toFixed(2) ?? '-'}</p></div>
          <div><p className="text-xs uppercase tracking-wider text-muted-foreground">Credits graded</p><p className="text-2xl font-extrabold tabular-nums">{data.credits}</p></div>
          <div><p className="text-xs uppercase tracking-wider text-muted-foreground">Attendance</p><p className="text-2xl font-extrabold tabular-nums">{data.attendanceRate === null ? '-' : `${data.attendanceRate}%`}</p></div>
        </div>

        <footer className="flex flex-col gap-6 text-xs text-muted-foreground">
          <p>Grading scale: A 90-100 (Mumtaz) · B 80-89 (Jayyid Jiddan) · C 70-79 (Jayyid) · D 60-69 (Maqbul) · F below 60. GPA on a 4.0 scale weighted by credit hours.</p>
          <div className="grid grid-cols-2 gap-10 pt-6">
            <div className="border-t border-foreground/40 pt-2">Registrar signature</div>
            <div className="border-t border-foreground/40 pt-2">Director signature & stamp</div>
          </div>
          <p>{`Verify this document at /${org.slug}/verify using Student ID ${student.studentCode}.`}</p>
        </footer>
      </article>
    </div>
  )
}

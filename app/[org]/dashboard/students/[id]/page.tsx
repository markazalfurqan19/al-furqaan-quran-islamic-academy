import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { studentSubjects } from '@/lib/db/schema'
import { requireStaffPage } from '@/lib/authz'
import { getTranscript } from '@/lib/transcript'
import { TranscriptView } from '@/components/transcript-view'

export default async function StudentTranscriptPage({ params }: { params: Promise<{ org: string; id: string }> }) {
  const { org: slug, id } = await params
  const ctx = await requireStaffPage(slug)
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  if (ctx.subjectIds !== 'ALL') {
    const [shared] = ctx.subjectIds.length
      ? await db.select({ id: studentSubjects.studentId }).from(studentSubjects).where(and(eq(studentSubjects.studentId, id), inArray(studentSubjects.subjectId, ctx.subjectIds))).limit(1)
      : []
    if (!shared) redirect(`/${slug}/dashboard/students`)
  }
  const data = await getTranscript(ctx.org.id, id)
  if (!data) notFound()
  return (
    <>
      <Link href={`/${slug}/dashboard/students`} className="text-sm font-semibold text-primary hover:underline print:hidden">{'< All students'}</Link>
      <TranscriptView org={ctx.org} data={data} />
    </>
  )
}

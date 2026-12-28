import { notFound, redirect } from 'next/navigation'
import { getOrgBySlug } from '@/lib/org'
import { getSessionUser } from '@/lib/authz'
import { AuthShell } from '@/components/auth/auth-shell'
import { AuthForm } from '@/components/auth/auth-form'

export const metadata = { title: 'Sign in' }

export default async function SignInPage({ params, searchParams }: { params: Promise<{ org: string }>; searchParams: Promise<{ as?: string }> }) {
  const { org: slug } = await params
  const { as } = await searchParams
  const org = await getOrgBySlug(slug)
  if (!org) notFound()
  if (await getSessionUser()) redirect(`/${slug}/portal`)
  const roleHint = ['admin', 'teacher', 'student'].includes(as ?? '') ? as : undefined
  return (
    <AuthShell org={org} title="Welcome back" subtitle="One account works for admins, teachers, and students.">
      <AuthForm slug={slug} roleHint={roleHint} />
    </AuthShell>
  )
}

import Image from 'next/image'
import Link from 'next/link'
import { requireStaffPage } from '@/lib/authz'
import { DashboardNav } from '@/components/dashboard/dashboard-nav'
import { SignOutButton } from '@/components/auth/sign-out-button'

export const metadata = { title: 'Dashboard' }

export default async function DashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ org: string }> }) {
  const { org: slug } = await params
  const ctx = await requireStaffPage(slug)
  const role = ctx.isSuperAdmin ? 'Super Admin' : ctx.isAdmin ? 'Administrator' : `Teacher · ${ctx.teacher?.teacherCode}`
  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
      <aside className="flex flex-col gap-6 bg-ink p-4 text-ink-foreground lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:p-5">
        <Link href={`/${slug}`} className="flex items-center gap-3">
          {ctx.org.logoUrl && <Image src={ctx.org.logoUrl} alt="" width={40} height={40} className="size-10 rounded-full object-cover" />}
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-extrabold">{ctx.org.shortName}</span>
            <span className="truncate text-xs text-ink-foreground/60">View public site</span>
          </span>
        </Link>
        <DashboardNav slug={slug} isAdmin={ctx.isAdmin} />
        <div className="mt-auto hidden flex-col gap-2 border-t border-ink-foreground/15 pt-4 lg:flex">
          <p className="truncate text-sm font-semibold">{ctx.user.name}</p>
          <p className="truncate text-xs text-ink-foreground/60">{role}</p>
          {ctx.isSuperAdmin && <Link href="/platform" className="text-xs font-semibold text-accent hover:underline">Platform console</Link>}
          <SignOutButton slug={slug} className="justify-start px-0 text-ink-foreground hover:bg-transparent hover:text-accent" />
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-8">{children}</main>
    </div>
  )
}

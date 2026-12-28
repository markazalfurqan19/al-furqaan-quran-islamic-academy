import Link from 'next/link'
import type { Org } from '@/lib/org'

export function SiteFooter({ org }: { org: Org }) {
  const base = `/${org.slug}`
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="flex flex-col gap-1">
          <p className="font-bold">{org.name}</p>
          <p className="text-sm text-muted-foreground">{`© ${new Date().getFullYear()} ${org.shortName}. All rights reserved.`}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <Link href={`${base}/sign-in`} className="hover:text-foreground">Portal sign in</Link>
          <Link href={`${base}/register/student`} className="hover:text-foreground">Student registration</Link>
          <Link href={`${base}/register/teacher`} className="hover:text-foreground">Teacher registration</Link>
          <Link href={`${base}/verify`} className="hover:text-foreground">Verify transcript</Link>
          <Link href="/platform" className="hover:text-foreground">All organizations</Link>
        </nav>
      </div>
    </footer>
  )
}

import Image from 'next/image'
import Link from 'next/link'
import type { Org } from '@/lib/org'

export function AuthShell({ org, title, subtitle, children, wide }: { org: Org; title: string; subtitle?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-secondary/50 px-4 py-10">
      <Link href={`/${org.slug}`} className="mb-8 flex items-center gap-3">
        {org.logoUrl && <Image src={org.logoUrl} alt="" width={48} height={48} className="size-12 rounded-full object-cover" />}
        <span className="text-lg font-extrabold">{org.shortName}</span>
      </Link>
      <div className={`flex w-full flex-col gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8 ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <div className="flex flex-col gap-1">
          <h1 className="text-balance text-2xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
        </div>
        {children}
      </div>
    </main>
  )
}

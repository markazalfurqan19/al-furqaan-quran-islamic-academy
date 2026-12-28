import Link from 'next/link'
import Image from 'next/image'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Org } from '@/lib/org'

export function SiteHeader({ org }: { org: Org }) {
  const base = `/${org.slug}`
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href={base} className="flex min-w-0 items-center gap-3">
          {org.logoUrl && (
            <Image
              src={org.logoUrl}
              alt={`${org.name} logo`}
              width={44}
              height={44}
              className="size-11 shrink-0 rounded-full object-cover ring-2 ring-primary/20"
            />
          )}
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-extrabold tracking-tight md:text-base">{org.shortName}</span>
            {org.nameAr && (
              <span lang="ar" dir="rtl" className="truncate font-arabic text-xs text-muted-foreground md:text-sm">
                {org.nameAr}
              </span>
            )}
          </span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex">
          <a href="#about" className="hover:text-foreground">About</a>
          <a href="#programs" className="hover:text-foreground">Programs</a>
          <a href="#admissions" className="hover:text-foreground">Admissions</a>
          <a href="#gallery" className="hover:text-foreground">Gallery</a>
          <a href="#contact" className="hover:text-foreground">Contact</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href={`${base}/sign-in`} className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'hidden sm:inline-flex')}>
            Sign in
          </Link>
          <Link href={`${base}/register/student`} className={buttonVariants({ size: 'lg' })}>
            Enroll now
          </Link>
        </div>
      </div>
    </header>
  )
}

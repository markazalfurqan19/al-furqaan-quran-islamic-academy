import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Org, OrgContent } from '@/lib/org'

export function Hero({ org, content }: { org: Org; content: OrgContent }) {
  const base = `/${org.slug}`
  return (
    <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
      <Image
        src={content.heroImage || '/images/hero.png'}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover opacity-35"
      />
      <div className="absolute inset-0 -z-10 bg-ink/60" aria-hidden />
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 md:px-6 md:py-28 lg:grid-cols-[1.25fr_1fr] lg:items-center">
        <div className="flex flex-col gap-6">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-ink-foreground/20 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-accent">
            {org.name}
          </p>
          <h1 className="text-balance text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            {content.heroTitle}
          </h1>
          <p className="max-w-xl text-pretty text-lg leading-relaxed text-ink-foreground/80">{content.heroSubtitle}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`${base}/register/student`} className={cn(buttonVariants({ size: 'lg' }), 'h-11 bg-accent px-5 text-accent-foreground hover:bg-accent/90')}>
              Register as a student <ArrowRight aria-hidden />
            </Link>
            <Link
              href={`${base}/register/teacher`}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-11 border-ink-foreground/30 bg-transparent px-5 text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground')}
            >
              Join as a teacher
            </Link>
          </div>
        </div>

        <figure className="flex flex-col items-center gap-6 text-center">
          {org.logoUrl && (
            <Image
              src={org.logoUrl}
              alt={`${org.name} emblem`}
              width={260}
              height={260}
              className="size-48 rounded-full object-cover shadow-2xl ring-8 ring-ink-foreground/10 md:size-64"
            />
          )}
          <blockquote className="flex flex-col gap-3">
            <p lang="ar" dir="rtl" className="font-arabic text-3xl leading-loose text-accent md:text-4xl">
              {content.quoteArabic}
            </p>
            <p className="text-pretty text-base italic leading-relaxed text-ink-foreground/85">{`"${content.quoteTranslation}"`}</p>
            <figcaption className="text-xs font-semibold uppercase tracking-widest text-ink-foreground/60">
              {content.quoteReference}
            </figcaption>
          </blockquote>
        </figure>
      </div>
    </section>
  )
}

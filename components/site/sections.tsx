import Image from 'next/image'
import { BookOpen, CalendarDays, CheckCircle2, Megaphone } from 'lucide-react'
import type { OrgContent } from '@/lib/org'

function SectionHeading({ eyebrow, title, id }: { eyebrow: string; title: string; id: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">{eyebrow}</p>
      <h2 id={id} className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">
        {title}
      </h2>
    </div>
  )
}

export function About({ content }: { content: OrgContent }) {
  const { established } = content
  const dates = [
    { label: 'Gregorian', value: established.gregorian ? `${established.gregorian} G.C.` : '' },
    { label: 'Ethiopian', value: established.ethiopian ? `${established.ethiopian} E.C.` : '' },
    { label: 'Hijri', value: established.hijri ? `${established.hijri} AH` : '' },
  ].filter((d) => d.value)
  return (
    <section id="about" aria-labelledby="about-title" className="mx-auto max-w-7xl px-4 py-20 md:px-6">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-6">
          <SectionHeading eyebrow="Who we are" title={content.aboutTitle} id="about-title" />
          <p className="text-pretty text-lg leading-relaxed text-muted-foreground">{content.aboutBody}</p>
          {dates.length > 0 && (
            <dl className="flex flex-wrap gap-3">
              {dates.map((d) => (
                <div key={d.label} className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
                  <CalendarDays className="size-5 text-primary" aria-hidden />
                  <div className="flex flex-col">
                    <dt className="text-xs text-muted-foreground">Established ({d.label})</dt>
                    <dd className="font-bold">{d.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </div>
        {content.stats.length > 0 && (
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border">
            {content.stats.map((s) => (
              <div key={s.label} className="flex flex-col gap-1 bg-card p-6">
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="text-3xl font-extrabold tracking-tight text-primary md:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}

export function Programs({ content }: { content: OrgContent }) {
  if (!content.programs.length && !content.features.length) return null
  return (
    <section id="programs" aria-labelledby="programs-title" className="bg-secondary/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-20 md:px-6">
        <SectionHeading eyebrow="What we teach" title="Programs" id="programs-title" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.programs.map((p) => (
            <li key={p.title} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
              <BookOpen className="size-6 text-primary" aria-hidden />
              <h3 className="text-lg font-bold">{p.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{p.body}</p>
            </li>
          ))}
        </ul>
        {content.features.length > 0 && (
          <ul className="grid gap-6 border-t border-border pt-10 md:grid-cols-3">
            {content.features.map((f) => (
              <li key={f.title} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                <div className="flex flex-col gap-1">
                  <h3 className="font-bold">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export function Admissions({ content, announcements }: { content: OrgContent; announcements: { id: string; title: string; body: string; createdAt: Date }[] }) {
  return (
    <section id="admissions" aria-labelledby="admissions-title" className="mx-auto max-w-7xl px-4 py-20 md:px-6">
      <div className="grid gap-12 lg:grid-cols-2">
        <div className="flex flex-col gap-8">
          <SectionHeading eyebrow="Join us" title="Admission process" id="admissions-title" />
          <ol className="flex flex-col gap-4">
            {content.admissionSteps.map((step, i) => (
              <li key={step} className="flex items-start gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <p className="pt-1.5 leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-col gap-6">
          <h3 className="flex items-center gap-2 text-xl font-bold">
            <Megaphone className="size-5 text-accent" aria-hidden /> Announcements
          </h3>
          {announcements.length === 0 ? (
            <p className="text-muted-foreground">No announcements yet.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {announcements.map((a) => (
                <li key={a.id} className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-5">
                  <time className="text-xs text-muted-foreground" dateTime={a.createdAt.toISOString()}>
                    {a.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </time>
                  <h4 className="font-bold">{a.title}</h4>
                  <p className="text-sm leading-relaxed text-muted-foreground">{a.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export function Gallery({ content }: { content: OrgContent }) {
  if (!content.gallery.length) return null
  return (
    <section id="gallery" aria-labelledby="gallery-title" className="bg-ink text-ink-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-20 md:px-6">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Life at the center</p>
          <h2 id="gallery-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">Gallery</h2>
        </div>
        <ul className="grid gap-4 md:grid-cols-3">
          {content.gallery.map((g) => (
            <li key={g.src}>
              <figure className="flex flex-col gap-3">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <Image src={g.src} alt={g.caption} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-500 hover:scale-105" />
                </div>
                <figcaption className="text-sm text-ink-foreground/75">{g.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

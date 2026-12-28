export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
        {description && <p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

export function Panel({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 ${className ?? ''}`}>
      {title && <h2 className="text-base font-bold">{title}</h2>}
      {children}
    </section>
  )
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-accent/15 text-foreground',
  APPROVED: 'bg-primary/10 text-primary',
  ACTIVE: 'bg-primary/10 text-primary',
  PUBLISHED: 'bg-primary/10 text-primary',
  COMPLETED: 'bg-secondary text-secondary-foreground',
  DRAFT: 'bg-muted text-muted-foreground',
  CLOSED: 'bg-muted text-muted-foreground',
  SUSPENDED: 'bg-destructive/10 text-destructive',
  REJECTED: 'bg-destructive/10 text-destructive',
  WITHDRAWN: 'bg-destructive/10 text-destructive',
}

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLES[status] ?? 'bg-muted text-muted-foreground'}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export const fieldClass =
  'h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'

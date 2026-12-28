import Link from 'next/link'
import { ClipboardCheck, GraduationCap, LayoutDashboard, PenLine, UserPlus, Users } from 'lucide-react'

export function QuickLinks({ slug }: { slug: string }) {
  const base = `/${slug}`
  const links = [
    { href: `${base}/sign-in?as=admin`, label: 'Admin', hint: 'Manage school', icon: LayoutDashboard },
    { href: `${base}/sign-in?as=teacher`, label: 'Teachers', hint: 'Attendance & grades', icon: Users },
    { href: `${base}/sign-in?as=student`, label: 'Students', hint: 'Grades & transcript', icon: GraduationCap },
    { href: `${base}/student/exams`, label: 'Examination', hint: 'Secure online exams', icon: ClipboardCheck },
    { href: `${base}/register/teacher`, label: 'Teacher registration', hint: 'Branches & subjects', icon: PenLine },
    { href: `${base}/register/student`, label: 'Student registration', hint: 'Choose subjects', icon: UserPlus },
  ]
  return (
    <nav aria-label="Quick links" className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 md:px-6">
      <ul className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-primary/5 sm:grid-cols-3 lg:grid-cols-6">
        {links.map(({ href, label, hint, icon: Icon }) => (
          <li key={label} className="border-b border-r border-border last:border-r-0 lg:border-b-0">
            <Link
              href={href}
              className="group flex h-full flex-col gap-3 p-5 transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground"
            >
              <Icon className="size-6 text-primary group-hover:text-accent group-focus-visible:text-accent" aria-hidden />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-bold">{label}</span>
                <span className="text-xs text-muted-foreground group-hover:text-primary-foreground/75 group-focus-visible:text-primary-foreground/75">
                  {hint}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

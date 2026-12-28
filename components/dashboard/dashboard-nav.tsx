'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Network,
  PenSquare,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '', label: 'Overview', icon: LayoutDashboard, admin: false },
  { href: '/website', label: 'Website editor', icon: PenSquare, admin: true },
  { href: '/structure', label: 'Branches & subjects', icon: Network, admin: true },
  { href: '/teachers', label: 'Teachers', icon: Users, admin: true },
  { href: '/students', label: 'Students', icon: GraduationCap, admin: false },
  { href: '/attendance', label: 'Attendance', icon: CalendarCheck, admin: false },
  { href: '/grades', label: 'Grades', icon: BookOpen, admin: false },
  { href: '/exams', label: 'Examinations', icon: ClipboardList, admin: false },
  { href: '/import', label: 'Bulk import', icon: FileSpreadsheet, admin: true },
  { href: '/messages', label: 'Communication', icon: Megaphone, admin: true },
]

export function DashboardNav({ slug, isAdmin }: { slug: string; isAdmin: boolean }) {
  const pathname = usePathname()
  const base = `/${slug}/dashboard`
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.filter((i) => isAdmin || !i.admin).map((item) => {
        const href = base + item.href
        const active = item.href === '' ? pathname === base : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-foreground/75 transition-colors hover:bg-ink-foreground/10 hover:text-ink-foreground',
              active && 'bg-ink-foreground/15 text-ink-foreground',
            )}
          >
            <item.icon className="size-4" aria-hidden />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

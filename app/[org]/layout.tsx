import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getOrgBySlug } from '@/lib/org'

const HEX = /^#[0-9a-fA-F]{6}$/

export async function generateMetadata({ params }: { params: Promise<{ org: string }> }): Promise<Metadata> {
  const { org: slug } = await params
  const org = await getOrgBySlug(slug)
  if (!org) return {}
  return {
    title: { default: org.name, template: `%s | ${org.shortName}` },
    icons: org.logoUrl ? { icon: org.logoUrl } : undefined,
  }
}

export default async function OrgLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ org: string }>
}) {
  const { org: slug } = await params
  const org = await getOrgBySlug(slug)
  if (!org) notFound()

  const primary = HEX.test(org.primaryColor) ? org.primaryColor : '#0b6b4f'
  const accent = HEX.test(org.accentColor) ? org.accentColor : '#d99a1e'

  return (
    <div
      style={{ '--primary': primary, '--ring': primary, '--accent': accent, '--sidebar-primary': accent } as React.CSSProperties}
      className="min-h-dvh bg-background text-foreground"
    >
      {children}
    </div>
  )
}

import { notFound } from 'next/navigation'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { announcements } from '@/lib/db/schema'
import { getOrgBySlug, resolveContent } from '@/lib/org'
import { SiteHeader } from '@/components/site/site-header'
import { Hero } from '@/components/site/hero'
import { QuickLinks } from '@/components/site/quick-links'
import { About, Admissions, Gallery, Programs } from '@/components/site/sections'
import { Contact } from '@/components/site/contact'
import { SiteFooter } from '@/components/site/site-footer'

export default async function OrgHome({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params
  const org = await getOrgBySlug(slug)
  if (!org) notFound()
  const content = resolveContent(org.content)
  const news = await db
    .select({ id: announcements.id, title: announcements.title, body: announcements.body, createdAt: announcements.createdAt })
    .from(announcements)
    .where(and(eq(announcements.orgId, org.id), eq(announcements.isPublished, true), eq(announcements.audience, 'PUBLIC')))
    .orderBy(desc(announcements.createdAt))
    .limit(4)

  return (
    <>
      <SiteHeader org={org} />
      <main>
        <Hero org={org} content={content} />
        <QuickLinks slug={org.slug} />
        <About content={content} />
        <Programs content={content} />
        <Admissions content={content} announcements={news} />
        <Gallery content={content} />
        <Contact orgId={org.id} content={content} />
      </main>
      <SiteFooter org={org} />
    </>
  )
}

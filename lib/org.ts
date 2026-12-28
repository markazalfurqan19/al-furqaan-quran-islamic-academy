import { cache } from 'react'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { organizations } from '@/lib/db/schema'

export type TitledItem = { title: string; body: string }
export type StatItem = { label: string; value: string }
export type GalleryItem = { src: string; caption: string }

export type OrgContent = {
  heroTitle: string
  heroSubtitle: string
  heroImage: string
  quoteArabic: string
  quoteTranslation: string
  quoteReference: string
  aboutTitle: string
  aboutBody: string
  established: { gregorian: string; ethiopian: string; hijri: string }
  stats: StatItem[]
  programs: TitledItem[]
  features: TitledItem[]
  admissionSteps: string[]
  contact: {
    phone: string
    email: string
    address: string
    facebook: string
    youtube: string
    telegram: string
    whatsapp: string
  }
  gallery: GalleryItem[]
}

export const DEFAULT_CONTENT: OrgContent = {
  heroTitle: 'Welcome to our school',
  heroSubtitle: 'Quality education with transparent progress for every learner.',
  heroImage: '/images/hero.png',
  quoteArabic: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
  quoteTranslation: 'Read in the name of your Lord who created.',
  quoteReference: 'Surah Al-Alaq 96:1',
  aboutTitle: 'About us',
  aboutBody: 'Tell visitors about your institution here. Edit this text from the Website editor.',
  established: { gregorian: '', ethiopian: '', hijri: '' },
  stats: [],
  programs: [],
  features: [],
  admissionSteps: [],
  contact: { phone: '', email: '', address: '', facebook: '', youtube: '', telegram: '', whatsapp: '' },
  gallery: [],
}

export function resolveContent(raw: unknown): OrgContent {
  const c = (raw ?? {}) as Partial<OrgContent>
  return {
    ...DEFAULT_CONTENT,
    ...c,
    established: { ...DEFAULT_CONTENT.established, ...(c.established ?? {}) },
    contact: { ...DEFAULT_CONTENT.contact, ...(c.contact ?? {}) },
  }
}

export type Org = typeof organizations.$inferSelect

export const getOrgBySlug = cache(async (slug: string): Promise<Org | null> => {
  const [org] = await db.select().from(organizations).where(eq(organizations.slug, slug)).limit(1)
  return org && org.isActive ? org : null
})

export const DEFAULT_ORG_SLUG = process.env.DEFAULT_ORG_SLUG ?? 'al-furqan'

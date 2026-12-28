import { redirect } from 'next/navigation'
import { DEFAULT_ORG_SLUG } from '@/lib/org'

export default function Home() {
  redirect(`/${DEFAULT_ORG_SLUG}`)
}

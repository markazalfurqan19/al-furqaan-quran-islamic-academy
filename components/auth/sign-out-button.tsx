'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'

export function SignOutButton({ slug, className }: { slug: string; className?: string }) {
  const router = useRouter()
  return (
    <Button
      variant="ghost"
      className={className}
      onClick={async () => {
        await authClient.signOut()
        router.push(`/${slug}/sign-in`)
        router.refresh()
      }}
    >
      <LogOut aria-hidden /> Sign out
    </Button>
  )
}

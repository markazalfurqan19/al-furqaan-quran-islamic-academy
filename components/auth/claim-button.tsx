'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { claimPlatformOwnership } from '@/app/actions/public'

export function ClaimButton() {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      size="lg"
      className="h-11"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await claimPlatformOwnership()
          if (res.ok) {
            toast.success(res.message)
            router.refresh()
          } else toast.error(res.message)
        })
      }
    >
      <ShieldCheck aria-hidden /> Claim platform ownership
    </Button>
  )
}

'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ActionResult } from '@/lib/school'

export function ActionButton({
  action,
  children,
  variant = 'outline',
  confirm,
  className,
}: {
  action: () => Promise<ActionResult>
  children: React.ReactNode
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive'
  confirm?: string
  className?: string
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      size="sm"
      variant={variant}
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return
        start(async () => {
          const res = await action()
          if (res?.ok) toast.success(res.message)
          else if (res) toast.error(res.message)
          router.refresh()
        })
      }}
    >
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  )
}

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ChoiceChips, type Choice } from '@/components/register/choice-chips'
import { setTeacherSubjects } from '@/app/actions/staff'

export function AssignmentEditor(props: {
  orgId: string
  teacherId: string
  subjects: Choice[]
  branches: Choice[]
  initialSubjects: string[]
  initialBranches: string[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [s, setS] = useState(props.initialSubjects)
  const [b, setB] = useState(props.initialBranches)
  const [pending, start] = useTransition()

  if (!open) {
    return <Button size="sm" variant="ghost" className="self-start" onClick={() => setOpen(true)}>Edit assignments</Button>
  }
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-muted/60 p-4">
      <ChoiceChips legend="Branches" choices={props.branches} selected={b} onChange={setB} />
      <ChoiceChips legend="Subjects" choices={props.subjects} selected={s} onChange={setS} />
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await setTeacherSubjects(props.orgId, props.teacherId, s, b)
              if (res?.ok) { toast.success(res.message); setOpen(false); router.refresh() } else if (res) toast.error(res.message)
            })
          }
        >
          Save assignments
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  )
}

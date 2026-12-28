'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BadgeCheck, Loader2 } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { registerStudent, registerTeacher } from '@/app/actions/public'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceChips, type Choice } from './choice-chips'

type Props = {
  kind: 'teacher' | 'student'
  orgId: string
  slug: string
  branches: Choice[]
  subjects: Choice[]
  signedInAs: { name: string; email: string } | null
}

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

export function RegistrationForm({ kind, orgId, slug, branches, subjects, signedInAs }: Props) {
  const router = useRouter()
  const [branchIds, setBranchIds] = useState<string[]>([])
  const [subjectIds, setSubjectIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [code, setCode] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    if (!branchIds.length) return setError(kind === 'teacher' ? 'Select at least one branch.' : 'Select your branch.')
    if (!subjectIds.length) return setError('Select at least one subject.')
    const fd = new FormData(e.currentTarget)
    const get = (k: string) => String(fd.get(k) ?? '')
    setPending(true)

    if (!signedInAs) {
      const res = await authClient.signUp.email({ name: get('fullName'), email: get('email'), password: get('password') })
      if (res.error) {
        setPending(false)
        return setError('Could not create your account. If you already have one, sign in first and return to this page.')
      }
    }

    const result =
      kind === 'teacher'
        ? await registerTeacher(orgId, {
            fullName: get('fullName'),
            phone: get('phone'),
            gender: get('gender'),
            qualification: get('qualification'),
            bio: get('bio'),
            branchIds,
            subjectIds,
          })
        : await registerStudent(orgId, {
            fullName: get('fullName'),
            gender: get('gender'),
            dateOfBirth: get('dateOfBirth'),
            phone: get('phone'),
            guardianName: get('guardianName'),
            guardianPhone: get('guardianPhone'),
            branchId: branchIds[0],
            subjectIds,
          })
    setPending(false)
    if (!result.ok) return setError(result.message)
    setCode(result.code)
    router.refresh()
  }

  if (code) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <BadgeCheck className="size-14 text-primary" aria-hidden />
        <h2 className="text-xl font-extrabold">Registration received</h2>
        <p className="text-sm text-muted-foreground">{`Your ${kind} ID is`}</p>
        <p className="rounded-xl bg-secondary px-6 py-3 font-mono text-2xl font-bold tracking-wider">{code}</p>
        <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
          Keep this ID safe. An administrator will review and approve your registration.
        </p>
        <Link href={`/${slug}/portal`} className={buttonVariants({ size: 'lg' })}>Go to my portal</Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-primary">Account</h2>
        {signedInAs ? (
          <p className="rounded-lg bg-secondary px-4 py-3 text-sm">{`Signed in as ${signedInAs.name} (${signedInAs.email})`}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="email" label="Email"><Input id="email" name="email" type="email" required autoComplete="email" /></Field>
            <Field id="password" label="Password (min. 8 characters)"><Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-primary">Personal details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="fullName" label="Full name"><Input id="fullName" name="fullName" required minLength={3} defaultValue={signedInAs?.name} autoComplete="name" /></Field>
          <Field id="phone" label="Phone"><Input id="phone" name="phone" type="tel" required minLength={7} autoComplete="tel" /></Field>
          <Field id="gender" label="Gender">
            <select id="gender" name="gender" required className={selectClass} defaultValue="">
              <option value="" disabled>Select</option>
              <option>Male</option>
              <option>Female</option>
            </select>
          </Field>
          {kind === 'student' ? (
            <Field id="dateOfBirth" label="Date of birth"><Input id="dateOfBirth" name="dateOfBirth" type="date" required /></Field>
          ) : (
            <Field id="qualification" label="Qualification / Ijazah"><Input id="qualification" name="qualification" required minLength={2} /></Field>
          )}
          {kind === 'student' && (
            <>
              <Field id="guardianName" label="Guardian name (required under 18)"><Input id="guardianName" name="guardianName" /></Field>
              <Field id="guardianPhone" label="Guardian phone"><Input id="guardianPhone" name="guardianPhone" type="tel" /></Field>
            </>
          )}
        </div>
        {kind === 'teacher' && (
          <Field id="bio" label="Short bio (optional)"><Textarea id="bio" name="bio" rows={3} maxLength={2000} /></Field>
        )}
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-sm font-bold uppercase tracking-widest text-primary">{kind === 'teacher' ? 'Where and what you will teach' : 'What you will study'}</h2>
        <ChoiceChips
          legend={kind === 'teacher' ? 'Branches' : 'Branch'}
          choices={branches}
          selected={branchIds}
          onChange={setBranchIds}
          multiple={kind === 'teacher'}
        />
        <ChoiceChips legend="Subjects / Courses" choices={subjects} selected={subjectIds} onChange={setSubjectIds} />
      </section>

      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        {kind === 'teacher' ? 'Submit teacher application' : 'Submit student registration'}
      </Button>
    </form>
  )
}

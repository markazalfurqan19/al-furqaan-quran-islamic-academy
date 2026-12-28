'use client'

import { Check } from 'lucide-react'

export type Choice = { id: string; label: string; hint?: string | null }

export function ChoiceChips({
  legend,
  choices,
  selected,
  onChange,
  multiple = true,
}: {
  legend: string
  choices: Choice[]
  selected: string[]
  onChange: (ids: string[]) => void
  multiple?: boolean
}) {
  function toggle(id: string) {
    if (!multiple) return onChange([id])
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id])
  }
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-sm font-semibold">
        {legend} <span className="font-normal text-muted-foreground">{multiple ? `(${selected.length} selected)` : ''}</span>
      </legend>
      {choices.length === 0 ? (
        <p className="text-sm text-muted-foreground">None available yet. Please contact the administration.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {choices.map((c) => {
            const on = selected.includes(c.id)
            return (
              <label
                key={c.id}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <input
                  type={multiple ? 'checkbox' : 'radio'}
                  name={legend}
                  checked={on}
                  onChange={() => toggle(c.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}
                >
                  {on && <Check className="size-3.5" />}
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold">{c.label}</span>
                  {c.hint && <span className="text-xs text-muted-foreground">{c.hint}</span>}
                </span>
              </label>
            )
          })}
        </div>
      )}
    </fieldset>
  )
}

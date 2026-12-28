'use client'

import { useState } from 'react'
import { Mail, MapPin, Phone } from 'lucide-react'
import { ActionForm, SubmitButton } from '@/components/action-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { submitContact } from '@/app/actions/public'
import type { OrgContent } from '@/lib/org'

export function Contact({ orgId, content }: { orgId: string; content: OrgContent }) {
  const [startedAt] = useState(() => Date.now())
  const { contact } = content
  const socials = [
    ['Facebook', contact.facebook],
    ['YouTube', contact.youtube],
    ['Telegram', contact.telegram],
    ['WhatsApp', contact.whatsapp],
  ].filter(([, url]) => url)

  return (
    <section id="contact" aria-labelledby="contact-title" className="bg-secondary/60">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 md:px-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Get in touch</p>
            <h2 id="contact-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">Contact us</h2>
          </div>
          <ul className="flex flex-col gap-4 text-base">
            {contact.phone && (
              <li className="flex items-center gap-3"><Phone className="size-5 text-primary" aria-hidden /><a href={`tel:${contact.phone.replace(/\s/g, '')}`} className="hover:underline">{contact.phone}</a></li>
            )}
            {contact.email && (
              <li className="flex items-center gap-3"><Mail className="size-5 text-primary" aria-hidden /><a href={`mailto:${contact.email}`} className="hover:underline">{contact.email}</a></li>
            )}
            {contact.address && (
              <li className="flex items-center gap-3"><MapPin className="size-5 text-primary" aria-hidden />{contact.address}</li>
            )}
          </ul>
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary hover:text-primary">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <ActionForm action={submitContact.bind(null, orgId)} resetOnSuccess className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
          <input type="hidden" name="startedAt" value={startedAt} />
          <div className="hidden" aria-hidden>
            <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2"><Label htmlFor="c-name">Full name</Label><Input id="c-name" name="name" required minLength={2} maxLength={120} /></div>
            <div className="flex flex-col gap-2"><Label htmlFor="c-phone">Phone</Label><Input id="c-phone" name="phone" type="tel" maxLength={40} /></div>
          </div>
          <div className="flex flex-col gap-2"><Label htmlFor="c-email">Email</Label><Input id="c-email" name="email" type="email" maxLength={200} /></div>
          <div className="flex flex-col gap-2"><Label htmlFor="c-msg">Message</Label><Textarea id="c-msg" name="message" required minLength={5} maxLength={3000} rows={5} /></div>
          <SubmitButton size="lg" className="h-11">Send message</SubmitButton>
        </ActionForm>
      </div>
    </section>
  )
}

import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Manrope, Amiri } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' })
const amiri = Amiri({ subsets: ['arabic', 'latin'], weight: ['400', '700'], variable: '--font-amiri' })

export const metadata: Metadata = {
  title: {
    default: 'Al-Furqan Quran Memorization Center — Chiro, Ethiopia',
    template: '%s | Al-Furqan',
  },
  description:
    'Al-Furqan Quran Memorization Center in Chiro, Ethiopia: Hifz, Tajweed, and Islamic Studies with online registration, student portal, transcripts, attendance, and secure exams. Multi-organization school platform.',
  generator: 'v0.app',
  icons: { icon: '/images/al-furqan-logo.jpg', apple: '/images/al-furqan-logo.jpg' },
}

export const viewport: Viewport = {
  themeColor: '#0b6b4f',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${amiri.variable} bg-background`}>
      <body className="antialiased">
        {children}
        <Toaster richColors position="top-center" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

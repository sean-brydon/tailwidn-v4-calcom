import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Screenshot Comparison Tool',
  description: 'Compare screenshots with pixel difference analysis',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}


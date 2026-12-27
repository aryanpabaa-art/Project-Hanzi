import React from 'react'
import '@fontsource/noto-sans-sc/400.css'
import '@fontsource/noto-serif-sc/600.css'
import './tailwind.css'
import './style.css'
export const metadata = {
  title: 'Project Hanzi · Mandarin',
  description: 'A personal Mandarin study desk',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg' },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="tw-min-h-screen tw-bg-ivory tw-text-obsidian tw-antialiased">{children}</body>
    </html>
  )
}

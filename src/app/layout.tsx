import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'KeuanganKu — Keuangan Keluarga',
  description: 'Catat dan kelola pengeluaran keuangan keluarga.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}

import type { Metadata, Viewport } from 'next'
import './globals.css'
import RegisterServiceWorker from './register-sw'

export const metadata: Metadata = {
  title: 'KeuanganKu — Keuangan Keluarga',
  description: 'Catat dan kelola pengeluaran keuangan keluarga.',
  applicationName: 'KeuanganKu',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'KeuanganKu',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#FFC107',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  )
}

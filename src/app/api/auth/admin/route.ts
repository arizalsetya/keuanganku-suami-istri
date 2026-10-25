import { NextRequest, NextResponse } from 'next/server'
import { clearAdminSessionCookie, setAdminSessionCookie } from '@/lib/admin-auth'

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, message: 'Data login tidak valid.' }, { status: 400 })
  }

  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD
  const sessionSecret = process.env.ADMIN_SESSION_SECRET
  if (!adminEmail || !adminPassword || !sessionSecret || sessionSecret.length < 32) {
    return NextResponse.json({ ok: false, message: 'Konfigurasi admin belum lengkap.' }, { status: 500 })
  }

  if (body.email === adminEmail && body.pass === adminPassword) {
    const response = NextResponse.json({ ok: true })
    setAdminSessionCookie(response)
    return response
  }

  return NextResponse.json({ ok: false, message: 'Email atau password salah.' }, { status: 401 })
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  clearAdminSessionCookie(response)
  return response
}

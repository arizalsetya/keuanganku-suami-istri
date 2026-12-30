import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  let body: { email?: unknown; pin?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, message: 'Data login tidak valid.' }, { status: 400 })
  }

  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const pin = typeof body.pin === 'string' ? body.pin.trim() : ''

  if (!email || !/^\d{6}$/.test(pin)) {
    return NextResponse.json({ ok: false, message: 'Email atau PIN tidak sesuai.' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  const { data, error } = await supabase.rpc('login_company', {
    p_email: email,
    p_pin: pin,
  })

  if (error || !data) {
    if (error?.message.includes('maksimal dua')) {
      return NextResponse.json(
        { ok: false, message: 'Konfigurasi akun pengguna tidak valid.' },
        { status: 500 }
      )
    }
    return NextResponse.json({ ok: false, message: 'Email atau PIN tidak sesuai.' }, { status: 401 })
  }

  const user = Array.isArray(data) ? data[0] : data
  if (!user) {
    return NextResponse.json({ ok: false, message: 'Email atau PIN tidak sesuai.' }, { status: 401 })
  }
  return NextResponse.json({ ok: true, user })
}

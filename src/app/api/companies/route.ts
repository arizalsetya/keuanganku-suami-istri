import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'
import { isAdminAuthenticated } from '@/lib/admin-auth'

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 })
  }

  const supabase = createServerSupabase()
  const { data, error } = await supabase
    .from('companies')
    .select('id, name, email, active, role, created_at')
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Data perusahaan tidak valid.' }, { status: 400 })
  }

  const supabase = createServerSupabase()
  const { name, email, pin, role } = body
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof pin !== 'string' ||
    !/^\d{6}$/.test(pin)
  ) {
    return NextResponse.json({ error: 'PIN harus terdiri dari tepat 6 digit angka.' }, { status: 400 })
  }

  const normalizedRole = role === 'owner' ? 'owner' : 'user'

  const { data: existing } = await supabase.from('companies').select('id').eq('email', email.trim()).maybeSingle()
  if (existing) return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 409 })

  const { data, error } = await supabase
    .from('companies')
    .insert({ name: name.trim(), email: email.trim(), pin, active: true, role: normalizedRole })
    .select('id, name, email, active, role, created_at')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: 'Akses admin diperlukan.' }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Data perubahan tidak valid.' }, { status: 400 })
  }

  const supabase = createServerSupabase()
  const { id, active, role } = body
  if (typeof id !== 'string' || !id) {
    return NextResponse.json({ error: 'ID perusahaan tidak valid.' }, { status: 400 })
  }
  const payload: Record<string, boolean | string> = {}
  if (typeof active === 'boolean') payload.active = active
  if (role === 'owner' || role === 'user') payload.role = role
  if (!Object.keys(payload).length) {
    return NextResponse.json({ error: 'Tidak ada perubahan yang valid.' }, { status: 400 })
  }
  const { error } = await supabase.from('companies').update(payload).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

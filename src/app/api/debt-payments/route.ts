import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'
import { checkOwnerAccess } from '@/lib/check-owner-access'

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Data permintaan tidak valid.' }, { status: 400 })
  }

  const { debt_id, tanggal, nominal, catatan } = body
  const paymentAmount = Number(nominal)
  if (
    typeof debt_id !== 'string' ||
    !debt_id ||
    typeof tanggal !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggal) ||
    !Number.isFinite(paymentAmount) ||
    paymentAmount <= 0 ||
    (catatan !== undefined && typeof catatan !== 'string')
  ) {
    return NextResponse.json({ error: 'Nominal, tanggal, atau data cicilan tidak valid.' }, { status: 400 })
  }

  // Ambil company_id dari debt untuk cek role owner
  const supabase = createServerSupabase()
  const { data: debt, error: debtError } = await supabase
    .from('debts')
    .select('company_id, total, lunas, debt_payments(nominal)')
    .eq('id', debt_id)
    .single()
  if (debtError) return NextResponse.json({ error: 'Utang/piutang tidak ditemukan' }, { status: 404 })
  if (!debt) return NextResponse.json({ error: 'Utang/piutang tidak ditemukan' }, { status: 404 })

  const { isOwner, response: ownerError } = await checkOwnerAccess(debt.company_id)
  if (ownerError || isOwner) return ownerError || NextResponse.json({ error: 'Akses ditolak' }, { status: 403 })

  const debtTotal = Number(debt.total)
  const totalPaid = (debt.debt_payments as Array<{ nominal: number | string }>).reduce(
    (sum, payment) => sum + Number(payment.nominal),
    0,
  )
  const remaining = debtTotal - totalPaid
  if (!Number.isFinite(debtTotal) || debtTotal <= 0 || !Number.isFinite(totalPaid)) {
    return NextResponse.json({ error: 'Data total utang/piutang tidak valid.' }, { status: 500 })
  }
  if (debt.lunas || remaining <= 0 || paymentAmount > remaining) {
    return NextResponse.json({ error: 'Nominal cicilan melebihi sisa yang harus dibayar.' }, { status: 409 })
  }

  const { data: payment, error: payErr } = await supabase
    .from('debt_payments')
    .insert({ debt_id, tanggal, nominal: paymentAmount, catatan: catatan || '' })
    .select()
    .single()

  if (payErr) return NextResponse.json({ error: payErr.message }, { status: 500 })

  if (totalPaid + paymentAmount >= debtTotal) {
    const { error: updateError } = await supabase.from('debts').update({ lunas: true }).eq('id', debt_id)
    if (updateError) {
      return NextResponse.json(
        { error: 'Cicilan tercatat, tetapi status pelunasan gagal diperbarui. Muat ulang data.' },
        { status: 500 },
      )
    }
  }

  return NextResponse.json(payment)
}

'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { fmt } from '@/lib/utils'
import dynamic from 'next/dynamic'
import { parseTransactionMetadata } from '@/lib/transaction-meta'

const BarChart = dynamic(() => import('@/components/BarChart'), { ssr: false })

interface Txn { id: string; type: string; tanggal: string; ket: string; nominal: number; nota_num: string; catatan?: string }
interface DebtPayment { nominal: number }
interface Debt { id: string; type: 'utang' | 'piutang'; nama: string; total: number; jatuh_tempo: string | null; lunas: boolean; debt_payments?: DebtPayment[] }

export default function DashboardPage() {
  const router = useRouter()
  const [coName, setCoName] = useState('')
  const [coId, setCoId]     = useState('')
  const [txns, setTxns]     = useState<Txn[]>([])
  const [debts, setDebts]   = useState<Debt[]>([])
  const [loading, setLoading] = useState(true)
  const [isOwner, setIsOwner] = useState(false)
  const [monthlySalary, setMonthlySalary] = useState('')
  const [salaryMessage, setSalaryMessage] = useState('')

  useEffect(() => {
    const id   = localStorage.getItem('co_id')
    const name = localStorage.getItem('co_name')
    const role = localStorage.getItem('user_role') || 'user'
    if (!id) { router.push('/'); return }
    setCoId(id); setCoName(name || ''); setIsOwner(role === 'owner')
    setMonthlySalary(localStorage.getItem(`monthly_salary_${id}`) || '')
    Promise.all([
      fetch(`/api/transaksi?co_id=${id}`).then(r => r.json()),
      fetch(`/api/debts?co_id=${id}`).then(r => r.json()),
    ]).then(([t, d]) => {
      setTxns(Array.isArray(t) ? t : [])
      setDebts(Array.isArray(d) ? d : [])
      setLoading(false)
    })
  }, [router])

  const now = new Date()
  const mon = now.getMonth(), yr = now.getFullYear()
  const monthKey = `${yr}-${String(mon + 1).padStart(2, '0')}`
  let totalIn = 0, totalOut = 0
  txns.forEach(t => {
    if (t.tanggal.slice(0, 7) === monthKey) {
      t.type === 'masuk' ? (totalIn += Number(t.nominal)) : (totalOut += Number(t.nominal))
    }
  })
  const salary = Number(monthlySalary) || 0
  const daysInMonth = new Date(yr, mon + 1, 0).getDate()
  const dayOfMonth = now.getDate()
  const dailyBudget = salary / daysInMonth
  const idealSpendToDate = dailyBudget * dayOfMonth
  const spendingPercent = salary > 0 ? (totalOut / salary) * 100 : 0
  const elapsedPercent = (dayOfMonth / daysInMonth) * 100
  const earlyMonthOverspend = salary > 0 && dayOfMonth <= Math.floor(daysInMonth / 2) && totalOut > salary / 2
  const aboveDailyPace = salary > 0 && totalOut > idealSpendToDate
  const categorySpending = txns
    .filter(t => t.type === 'keluar' && t.tanggal.slice(0, 7) === monthKey)
    .reduce<Record<string, number>>((totals, transaction) => {
      const category = parseTransactionMetadata(transaction.catatan).category || 'Belum diklasifikasi'
      totals[category] = (totals[category] || 0) + Number(transaction.nominal)
      return totals
    }, {})
  const topCategories = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])
  const saldo = totalIn - totalOut
  const recent = txns.slice(0, 5)
  const debtBalance = (d: Debt) => d.total - (d.debt_payments || []).reduce((sum, payment) => sum + payment.nominal, 0)
  const activeDebts = debts
    .filter(d => !d.lunas && debtBalance(d) > 0)
    .sort((a, b) => {
      if (!a.jatuh_tempo) return 1
      if (!b.jatuh_tempo) return -1
      return new Date(a.jatuh_tempo).getTime() - new Date(b.jatuh_tempo).getTime()
    })
  const dueSoon = activeDebts.slice(0, 5)
  const totalUtang = activeDebts.filter(d => d.type === 'utang').reduce((sum, d) => sum + debtBalance(d), 0)
  const totalPiutang = activeDebts.filter(d => d.type === 'piutang').reduce((sum, d) => sum + debtBalance(d), 0)

  function saveMonthlySalary() {
    const value = Number(monthlySalary)
    if (!Number.isFinite(value) || value < 0) {
      setSalaryMessage('Masukkan gaji bulanan dengan nominal yang valid.')
      return
    }
    localStorage.setItem(`monthly_salary_${coId}`, String(value))
    setMonthlySalary(String(value))
    setSalaryMessage('Gaji bulanan tersimpan.')
  }

  function dueLabel(dueDate: string | null) {
    if (!dueDate) return 'Belum ada jatuh tempo'
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const due = new Date(`${dueDate}T00:00:00`)
    const days = Math.ceil((due.getTime() - today.getTime()) / 86400000)
    if (days < 0) return `Terlambat ${Math.abs(days)} hari`
    if (days === 0) return 'Jatuh tempo hari ini'
    if (days === 1) return 'Jatuh tempo besok'
    return `Jatuh tempo ${dueDate}`
  }

  function logout() {
    localStorage.removeItem('co_id')
    localStorage.removeItem('co_name')
    localStorage.removeItem('user_role')
    localStorage.removeItem('is_owner')
    router.push('/')
  }

  if (loading) return <div style={{ background: '#FFF8E1', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#854F0B' }}>Memuat data...</div>

  return (
    <div style={{ background: '#FFF8E1', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: '#FFC107', padding: '16px 20px 22px' }}>
        <p style={{ fontSize: 13, color: '#633806' }}>Selamat datang kembali,</p>
        <p style={{ fontSize: 18, fontWeight: 500, color: '#412402', marginTop: 2 }}>{coName}</p>
        <p style={{ fontSize: 12, color: '#854F0B', marginTop: 12 }}>Saldo kas saat ini</p>
        <p style={{ fontSize: 30, fontWeight: 500, color: '#412402' }}>{fmt(saldo)}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
          <div style={{ background: 'rgba(255,255,255,0.5)', borderRadius: 8, padding: '10px 12px' }}>
            <p style={{ fontSize: 11, color: '#854F0B' }}>Uang masuk bulan ini</p>
            <p style={{ fontSize: 14, fontWeight: 500, color: '#0F6E56', marginTop: 2 }}>+{fmt(totalIn)}</p>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.5)', borderRadius: 8, padding: '10px 12px' }}>
            <p style={{ fontSize: 11, color: '#854F0B' }}>Uang keluar bulan ini</p>
            <p style={{ fontSize: 14, fontWeight: 500, color: '#993C1D', marginTop: 2 }}>-{fmt(totalOut)}</p>
          </div>
        </div>
      </div>

      <div style={{ padding: 16 }}>
        <div className="card" style={{ marginBottom: 14 }}>
          <p style={{ fontSize: 14, fontWeight: 500, color: '#412402', marginBottom: 4 }}>Batas pengeluaran keluarga</p>
          <p style={{ fontSize: 12, color: '#854F0B', marginBottom: 10 }}>
            Atur gaji pokok bulanan untuk menghitung anggaran harian berdasarkan {daysInMonth} hari bulan ini. Pengaturan tersimpan di browser ini.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              aria-label="Gaji pokok bulanan"
              type="number"
              min="0"
              value={monthlySalary}
              onChange={event => { setMonthlySalary(event.target.value); setSalaryMessage('') }}
              placeholder="Gaji pokok bulanan (Rp)"
            />
            <button onClick={saveMonthlySalary} style={{ background: '#412402', color: '#FFC107', border: 0, borderRadius: 8, padding: '8px 14px', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}>Simpan</button>
          </div>
          {salaryMessage && <p role="status" style={{ fontSize: 11, color: '#854F0B', marginTop: 6 }}>{salaryMessage}</p>}
          {salary > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11, color: '#633806' }}>
                <span>Pengeluaran {fmt(totalOut)} ({spendingPercent.toFixed(1)}% gaji)</span>
                <span>Waktu bulan {elapsedPercent.toFixed(1)}%</span>
              </div>
              <div style={{ height: 8, background: '#FFF3CD', borderRadius: 99, overflow: 'hidden', marginTop: 6 }}>
                <div style={{ width: `${Math.min(spendingPercent, 100)}%`, height: '100%', background: earlyMonthOverspend || aboveDailyPace ? '#D85A30' : '#1D9E75', transition: 'width 0.2s' }} />
              </div>
              <p style={{ fontSize: 11, color: '#854F0B', marginTop: 6 }}>
                Anggaran ideal sampai hari ke-{dayOfMonth}: {fmt(idealSpendToDate)} (±{fmt(dailyBudget)} per hari).
              </p>
              {earlyMonthOverspend ? (
                <p role="alert" style={{ background: '#FAECE7', color: '#993C1D', padding: '10px 12px', borderRadius: 8, fontSize: 12, fontWeight: 500, marginTop: 8 }}>
                  Pengeluaran sudah mencapai {spendingPercent.toFixed(1)}% dari gaji sebelum pertengahan bulan. Yuk, lebih berhemat untuk menjaga kebutuhan sampai akhir bulan.
                </p>
              ) : aboveDailyPace ? (
                <p role="status" style={{ background: '#FFF3CD', color: '#854F0B', padding: '9px 12px', borderRadius: 8, fontSize: 12, marginTop: 8 }}>
                  Pengeluaran lebih cepat daripada anggaran harian bulan ini. Pertimbangkan untuk mengurangi pengeluaran berikutnya.
                </p>
              ) : null}
            </div>
          )}
        </div>

        <div className="card" style={{ marginBottom: 14 }}>
          <p style={{ fontSize: 14, fontWeight: 500, color: '#412402', marginBottom: 8 }}>Pengeluaran berdasarkan klasifikasi</p>
          {topCategories.length === 0 ? (
            <p style={{ fontSize: 12, color: '#854F0B' }}>Belum ada pengeluaran bulan ini.</p>
          ) : topCategories.map(([category, amount]) => (
            <div key={category} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderTop: '0.5px solid #FFF3CD', fontSize: 12 }}>
              <span style={{ color: '#633806' }}>{category}</span>
              <strong style={{ color: '#993C1D', whiteSpace: 'nowrap' }}>{fmt(amount)}</strong>
            </div>
          ))}
        </div>

        {/* Grafik 6 bulan */}
        <div className="card" style={{ marginBottom: 14, padding: '11px 13px' }}>
          <p style={{ fontSize: 12, fontWeight: 500, color: '#412402', marginBottom: 7 }}>Keuangan 6 bulan terakhir</p>
          <div style={{ height: 145 }}>
            <BarChart txns={txns} />
          </div>
        </div>

        {/* Utang dan piutang yang perlu diperhatikan */}
        <div className="card" style={{ marginBottom: 14, padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <p style={{ fontSize: 13, fontWeight: 500, color: '#412402' }}>Utang & Piutang</p>
            <span style={{ fontSize: 12, color: '#854F0B', cursor: 'pointer' }} onClick={() => router.push('/utang')}>Lihat semua</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
            <div style={{ background: '#FAECE7', borderRadius: 8, padding: '9px 10px' }}>
              <p style={{ fontSize: 11, color: '#993C1D' }}>Utang aktif</p>
              <p style={{ fontSize: 14, fontWeight: 500, color: '#993C1D', marginTop: 2 }}>{fmt(totalUtang)}</p>
            </div>
            <div style={{ background: '#E1F5EE', borderRadius: 8, padding: '9px 10px' }}>
              <p style={{ fontSize: 11, color: '#0F6E56' }}>Piutang aktif</p>
              <p style={{ fontSize: 14, fontWeight: 500, color: '#0F6E56', marginTop: 2 }}>{fmt(totalPiutang)}</p>
            </div>
          </div>
          {dueSoon.length === 0 ? (
            <p style={{ padding: '8px 0 2px', textAlign: 'center', fontSize: 12, color: '#854F0B' }}>Belum ada utang atau piutang aktif</p>
          ) : dueSoon.map(d => {
            const isUtang = d.type === 'utang'
            const overdue = d.jatuh_tempo && new Date(`${d.jatuh_tempo}T00:00:00`) < new Date(new Date().toDateString())
            return (
              <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 0', borderTop: '0.5px solid #FFF3CD', cursor: 'pointer' }} onClick={() => router.push(`/${isUtang ? 'utang' : 'piutang'}/${d.id}`)}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: isUtang ? '#D85A30' : '#1D9E75', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: '#412402', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.nama}</p>
                  <p style={{ fontSize: 11, color: overdue ? '#A32D2D' : '#854F0B', marginTop: 2 }}>{dueLabel(d.jatuh_tempo)}</p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: isUtang ? '#993C1D' : '#0F6E56' }}>{fmt(debtBalance(d))}</p>
                  <p style={{ fontSize: 10, color: isUtang ? '#993C1D' : '#0F6E56', marginTop: 2 }}>{isUtang ? 'Utang' : 'Piutang'}</p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Menu utama */}
        {isOwner && (
          <div style={{ background: '#FFF3CD', border: '0.5px solid #FAC775', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 13, color: '#854F0B' }}>
            Mode owner: akun ini hanya dapat melihat data, tidak dapat mengubah atau menambah transaksi.
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          {[
            { label: 'Pemasukan', desc: 'Catat uang masuk keluarga', bg: '#E1F5EE', icon: '↑', href: '/masuk', editable: true },
            { label: 'Pengeluaran keluarga', desc: 'Catat keperluan dan klasifikasi', bg: '#FAECE7', icon: '↓', href: '/keluar', editable: true },
            { label: 'Riwayat & nota', desc: 'Lihat & download PDF', bg: '#E6F1FB', icon: '◻', href: '/riwayat', editable: false },
            { label: 'Rekap bulanan', desc: 'Laporan & download', bg: '#EAF3DE', icon: '▤', href: '/rekap', editable: false },
            { label: 'Utang & Piutang', desc: 'Catat & cicil utang piutang', bg: '#F0E6FB', icon: '⇄', href: '/utang', editable: true },
          ]
            .filter(m => !isOwner || !m.editable)
            .map(m => (
              <div key={m.href} className="card" style={{ cursor: 'pointer', padding: 14 }} onClick={() => router.push(m.href)}>
                <div style={{ width: 32, height: 32, background: m.bg, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8, fontSize: 14 }}>
                  {m.icon}
                </div>
                <p style={{ fontSize: 13, fontWeight: 500, color: '#412402' }}>
                  {m.label}
                </p>
                <p style={{ fontSize: 11, color: '#854F0B', marginTop: 2 }}>{m.desc}</p>
              </div>
            ))}
        </div>

        {/* Transaksi terakhir */}
        <div style={{ background: '#fff', borderRadius: 12, border: '0.5px solid #FAC775', overflow: 'hidden', marginBottom: 14 }}>
          <div style={{ padding: '9px 12px', borderBottom: '0.5px solid #FFF3CD', display: 'flex', justifyContent: 'space-between' }}>
            <p style={{ fontSize: 12, fontWeight: 500, color: '#412402' }}>Transaksi terakhir</p>
            <span style={{ fontSize: 11, color: '#854F0B', cursor: 'pointer' }} onClick={() => router.push('/riwayat')}>Lihat semua</span>
          </div>
          {recent.length === 0 ? (
            <p style={{ padding: 16, textAlign: 'center', fontSize: 13, color: '#854F0B' }}>Belum ada transaksi</p>
          ) : recent.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', borderBottom: '0.5px solid #FFF3CD', cursor: 'pointer' }} onClick={() => router.push('/riwayat')}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: t.type === 'masuk' ? '#1D9E75' : '#D85A30', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 12, fontWeight: 500, color: '#412402', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {t.ket}
                </p>
                <p style={{ fontSize: 10, color: '#854F0B' }}>
                  {t.tanggal}
                  {(() => {
                    const metadata = parseTransactionMetadata(t.catatan)
                    const details = [
                      metadata.enteredBy || (t.type === 'keluar' ? 'Pencatat belum diisi' : ''),
                      t.type === 'keluar' ? metadata.category || 'Belum diklasifikasi' : '',
                    ].filter(Boolean)
                    return details.length ? ` · ${details.join(' · ')}` : ''
                  })()}
                </p>
              </div>
              <p style={{ fontSize: 12, fontWeight: 500, color: t.type === 'masuk' ? '#0F6E56' : '#993C1D', whiteSpace: 'nowrap' }}>
                {t.type === 'masuk' ? '+' : '-'}{fmt(t.nominal)}
              </p>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <button style={{ background: '#412402', color: '#FFC107', border: 'none', padding: '8px 18px', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500 }} onClick={logout}>Keluar</button>
        </div>
      </div>
    </div>
  )
}

'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  async function doLogin() {
    setErr(''); setLoading(true)
    const res = await fetch('/api/auth/user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), pin: pin.trim() }),
    })
    const data = await res.json()

    if (!res.ok || !data.ok) {
      setErr(data.message || 'Email atau PIN tidak sesuai.')
      setLoading(false)
      return
    }

    const user = data.user
    // Simpan sesi perusahaan ke localStorage
    localStorage.setItem('co_id', user.id)
    localStorage.setItem('co_name', user.name)
    localStorage.setItem('user_role', user.role || 'user')
    localStorage.setItem('is_owner', String(user.role === 'owner'))
    router.push('/dashboard')
    setLoading(false)
  }

  return (
    <div style={{ background: '#FFF8E1', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div className="card" style={{ maxWidth: 380, width: '100%' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ width: 56, height: 56, background: '#FFC107', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontSize: 26, color: '#412402', fontWeight: 500 }}>✦</div>
          <h2 style={{ fontSize: 20, fontWeight: 500, color: '#412402' }}>KeuanganKu</h2>
          <p style={{ fontSize: 13, color: '#854F0B', marginTop: 2 }}>Catatan keuangan keluarga</p>
        </div>

        <div style={{ display: 'inline-block', fontSize: 11, padding: '3px 10px', borderRadius: 99, background: '#FAEEDA', color: '#633806', marginBottom: 16, fontWeight: 500 }}>Login sebagai pengguna</div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 13, color: '#633806', marginBottom: 4, fontWeight: 500 }}>Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@usaha.com" onKeyDown={e => e.key === 'Enter' && doLogin()} />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontSize: 13, color: '#633806', marginBottom: 4, fontWeight: 500 }}>PIN (6 digit)</label>
          <input type="password" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} placeholder="••••••" onKeyDown={e => e.key === 'Enter' && doLogin()} />
        </div>
        {err && <p style={{ fontSize: 12, color: '#A32D2D', marginBottom: 8 }}>{err}</p>}
        <button className="btn-yellow" onClick={doLogin} disabled={loading}>
          {loading ? 'Memuat...' : 'Masuk'}
        </button>
      </div>
    </div>
  )
}

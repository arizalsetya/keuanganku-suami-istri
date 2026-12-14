export const EXPENSE_CATEGORIES = [
  'Pengeluaran harian',
  'Belanja bulanan',
  'Kebutuhan pokok',
  'Pengeluaran tak terduga',
] as const

export const TRANSACTION_INPUTTERS = ['Rizal', 'Nanda'] as const

export interface TransactionItem {
  nama: string
  qty: number
  satuan: string
  harga: number
  subtotal: number
}

export interface TransactionMetadata {
  category: string
  enteredBy: string
  note: string
  items: TransactionItem[]
}

const emptyMetadata = (note = ''): TransactionMetadata => ({
  category: '',
  enteredBy: '',
  note,
  items: [],
})

export function parseTransactionMetadata(value: string | null | undefined): TransactionMetadata {
  if (!value) return emptyMetadata()

  try {
    const parsed: unknown = JSON.parse(value)
    if (Array.isArray(parsed)) {
      return { ...emptyMetadata(), items: parsed.map(parseItem).filter((item): item is TransactionItem => item !== null) }
    }
    if (!parsed || typeof parsed !== 'object') return emptyMetadata(value)

    const data = parsed as Record<string, unknown>
    const items = Array.isArray(data.items)
      ? data.items.map(parseItem).filter((item): item is TransactionItem => item !== null)
      : []
    return {
      category: typeof data.category === 'string' ? data.category : '',
      enteredBy: typeof data.entered_by === 'string' ? data.entered_by : '',
      note: typeof data.note === 'string' ? data.note : '',
      items,
    }
  } catch {
    return emptyMetadata(value)
  }
}

function parseItem(value: unknown): TransactionItem | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  const qty = Number(item.qty || 0)
  const harga = Number(item.harga || 0)
  if (typeof item.nama !== 'string' || !Number.isFinite(qty) || !Number.isFinite(harga)) return null

  return {
    nama: item.nama || '-',
    qty,
    satuan: typeof item.satuan === 'string' ? item.satuan : '',
    harga,
    subtotal: Number.isFinite(Number(item.subtotal)) ? Number(item.subtotal) : qty * harga,
  }
}

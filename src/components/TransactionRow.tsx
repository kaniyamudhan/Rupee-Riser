import {SymbolIcon} from '../components/Symbol'
import { useEffect, useState } from 'react'
import { usePhoto } from '../data/useLive'
import type { Account, Category, Txn } from '../types'
import { formatMoney } from '../lib/money'

export function ReceiptImage({ photoId }: { photoId?: string }) {
  const blob = usePhoto(photoId)
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) {
      setUrl(undefined)
      return
    }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  if (!url) return null
  return <img className="thumb" src={url} alt="Receipt" />
}

export function TransactionRow({
  txn,
  category,
  account,
  currency,
  locale,
  onClick
}: {
  txn: Txn
  category?: Category
  account?: Account
  currency: string
  locale: string
  onClick?: () => void
}) {
  const isTransfer = txn.type === 'transfer'
  const icon = isTransfer ? 'ArrowLeftRight' : category?.icon ?? (txn.type === 'income' ? 'Banknote' : 'Package')
  const title = isTransfer
    ? 'Transfer'
    : category?.name ?? (txn.type === 'income' ? 'Income' : 'Expense')
  const sub = [txn.merchant,account?.name,txn.paymentMethod,txn.note].filter(Boolean).join(' · ')
  const sign = txn.type === 'expense' ? '-' : txn.type === 'income' ? '+' : ''
  const cls = txn.type === 'expense' ? 'expense' : txn.type === 'income' ? 'income' : 'dim'

  return (
    <button className="txn-row" onClick={onClick}>
      <span className="txn-icon" style={{ background: category?.color ? `${category.color}22` : undefined }}>
        <SymbolIcon name={icon}/>
      </span>
      <span className="txn-info">
        <span className="txn-title">{title}</span>
        <span className="txn-meta">{sub || '—'}</span>
      </span>
      <span className={`txn-amount ${cls}`}>
        {sign}
        {formatMoney(txn.amount, currency, locale)}
      </span>
    </button>
  )
}

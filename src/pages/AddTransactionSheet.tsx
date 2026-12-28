import {useAppSettings} from '../theme'
import {formatMoney} from '../lib/money'
import {PreviewZoom} from '../components/PreviewZoom'
import {FilePicker} from '../components/FilePicker'
import {usePaymentAccounts} from '../components/PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import {amountValue} from '../lib/amount'
import {confirmAction} from '../lib/dialog'
import { useEffect, useMemo, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { ReceiptImage } from '../components/TransactionRow'
import { addTransaction, deleteTransaction, updateTransaction } from '../data/mutations'
import { useAccounts, useCategories,useTransactions } from '../data/useLive'
import { todayISO } from '../lib/date'
import type { Category, Txn, TxType } from '../types'
import { useToast } from '../components/toast'

interface Props {
  onVoice:()=>void
  onClose: () => void
  editTxn?: Txn | null
  defaultType?: TxType
  initialDate?: string
}

export function AddTransactionSheet({ onVoice,onClose, editTxn, defaultType = 'expense', initialDate }: Props) {
  const active = usePaymentAccounts()
  const allAccounts=useAccounts()
  const accounts=[...active,...allAccounts.filter(a=>a.archived&&(a.id===editTxn?.accountId||a.id===editTxn?.toAccountId))]
  const categories = useCategories()
  const history=useTransactions()
  const recent=useMemo(()=>history.filter(t=>!t.archived&&accounts.some(a=>a.id===t.accountId)).sort((a,b)=>Number(!!b.favourite)-Number(!!a.favourite)||b.createdAt-a.createdAt).slice(0,8),[accounts,history])
  const [favourite,star]=useState(!!editTxn?.favourite)
  const {settings:{currency,locale}}=useAppSettings()
  const money=(n:number)=>formatMoney(n,currency,locale)
  const toast = useToast()

  const [type, setType] = useState<TxType>(editTxn?.type ?? defaultType)
  const [amount, setAmount] = useState(editTxn ? String(editTxn.amount) : '')
  const [accountId, setAccountId] = useState(editTxn?.accountId ?? '')
  const [toAccountId, setToAccountId] = useState(editTxn?.toAccountId ?? '')
  const [categoryId, setCategoryId] = useState(editTxn?.categoryId ?? '')
  const [date, setDate] = useState(editTxn?.date ?? initialDate ?? todayISO())
  const [note, setNote] = useState(editTxn?.note ?? '')
  const [tags, setTags] = useState((editTxn?.tags ?? []).join(', '))
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [existingPhotoId] = useState(editTxn?.photoId)
  const [saving, setSaving] = useState(false)
  const [showMoreOptions, setShowMoreOptions] = useState(Boolean(editTxn?.photoId || editTxn?.tags?.length))

  useEffect(() => {
    if (!editTxn && !accountId && accounts[0]) setAccountId(accounts[0].id)
  }, [accounts, accountId])

  useEffect(() => {
    if (type !== 'transfer' && !categoryId) {
      const first = categories.find((c) => c.kind === type)
      if (first) setCategoryId(first.id)
    }
  }, [type, categoryId, categories])

  useEffect(() => {
    if (!photoBlob) {
      setPhotoPreview(null)
      return
    }
    const u = URL.createObjectURL(photoBlob)
    setPhotoPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [photoBlob])

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.kind === type).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [categories, type]
  )

  const [merchant,setMerchant]=useState(editTxn?.merchant||'')
  const [paymentMethod,setPayment]=useState(editTxn?.paymentMethod||'')
  const [time,setTime]=useState(editTxn?.time||'')
  const amountNum = amountValue(amount)
  const canSave =
    Number.isFinite(amountNum) &&
    amountNum > 0 &&
    !!accountId &&
    (type === 'transfer' ? !!toAccountId && toAccountId !== accountId : !!categoryId)

  function addQuickAmount(val: number) {
    const cur = amountValue(amount) || 0
    setAmount(String(cur + val))
  }

  async function handleSave() {
    if (!canSave || saving) return
    setSaving(true)
    try {
      const payload = {
        type,
        amount: amountNum,merchant,paymentMethod,time,favourite,
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : undefined,
        categoryId: type === 'transfer' ? undefined : categoryId,
        date,
        note: note.trim() || undefined,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      }
      if (editTxn) {
        await updateTransaction(editTxn.id,payload,photoBlob||undefined)
        toast.show('Transaction updated')
      } else {
        await addTransaction({ ...payload, photoBlobs: photoBlob ? [photoBlob] : undefined })
        toast.show(` Added ${money(amountNum)} transaction!`)
      }
      onClose()
    } catch {toast.show("Could not save. Check the amount and accounts.")} finally {
      setSaving(false)
    }
  }

  return (
    <Sheet title={editTxn ? 'Edit Transaction' : 'Record Transaction'} onClose={onClose}>
      {!editTxn&&<details><summary>Recent, favourites and voice</summary>
        <button className="btn" onClick={onVoice}>Start voice or text entry</button>
        {recent.map(t=><button className="btn" key={t.id} onClick={()=>{
          setAmount(String(t.amount));setType(t.type);setAccountId(t.accountId);setToAccountId(t.toAccountId||'')
          setCategoryId(t.categoryId||'');setNote(t.note||'');setMerchant(t.merchant||'');setPayment(t.paymentMethod||'')
          setShowMoreOptions(true)
        }}>{t.favourite&&<SymbolIcon name="Star"/>}{t.merchant||t.note||t.type} {money(t.amount)}</button>)}
      </details>}
      {/* Type Toggle Tabs */}
      <div className="seg" style={{ marginBottom: 14 }}>
        {(['expense', 'income', 'transfer'] as TxType[]).map((t) => (
          <button
            key={t}
            type="button"
            className={`${type === t ? 'active' : ''} ${t}`}
            onClick={() => {
              if(t==='transfer')setShowMoreOptions(true)
              setType(t)
              setCategoryId('')
            }}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <SymbolIcon name={t==='expense'?'Wallet':t==='income'?'Banknote':'ArrowLeftRight'}/>
            <span>{t === 'expense' ? 'Expense' : t === 'income' ? 'Income' : 'Transfer'}</span>
          </button>
        ))}
      </div>

      {/* Amount Input with Currency Symbol */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          background: 'var(--bg-card-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '10px 14px',
          marginBottom: 10,
          border: '1.5px solid var(--border)'
        }}
      >
        <span style={{ fontSize: 30, fontWeight: 800, color: 'var(--primary-purple)' }}>{currency}</span>
        <input
          className="input"
          inputMode="decimal"
          placeholder="0"
          value={amount}
          autoFocus
          style={{
            fontSize: 36,
            fontWeight: 800,
            textAlign: 'center',
            border: 'none',
            background: 'transparent',
            width: '100%',
            padding: 0,
            boxShadow: 'none'
          }}
          onChange={(e) => setAmount(e.target.value.replace(/\s/g,''))}
        />
      </div>

      <details><summary>Calculator · {Number.isFinite(amountNum)?money(amountNum):amount?'Check expression':'Enter amount'}</summary>
        <div className="keypad">{'789/456*123-0.%+'.split('').map(k=><button key={k} className="btn" onClick={()=>setAmount(amount+k)}>{k}</button>)}
        <button className="btn" onClick={()=>setAmount('')}>C</button><button className="btn" onClick={()=>setAmount(amount.slice(0,-1))}>⌫</button>
        <button className="btn btn-primary" style={{gridColumn:'span 2'}} disabled={!Number.isFinite(amountNum)} onClick={()=>setAmount(String(amountNum))}>= Use amount</button></div>
      </details>
      <details><summary>Merchant, payment and time</summary>
        <label><input type="checkbox" checked={favourite} onChange={e=>star(e.target.checked)}/> Favourite template</label>
        <input className="input" placeholder="Merchant"  value={merchant} onChange={e=>setMerchant(e.target.value)}/>
        <input className="input" placeholder="Payment method" value={paymentMethod} onChange={e=>setPayment(e.target.value)}/>
        <input className="input" aria-label="Transaction time" type="time" value={time} onChange={e=>setTime(e.target.value)}/>
      </details>
      <div className="preset-amounts">
        {[50, 100, 200, 500, 1000, 2000].map((v) => (
          <button
            key={v}
            type="button"
            className="chip"
            style={{ padding: '5px 9px', fontSize: 12, fontWeight: 700 }}
            onClick={() => addQuickAmount(v)}
          >
            +{money(v)}
          </button>
        ))}
      </div>

            {/* Account Selector */}
            <div style={{ marginBottom: 12 }}>
              <label className="label">{type === 'transfer' ? 'From Account' : type==='income'?'Receive into':'Paid via'}</label>
              <select aria-label="Payment account" className="input" style={{ width: '100%' }} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}{a.archived?' · Archived':a.id===active[0]?.id?' · Primary':''}
                  </option>
                ))}
              </select>
            </div>

      {/* Category Selection (Clean Responsive Grid without nested scroll traps) */}
      {type !== 'transfer' && (
        <div style={{ marginBottom: 14 }}>
          <label className="label" style={{ marginBottom: 6 }}>Category</label>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
              gap: 6
            }}
          >
            {visibleCategories.map((c) => (
              <CategoryChip
                key={c.id}
                category={c}
                selected={categoryId === c.id}
                onClick={() => setCategoryId(c.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Date & Note in a Compact Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, marginBottom: 12 }}>
        <div>
          <label className="label" style={{ fontSize: 11 }}>Date</label>
          <input
            type="date"
            className="input"
            style={{ width: '100%', padding: '8px', fontSize: 13 }}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div>
          <label className="label" style={{ fontSize: 11 }}>Note (Optional)</label>
          <input
            className="input"
            style={{ width: '100%', padding: '8px', fontSize: 13 }}
            placeholder="e.g. Lunch, UPI, tea"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      {/* Toggle More Details (Account, Transfer, Tags, Receipt Photo) */}
      <div style={{ marginBottom: 14 }}>
        <button
          type="button"
          className="link-btn"
          style={{ fontSize: 12, fontWeight: 700, padding: '4px 0' }}
          onClick={() => setShowMoreOptions((v) => !v)}
        >
          {showMoreOptions ? '▴ Hide extra options' : '▾ More options (Tags, Receipt)'}
        </button>

        {showMoreOptions && (
          <div
            style={{
              marginTop: 10,
              padding: 12,
              background: 'var(--bg-card-subtle)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)'
            }}
          >
            {/* Transfer Destination Account */}
            {type === 'transfer' && (
              <div style={{ marginBottom: 12 }}>
                <label className="label">To Account</label>
                <select className="input" style={{ width: '100%' }} value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
                  <option value="">Select destination account…</option>
                  {accounts
                    .filter((a) => a.id !== accountId)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.type})
                      </option>
                    ))}
                </select>
              </div>
            )}

            {/* Tags */}
            <div style={{ marginBottom: 12 }}>
              <label className="label">Tags (comma separated)</label>
              <input
                className="input"
                style={{ width: '100%' }}
                placeholder="e.g. work, weekend, zomato"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>

            {/* Receipt Photo */}
            <div>
              <label className="label">Receipt / Bill Photo</label>
              <FilePicker title="Choose receipt photo"
                accept="image/*"
                capture="environment"
                onChange={(e) => setPhotoBlob(e.target.files?.[0] ?? null)}
              />
              {photoPreview ? (
                <PreviewZoom><img
                  src={photoPreview}
                  alt="Receipt preview"
                  style={{ width: 80, height: 80, borderRadius: 'var(--radius-sm)', objectFit: 'cover', marginTop: 8 }}
                /></PreviewZoom>
              ) : (
                existingPhotoId && <PreviewZoom><ReceiptImage photoId={existingPhotoId} /></PreviewZoom>
              )}
            </div>
          </div>
        )}
      </div>

      {editTxn&&<button className="btn" onClick={async()=>{
        if(!editTxn.archived&&!await confirmAction('Archive this entry? It remains in balances and reports.'))return
        await updateTransaction(editTxn.id,{archived:!editTxn.archived});onClose()
      }}>{editTxn.archived?'Unarchive':'Archive'}</button>}
      <div className="row" style={{ gap: 10, marginTop: 10 }}>
        {editTxn && (
          <button
            type="button"
            className="btn btn-outline"
            style={{ color: 'var(--error-red)', borderColor: 'var(--border)' }}
            onClick={async () => {
              if (await confirmAction('Delete this transaction?')) {
                await deleteTransaction(editTxn.id)
                toast.show('Transaction deleted')
                onClose()
              }
            }}
          >
            Delete
          </button>
        )}
        <button type="button" className="btn btn-outline grow" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary grow"
          disabled={!canSave || saving}
          onClick={handleSave}
          style={{ fontWeight: 800 }}
        >
          {saving ? 'Saving…' : editTxn ? 'Update Transaction' : 'Save Transaction'}
        </button>
      </div>
    </Sheet>
  )
}

function CategoryChip({
  category,
  selected,
  onClick
}: {
  category: Category
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      aria-pressed={selected} className={`chip category-pick ${selected ? 'selected' : ''}`}
      onClick={onClick}
      type="button"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '7px 8px',
        borderRadius: 'var(--radius-md)',
        background: selected ? 'var(--primary-soft)' : 'var(--bg-card-subtle)',
        border: selected ? '2px solid var(--primary-purple)' : '1px solid var(--border)',
        color: selected ? 'var(--primary-purple)' : 'var(--text-primary)',
        fontWeight: selected ? 800 : 600,
        fontSize: 12,
        justifyContent: 'flex-start'
      }}
    >
      <span style={{ fontSize: 16 }}><SymbolIcon name={category.icon}/></span>
      <span style={{ whiteSpace:'normal',overflowWrap:'anywhere',textAlign:'left' }}>
        {category.name}
      </span>
    </button>
  )
}

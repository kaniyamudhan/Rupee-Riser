import {occurrences} from '../lib/occurrences'
import {todayISO,shiftMonth,monthLabel} from '../lib/date'
import {useTransactions} from '../data/useLive'
import {updateRecurringBill} from '../data/mutations'
import type {RecurringBill} from '../types'
import {usePaymentAccounts} from '../components/PrimaryAccount'
import {SymbolIcon} from '../components/Symbol'
import {confirmAction} from '../lib/dialog'
import { useState } from 'react'
import { useCategories, useRecurringBills } from '../data/useLive'
import { addRecurringBill, deleteRecurringBill, markBillPaid } from '../data/mutations'
import { formatMoney } from '../lib/money'
import { currentMonthKey } from '../lib/date'
import { useToast } from '../components/toast'
import { Sheet } from '../components/Sheet'

interface Props {
  currency: string
  locale: string
}

export function RecurringBillsPage({ currency, locale }: Props) {
  const bills = useRecurringBills()
  const categories = useCategories()
  const accounts = usePaymentAccounts()
  const toast = useToast()
  const [month,select]=useState(currentMonthKey)
  const [edit,open]=useState<RecurringBill|null>()
  const rows=occurrences(bills,month)
  const [pay,choose]=useState<typeof rows[number]>()
  const [accountId,account]=useState('')
  const [link,setLink]=useState('')
  const tx=useTransactions()
  const money=(n:number)=>formatMoney(n,currency,locale)
  const total=rows.reduce((a,b)=>a+(b.payments?.[b.key]?.amount??b.amount),0)
  const pending=rows.filter(b=>!b.paid)
  const left=pending.reduce((a,b)=>a+b.amount,0)
  const today=todayISO()
  const matches=tx.filter(t=>t.type==='expense'&&t.accountId===accountId&&t.amount===pay?.amount&&!t.id.startsWith('bill_')&&!bills.some(b=>Object.values(b.payments||{}).some(p=>p.txn===t.id)))
  return <div className="page bills">
   <div className="section-head"><button className="btn" aria-label="Previous month" onClick={()=>select(shiftMonth(month,-1))}>‹</button><strong>{monthLabel(month,locale)}</strong><button className="btn" aria-label="Next month" onClick={()=>select(shiftMonth(month,1))}>›</button></div>
   <section className="bill-summary">{rows.length-pending.length} of {rows.length} paid · {money(total)} scheduled<h2>{money(left)} outstanding</h2>
    <progress max={total||1} value={total-left}/><div>{pending.length?'Next due · '+pending[0].date:'No payments pending'}</div></section>
   <div className="section-head"><h2>Recurring bills</h2><button className="btn btn-primary" onClick={()=>open(null)}>+ Add Bill</button></div>
   {!rows.length&&<p className="dim">Add rent, electricity or a loan payment to track its due date.</p>}
   {rows.map(b=>{
    const [status,color]=b.paid?['Paid','#128460']:b.date<today?['Overdue','#ce3448']:b.date===today?['Due today','#df6316']:['Upcoming','#c18b14']
    return <article className="card" key={b.id+b.key} style={{borderLeft:'4px solid '+color,overflowWrap:'anywhere'}}>
     <div className="row between"><strong>{b.title}</strong><b>{money(b.payments?.[b.key]?.amount??b.amount)}</b></div>
     <p>{b.date} · {b.frequency} · {categories.find(c=>c.id===b.categoryId)?.name} · {accounts.find(a=>a.id===(b.payments?.[b.key]?.accountId||b.accountId))?.name}</p>
     <div className="zoom-tools bill-actions" style={{alignItems:"center"}}><b className={b.paid?'settled':''}>{status}</b>
     {!b.paid&&<button className="btn btn-primary" onClick={()=>{choose(b);account(b.accountId);setLink('')}}>Mark paid</button>}
     <button className="btn" onClick={()=>open(b)} aria-label="Edit bill"><SymbolIcon name="Pencil"/></button>
     <button className="btn" aria-label="Delete bill" onClick={async()=>{if(await confirmAction('Delete '+b.title+' and its schedule? Expenses remain.'))await deleteRecurringBill(b.id)}}><SymbolIcon name="Trash2"/></button></div>
    </article>
   })}
   <details><summary>All schedules · Payment history</summary>{bills.map(b=><div key={b.id}><button className="btn" onClick={()=>open(b)}>{b.title}</button>{Array.from(new Set([...Object.keys(b.payments||{}),b.lastPaidMonth])).filter(Boolean).sort().join(' · ')}</div>)}</details>
   {pay&&<Sheet title={'Pay '+pay.title+' · '+money(pay.amount)} onClose={()=>choose(undefined)}>
    <label>Account<select className="input" value={accountId} onChange={e=>{account(e.target.value);setLink('')}}>{!accounts.some(a=>a.id===accountId)&&<option value={accountId} disabled>Choose account</option>}{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
    <label>Ledger<select className="input" value={link} onChange={e=>setLink(e.target.value)}><option value="">Mark only · no expense</option>
    {matches.map(t=><option key={t.id} value={t.id}>Link {t.date} · {t.merchant||t.note||money(t.amount)}</option>)}
    <option value="new">Create new expense</option></select></label>
    <button className="btn btn-primary" onClick={async()=>{
     if(link==='new'&&matches.some(t=>t.date.startsWith(month))&&!await confirmAction('Similar expense found. Record a separate payment?'))return
     try{await markBillPaid(pay.id,pay.key,{accountId,link});choose(undefined);toast.show('Payment settled!')}catch{toast.show('Check account and payment link')}
    }}>Confirm payment</button></Sheet>}
   {edit!==undefined&&<AddBillSheet bill={edit} categories={categories.filter(c=>c.kind==='expense')} accounts={accounts} onClose={()=>open(undefined)} onAdd={async input=>{
    if(edit)await updateRecurringBill(edit.id,input)
    else await addRecurringBill(input)
    open(undefined)
   }}/>}
  </div>
}

function AddBillSheet({bill,
  categories,
  accounts,
  onClose,
  onAdd
}: {
  bill:RecurringBill|null
  categories: any[]
  accounts: any[]
  onClose: () => void
  onAdd: (input: {
    title: string
    amount: number
    categoryId: string
    accountId: string
    dueDay: number
    frequency: RecurringBill['frequency'];anchor:string;intervalDays:number
  }) => Promise<void>
}) {
  const [title, setTitle] = useState(bill?.title||'')
  const [amount, setAmount] = useState(bill?String(bill.amount):'')
  const [categoryId, setCategoryId] = useState(bill?.categoryId||categories[0]?.id || '__other__')
  const [accountId, setAccountId] = useState(bill?.accountId||accounts[0]?.id || '')
  const [dueDay, setDueDay] = useState(bill?String(bill.dueDay):'5')

  const [frequency,freq]=useState<RecurringBill['frequency']>(bill?.frequency||'monthly')
  const [anchor,start]=useState(bill?.anchor||(bill?new Date(bill.createdAt).toLocaleDateString('sv-SE'):todayISO()))
  const [intervalDays,interval]=useState(bill?.intervalDays||14)
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(amount.replace(',', '.'))
    if (!title.trim() || !Number.isFinite(n) || n <= 0 || !accountId) return

    await onAdd({
      title: title.trim(),
      amount: n,
      categoryId,
      accountId,
      dueDay: Math.min(31, Math.max(1, Number(dueDay))),
      frequency,anchor,intervalDays
    })
  }

  return (
    <Sheet title={bill?"Edit bill":"New Recurring Bill"} onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <label>Repeat<select value={frequency} onChange={e=>freq(e.target.value as typeof frequency)}>{['monthly','weekly','quarterly','yearly','custom'].map(f=><option key={f}>{f}</option>)}</select></label>
        <label>Start date<input type="date" required value={anchor} onChange={e=>start(e.target.value)}/></label>
        {frequency==='custom'&&<label>Every (days)<input required type="number" min="1" value={intervalDays} onChange={e=>interval(+e.target.value)}/></label>}
        <div>
          <label className="label">Bill Title</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Electricity Bill, WiFi, Rent, Netflix"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label className="label">Amount</label>
          <input
            className="input"
            type="number"
            style={{ width: '100%', fontSize: 20, fontWeight: 750 }}
            placeholder="1500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        {frequency!=="weekly"&&frequency!=="custom"&&<div>
          <label className="label">Due Day of Month (1 - 31)</label>
          <input
            className="input"
            type="number"
            min="1"
            max="31"
            style={{ width: '100%' }}
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            required
          />
        </div>}

        <div>
          <label className="label">Bill category</label>
          <div className="bill-options">{categories.filter(c=>/rent|electricity|emi|education|health|entertainment/i.test(c.name)).map(c=>
            <button type="button" key={c.id} aria-pressed={c.id===categoryId} onClick={()=>setCategoryId(c.id)}><SymbolIcon name={c.icon}/>{c.name.split(' &')[0]}</button>)}</div>
          <select
            className="input"
            style={{ width: '100%' }}
            aria-label="Bill category" value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {!categories.some(c=>c.name.trim().toLowerCase()==='others')&&<option value="__other__">Others</option>}
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Pay From Account</label>
          <select
            className="input"
            style={{ width: '100%' }}
            aria-label="Bill account" required value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          Save Recurring Bill
        </button>
      </form>
    </Sheet>
  )
}

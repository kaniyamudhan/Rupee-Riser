import {AccountSheet} from './Assets'
import {AccountArt} from '../components/AccountArt'
import {Sheet} from '../components/Sheet'
import {DuplicateReview} from '../components/DuplicateReview'
import {ACCOUNT_TYPE_LABELS} from '../data/defaults'
import {SymbolIcon} from '../components/Symbol'
import {Statement} from '../components/Statement'
import {useState} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {parseAlert,type AlertItem} from '../lib/alerts'
import {confirmEvent,enqueue} from '../lib/inbox'
import {db} from '../db'
import {confirmAction} from '../lib/dialog'
import {useToast} from '../components/toast'
import {useAccounts,useCategories} from '../data/useLive'
import {toISO} from '../lib/date'
import {android,NativeSettings,ParserLab} from '../components/Native'
function Review({item}:{item:AlertItem}){
  const accounts=useAccounts(),categories=useCategories()
  const [row,change]=useState(item)
  const [date,setDate]=useState(toISO(new Date(row.at)))
  const [busy,work]=useState(false)
  const toast=useToast()
  const currency=item.currency||'INR'
  const [picker,open]=useState(''),eligible=accounts.filter(a=>!a.archived&&(a.currency||'').toUpperCase()===currency)
  const matches=eligible.filter(a=>{
    const bank=item.bank&&a.name.toUpperCase().includes(item.bank)
    if(item.last4&&a.last4)return item.last4===a.last4&&(!item.bank||bank)
    return bank
  })
  const chosen=eligible.find(a=>a.id===row.accountId)||(matches.length===1?matches[0]:undefined)
  const original=useLiveQuery(async()=>item.match?db.events.get(item.match):Promise.resolve(undefined),[item.match])
  const pending=['Review','Duplicate'].includes(item.state)
  return <article className="card payment-card">
    <header><span className="mail-seal"><SymbolIcon name={item.type==='income'?'Banknote':'Wallet'} size={24}/></span>
      <strong>{item.merchant||'Merchant unknown'}</strong><b>{currency} {item.amount.toLocaleString('en-IN',{minimumFractionDigits:2})}</b>
    </header>
    <p>{item.type} · {new Date(item.at).toLocaleDateString()} {item.last4&&'••••'+item.last4}</p>
    {item.match&&pending&&<b className="duplicate-label">Possible duplicate · {original?.merchant} {original?.amount} · {original?.source} {original?.state}</b>}
    {pending&&<>
      <details open={!chosen||!row.categoryId}><summary>{chosen?.name||'Choose account'} · Review details</summary>
      <div className="payment-fields">
        <label>Merchant<input aria-label="Merchant" placeholder="Merchant" className="input" value={row.merchant||''} onChange={e=>change({...row,merchant:e.target.value})}/></label>
        <label>Amount ({currency})<input aria-label="Amount" className="input" type="number" value={row.amount||''} onChange={e=>change({...row,amount:Number(e.target.value)})}/></label>
        <label>Payment date<input aria-label="Payment date" type="date" className="input" value={date} onChange={e=>setDate(e.target.value)}/></label>
        <label>Direction<select aria-label="Direction" value={row.type} onChange={e=>change({...row,type:e.target.value as AlertItem['type'],categoryId:undefined})}><option value="expense">Expense</option><option value="income">Income</option></select></label>
        <button className="btn" aria-label="Account" onClick={()=>open('pick')}>{chosen?(row.accountId?'':'Suggested · ')+chosen.name:'Choose account'} ▾</button>
        {picker==='pick'&&<Sheet title={'Choose account · '+currency} onClose={()=>open('')}>
          {eligible.map(a=><button className="txn-row rapi-account" key={a.id} onClick={()=>{change({...row,accountId:a.id});open('')}}>
            <AccountArt type={a.icon||a.type}/><span>{a.name}<br/>{ACCOUNT_TYPE_LABELS[a.type]} {a.instrument} {a.last4&&'••••'+a.last4}</span>{chosen?.id===a.id?'✓':''}
          </button>)}
          <p>Only active {currency} accounts can receive this payment.</p>
          <button className="btn btn-primary" onClick={()=>open('create')}>+ New account</button>
        </Sheet>}
        {picker==='create'&&<AccountSheet account={null} currency={currency} onClose={()=>open('pick')} onDelete={()=>{}}/>}
        <label>Category<select aria-label="Category" value={row.categoryId||''} onChange={e=>change({...row,categoryId:e.target.value})}><option value="">Category</option>{categories.filter(c=>c.kind===row.type).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
</details>      <div className="payment-actions"><button className="btn btn-primary" disabled={busy||!date||row.amount<=0||!chosen||!row.categoryId} onClick={async()=>{
        work(true)
        try{await confirmEvent({...row,accountId:chosen?.id},date);toast.show(' Payment recorded')}
        catch(e){toast.show(e instanceof Error?e.message:'Unable to save')}
        finally{work(false)}
      }}>{item.match?'Confirm separate payment':'Confirm'}</button>
      <button className="btn" disabled={busy} onClick={async()=>{
        if(await confirmAction('Reject '+currency+' '+item.amount+' from '+item.source+'? No ledger entry will be created.')){
          await db.events.where('id').equals(row.id).filter(x=>x.state===item.state).modify({state:'Ignored'})
        }
      }}>Reject</button>
</div>    </>}
  </article>
}
export default function Inbox({settings=false}:{settings?:boolean}){
  const events=useLiveQuery(()=>db.events.orderBy('at').reverse().toArray(),[],[])
  const rules=useLiveQuery(()=>db.settings.where('key').startsWithAnyOf('mapping:','merchant:').toArray(),[],[])
  const categories=useCategories(),accounts=useAccounts()
  const [tab,show]=useState('Pending')
  const [text,write]=useState('')
  const toast=useToast()
  const pending=events.filter(e=>e.state==='Review'||e.state==='Duplicate')
  const attention=pending.filter(e=>!e.accountId||!e.categoryId)
  const list=tab==='Needs attention'?attention:tab==='Pending'?pending:events.filter(e=>e.state===tab)
  if(!settings)return <div className="cottage mailbox">    <header className="mail-head">
      <span className="mail-seal"><SymbolIcon name="Inbox" size={32}/></span>
      <div><h2>Smart Inbox</h2><span role="status">{pending.length?pending.length+' awaiting review':'All caught up'}</span></div>
    </header>
{pending.map(item=><Review key={item.id} item={item}/>)}</div>
  return <div className="cottage mailbox">
    {android?<NativeSettings/>:<ParserLab/>}
    <details><summary>Detection history</summary>
    <select aria-label="Inbox section" value={tab} onChange={e=>show(e.target.value)}>
      {['Pending','Needs attention','Review','Duplicate','Auto-saved','Confirmed','Ignored'].map(t=>
        <option key={t} value={t}>{t} · {t==='Needs attention'?attention.length:t==='Pending'?pending.length:events.filter(e=>e.state===t).length}</option>)}
    </select>
    {list.map(item=><Review key={item.id} item={item}/>)}
    {!list.length&&<div className="mail-empty"><SymbolIcon name="CircleCheck" size={32}/><p>No payments in this section.</p></div>}
</details>    <details><summary><SymbolIcon name="Clipboard"/> Paste a payment alert</summary>
    <p>Use a successful INR, USD, GBP, CAD, AUD, SGD or EUR payment message without passwords or codes. You review it before saving.</p>
    <textarea className="input" placeholder="Paste payment text" value={text} onChange={e=>write(e.target.value)}/>
    <button className="btn btn-primary" onClick={async()=>{
      const event=parseAlert(text);write('')
      if(!event)return toast.show('No clear successful payment found')
      if(await enqueue(event))toast.show('Matching alert found. Check existing payments before saving.')
      const state=(await db.events.get(event.id))?.state
      show(!state||state==='Review'||state==='Duplicate'?'Pending':state)
    }}>Preview payment</button></details><DuplicateReview/><Statement/>
    <details><summary>Local rules · {rules.length}</summary>{rules.map(r=>{
      const options=r.key.startsWith('mapping:')?accounts.filter(a=>!a.archived):categories.filter(c=>c.kind===r.key.split(':')[1])
      return <div key={r.key}>{r.key}<select aria-label={r.key} value={String(r.value)} onChange={e=>db.settings.update(r.key,{value:e.target.value})}>
        {options.map(option=><option key={option.id} value={option.id}>{option.name}</option>)}</select>
      <button className="btn" onClick={async()=>{if(await confirmAction('Remove '+r.key+' for future payments?'))await db.settings.delete(r.key)}}>Delete rule</button></div>
    })}</details>
  </div>
}


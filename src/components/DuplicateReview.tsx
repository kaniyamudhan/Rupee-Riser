import {useLiveQuery} from 'dexie-react-hooks'
import {db} from '../db'
import {deleteTransaction} from '../data/mutations'
import {useAccounts,useTransactions} from '../data/useLive'
import {confirmAction} from '../lib/dialog'
import {useToast} from './toast'
import type {Txn} from '../types'

export function DuplicateReview(){
  const seconds=useLiveQuery(async()=>Number((await db.settings.get('matchSeconds'))?.value||180))
  const accounts=useAccounts(),rows=useTransactions(),toast=useToast()
  const groups=new Map<string,Txn[]>()
  for(const t of rows){
    if(t.type==='transfer')continue
    const key=JSON.stringify([t.date,t.amount,t.type,accounts.find(a=>a.id===t.accountId)?.currency])
    const group=groups.get(key)||[]
    group.push(t)
    groups.set(key,group)
  }
  const possible=[...groups.values()].filter(g=>g.length>1)
  async function remove(t:Txn){
    if(!await confirmAction('Delete only '+t.date+' '+t.type+' '+t.amount+' '+(t.merchant||t.note||'')+' and any attached photo? Other entries stay unchanged.'))return
    try{
      await db.transaction('rw',[db.transactions,db.photos,db.recurringBills,db.events],async()=>{
        if(JSON.stringify(await db.transactions.get(t.id))!==JSON.stringify(t))throw Error()
        await deleteTransaction(t.id)
      })
    }catch{toast.show('Ledger changed or unavailable. Review again.')}
  }
  return <details><summary>Possible ledger duplicates · {possible.length} groups</summary>
    <label>Alert matching window<select value={seconds||180} onChange={e=>db.settings.put({key:'matchSeconds',value:Number(e.target.value)})}>
      {[30,60,180,300].map(n=><option key={n} value={n}>{n} seconds</option>)}</select></label>
    <p>Equal payments on one day can be genuine. Keep both unless you have verified the duplicate.</p>
    {possible.map(group=><article className="card" key={group[0]!.id}>{group.map(t=><div key={t.id}>
      <p>{t.date} {t.time} · {t.type} {t.amount} · {accounts.find(a=>a.id===t.accountId)?.name} · {t.merchant} {t.note}</p>
      <small>Added {new Date(t.createdAt).toLocaleString()} · {t.id.slice(-6)}</small>
      <button className="btn danger" onClick={()=>remove(t)}>Delete this entry</button>
    </div>)}</article>)}
  </details>
}

import {FilePicker} from '../components/FilePicker'
import {useState} from 'react'
import {csvRows,statementRow} from '../lib/statement'
import {useAccounts} from '../data/useLive'
import {enqueue} from '../lib/inbox'
import {useToast} from './toast'
import type {AlertItem} from '../lib/alerts'

export function Statement(){
  const [rows,load]=useState<string[][]>([])
  const [mapping,map]=useState([0,1,2,-1])
  const [account,select]=useState('')
  const [preview,view]=useState<AlertItem[]>([])
  const accounts=useAccounts()
  const toast=useToast()
  return <details><summary>Import INR statement · CSV</summary>
    <p>Use settled payments only. Dates must be YYYY-MM-DD. Negative amounts are debits. Select a short merchant column without personal or authentication details.</p>
    <FilePicker title="Choose statement" hint="CSV · 2 MB" accept=".csv,text/csv" onChange={async e=>{
      const file=e.target.files?.[0]
      view([]);load([])
      if(!file||file.size>2e6)return toast.show('Choose a CSV under 2 MB')
      try{load(csvRows(await file.text()))}catch(err){toast.show(String(err))}
    }}/>
    {rows[0]&&<>
      <select className="input" value={account} onChange={e=>{select(e.target.value);view([])}}><option value="">Choose account</option>{accounts.filter(a=>a.currency==='INR'&&!a.archived).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      {['Date','Signed amount','Merchant','Reference'].map((title,i)=><label key={title}>{title}
        <select className="input" value={mapping[i]} onChange={e=>{view([]);map(mapping.map((v,j)=>j===i?+e.target.value:v))}}>
          {i>=2&&<option value={-1}>Skip</option>}
          {rows[0]?.map((name,k)=><option key={k} value={k}>{name}</option>)}
        </select></label>)}
      <button className="btn" disabled={!account} onClick={async()=>{
        try{view(await Promise.all(rows.slice(1).map((row,i)=>statementRow(row,mapping,account,i))))}
        catch(err){toast.show(String(err))}
      }}>Preview rows</button>
      {!!preview.length&&<>
        <div style={{maxHeight:240,overflow:'auto'}}>{preview.map(r=><p key={r.id}>{new Date(r.at).toLocaleDateString()} · {r.merchant} · {r.type} ₹{r.amount}</p>)}</div>
        <button className="btn btn-primary" onClick={async()=>{
          try{for(const row of preview)await enqueue(row);load([]);view([]);toast.show('Review imported rows in the inbox')}
          catch{toast.show('Import interrupted. Retry with the same file.')}
        }}>Send {preview.length} rows for review</button>
      </>}
    </>}
  </details>
}

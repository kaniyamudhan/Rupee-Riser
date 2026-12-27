import {useState,useEffect} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {db} from '../db'
import {SymbolIcon} from './Symbol'

export function InboxNotice({active,open}:{active:boolean;open:()=>void}){
  const pending=useLiveQuery(()=>db.events.where('state').anyOf('Review','Duplicate').primaryKeys(),[],[])
  const [seen,dismiss]=useState<string[]>([])
  const visible=!active&&pending.some(id=>!seen.includes(id))
  useEffect(()=>{
    if(!visible)return
    const timeout=setTimeout(()=>dismiss(pending),10000)
    return ()=>clearTimeout(timeout)
  },[visible,pending])
  if(!visible)return null
  return <aside className="payment-alert" role="status">
    <button onClick={()=>{dismiss(pending);open()}}>
      <span className="mail-seal"><SymbolIcon name="Inbox" size={25}/></span>
      <span><strong>Smart Inbox</strong><small>{pending.length} payment{pending.length===1?'':'s'} to review</small></span>
      <b>Review</b>
    </button>
    <button aria-label="Dismiss payment notification" onClick={()=>dismiss(pending)}><SymbolIcon name="X"/></button>
  </aside>
}

import {useLiveQuery} from 'dexie-react-hooks'
import {db} from '../db'
import {engage} from '../data/activity'
import {uid} from '../lib/id'
import {todayISO} from '../lib/date'
import type {Session} from '../lib/engagement'
import {useToast} from './toast'

async function journeys(){
 return (await db.settings.where('key').startsWith('journey:').toArray()).map(r=>r.value as Session)
}
export function useSessions(){return useLiveQuery(journeys)??[]}
export function Sessions({date,rows}:{date:string;rows:Session[]}){
 const toast=useToast()
 const active=rows.find(r=>r.end===undefined)
 const selected=rows.filter(r=>r.date===date)
 async function toggle(){
  try{
   await db.transaction('rw',db.settings,db.streaks,db.pointTransactions,async()=>{
    const open=(await journeys()).find(r=>r.end===undefined)
    if(open?.id!==active?.id||date!==todayISO())return
    const now=Date.now()
    if(open&&now<=open.start)throw Error()
    const row=open?{...open,end:now}:{id:uid('visit'),date,start:now}
    await db.settings.put({key:'journey:'+row.id,value:row})
    await engage(open?'out':'in',row.id)
   })
  }catch{toast.show('Session could not be saved. Check your clock and retry.')}
 }
 return <section className="card"><strong>Sessions · {date}</strong>
  {date===todayISO()&&<button className="btn" onClick={toggle}>{active?'Check out · '+active.date:'Check in'}</button>}
  {!selected.length&&<p>No sessions started this day.</p>}
  {selected.map(r=>{
   const seconds=Math.floor(((r.end??r.start)-r.start)/1000)
   return <p key={r.id}>{new Date(r.start).toLocaleTimeString()} → {r.end?new Date(r.end).toLocaleString():'In progress'}
    {r.end&&<strong> · {Math.floor(seconds/3600)}h {Math.floor(seconds/60)%60}m {seconds%60}s</strong>}</p>
  })}
 </section>
}

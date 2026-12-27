import {useEffect,useState} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {history} from '../data/activity'
import {summarize} from '../lib/engagement'
import {todayISO} from '../lib/date'
import {useAppSettings} from '../theme'

export function PipCard(){
  const {settings,update}=useAppSettings()
  const [day,setDay]=useState(todayISO)
  const events=useLiveQuery(history)
  useEffect(()=>{
    const timer=setInterval(()=>setDay(todayISO()),30000)
    return ()=>clearInterval(timer)
  },[])
  if(!events)return null
  const state=summarize(events,day)
  return <div className="card pip-status">
    <img src={'/pip_'+(state.done?'celebrating':'welcome')+'.webp'} width="76" height="76" alt="Pip"/>
    <div><strong>🔥 {state.current} day{state.current===1?'':'s'} {state.done?'✓':''}</strong>
      <p>Best {state.longest} · {state.total} active {state.total===1?"day":"days"}</p></div>
    <details><summary>Streak history &amp; personality</summary>
      <label>Pip’s voice <select className="input" value={settings.personality||'Friendly'} onChange={e=>update({personality:e.target.value})}>{['Friendly','Playful','Motivational','Minimal'].map(x=><option key={x}>{x}</option>)}</select></label>
      <p>{state.dates.slice().reverse().join(' · ')||'Complete a habit or write a diary entry to begin.'}</p>
    </details>
  </div>
}

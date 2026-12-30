import {db} from '../db'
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
  const best=useLiveQuery(async()=>(await db.streaks.get('main'))?.bestStreak||0)
  useEffect(()=>{
    const timer=setInterval(()=>setDay(todayISO()),30000)
    return ()=>clearInterval(timer)
  },[])
  if(!events)return null
  const state=summarize(events,day)
  return <div className="card pip-status">
    <div className={'pip-face '+(state.done?'win':'')} key={day+state.done}>
      <img src={state.done?'/rapi_8.webp':'/rapi.webp'} alt="Rapi"/>
      <img src="/rapi_5.webp" alt=""/><img src="/rapi_7.webp" alt=""/>
    </div>
    <div><strong className="pip-count" key={state.current}><img className="ember" src="/ember.svg" alt=""/> {state.current} day{state.current===1?'':'s'} </strong>
      <p>Best {Math.max(state.longest,best||0)} · {state.total} active {state.total===1?"day":"days"}</p></div>
    <details><summary>Streak history &amp; personality</summary>
      <label>Rapi’s voice <select className="input" value={settings.personality||'Friendly'} onChange={e=>update({personality:e.target.value})}>{['Friendly','Playful','Motivational','Minimal'].map(x=><option key={x}>{x}</option>)}</select></label>
      <p>{state.dates.slice().reverse().join(' · ')||'Complete a habit or write a diary entry to begin.'}</p>
    </details>
  </div>
}

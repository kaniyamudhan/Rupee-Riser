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
      <img src={state.done?'/pip_cool.webp':'/pip_happy.webp'} alt="Pip"/>
      <img src="/pip_wink.webp" alt=""/><img src="/pip_blink.webp" alt=""/>
    </div>
    <div><strong className="pip-count" key={state.current}>🔥 {state.current} day{state.current===1?'':'s'} {state.done?'✓':''}</strong>
      <p>Best {Math.max(state.longest,best||0)} · {state.total} active {state.total===1?"day":"days"}</p></div>
    <details><summary>Streak history &amp; personality</summary>
      <label>Widget language<select className="input" value={settings.pipLanguage||'auto'} onChange={e=>update({pipLanguage:e.target.value})}>
        <option value="auto">Device language</option><option value="en">English</option><option value="ta">தமிழ்</option>
      </select></label>
      <label>Pip’s voice <select className="input" value={settings.personality||'Friendly'} onChange={e=>update({personality:e.target.value})}>{['Friendly','Playful','Motivational','Minimal'].map(x=><option key={x}>{x}</option>)}</select></label>
      <p>{state.dates.slice().reverse().join(' · ')||'Complete a habit or write a diary entry to begin.'}</p>
    </details>
  </div>
}

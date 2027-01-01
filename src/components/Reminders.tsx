import {registerPlugin,Capacitor} from '@capacitor/core'
import {useEffect,useState} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {useToast} from './toast'
import {db} from '../db'

import {scheduled} from '../lib/schedule'
import {occurrences} from '../lib/occurrences'
import {todayISO,shiftMonth,shiftDay} from '../lib/date'
const android=Capacitor.getPlatform()==='android'
const bridge=registerPlugin<{test():Promise<void>;sync(p:{plan:string}):Promise<void>;status(p:{ask:boolean}):Promise<{allowed:boolean}>}>('Reminders')
const labels={bills:'Bills',habits:'Habits',planning:'Monthly planning',inbox:'Smart Inbox',achievements:'Streak milestones'}
const defaults={bills:true,habits:true,planning:true,inbox:true,achievements:true,start:'22:00',end:'07:00'}
const key='reminders.v1'
export function ReminderPreferences(){
 const prefs=useLiveQuery(async()=>({...defaults,...(await db.settings.get(key))?.value as typeof defaults}),[],defaults)
 const [allowed,set]=useState(false)
 const [error,warn]=useState('')
 function check(ask=false){bridge.status({ask}).then(r=>set(r.allowed)).catch(()=>warn('Check notification access in Android settings.'))}
 useEffect(()=>{
  const refresh=()=>{if(android&&!document.hidden)check()}
  refresh();document.addEventListener('visibilitychange',refresh)
  return ()=>document.removeEventListener('visibilitychange',refresh)
 },[])
 if(!android)return <p>Background reminders are available in the Android app.</p>
 function change(k:string,v:boolean|string){void db.settings.put({key,value:{...prefs,[k]:v}})}
 return <><button className="btn" onClick={()=>check(true)}>Notifications · {allowed?'Allowed':'Off · Enable'}</button>{allowed&&<button className="btn" onClick={()=>bridge.test().then(()=>warn('Test sent. Check your notifications.')).catch(()=>warn('Enable notifications in Android Settings.'))}>Send test notification</button>}{error}
 {Object.entries(labels).map(([k,v])=><p key={k}><label><input type="checkbox" checked={prefs[k as keyof typeof labels]} onChange={e=>change(k,e.target.checked)}/> {v}</label></p>)}
 {(['start','end'] as const).map(k=><label key={k}>Quiet hours {k}<input type="time" value={prefs[k]} onChange={e=>e.target.value&&change(k,e.target.value)}/></label>)}</>
}
export function useAttention(){
 const toast=useToast()
 const [today,tick]=useState(todayISO)
 useEffect(()=>{const timer=setInterval(()=>tick(todayISO()),60000);return ()=>clearInterval(timer)},[])
 const data=useLiveQuery(async()=>{
  const [bills,habits,logs,cats,events,goals,contributions,preferences]=await Promise.all([
   db.recurringBills.toArray(),db.habits.toArray(),db.habitLogs.where('date').aboveOrEqual(today).toArray(),db.categories.toArray(),
   db.events.where('state').anyOf('Review','Duplicate').count(),db.goals.toArray(),db.goalContributions.toArray(),db.settings.get(key)])
  const prefs={...defaults,...preferences?.value as typeof defaults}
  const month=today.slice(0,7)
  const due=[-1,0,1,2,3].flatMap(n=>occurrences(bills,shiftMonth(month,n))).filter(b=>!b.paid).map(b=>b.date)
  const budgets=!cats.some(c=>c.kind==='expense'&&c.monthlyBudget)
  const days:Record<string,Record<string,string>>={}
  for(let i=0;i<90;i++){
   const date=shiftDay(today,i),m=date.slice(0,7)
   const day:Record<string,string>={}
   const plan=habits.filter(h=>!h.isArchived&&(!h.planMonth||h.planMonth===m))
   const incomplete=plan.some(h=>scheduled(h,date)&&!logs.some(l=>l.date===date&&l.habitId===h.id&&l.completed))
   if(incomplete)day.habits='pending'
   else if(!plan.length&&date.endsWith('-05'))day.habits='setup'
   const delta=[0,-2,1,3].find(n=>due.includes(shiftDay(date,n)))
   if(delta!==undefined)day.bills=String(delta)
   if(/-(01|03)$/.test(date)){
    const tasks=[budgets&&'budget',!plan.length&&'habits',!bills.length&&'bills',goals.some(g=>g.savedAmount<g.targetAmount&&!contributions.some(c=>c.goalId===g.id&&c.date.startsWith(m)))&&'goals'].filter(Boolean)
    if(tasks.length)day.planning=tasks.join(', ')
   }
   days[date]=day
  }
  const streak=await db.streaks.get('main')
  if(streak?.lastActivityDate===today&&[3,7,14,30,60,100,365].includes(streak.currentStreak))days[today].achievements='yes'
  const dots:Record<string,boolean>={inbox:events>0,budgets,bills:due.some(d=>d<=shiftDay(today,3)),habits:habits.some(h=>scheduled(h,today)&&!logs.some(l=>l.date===today&&l.habitId===h.id&&l.completed))}
  return {dots,plan:JSON.stringify({prefs,days,inbox:events>0})}
 },[today])
 const plan=data?.plan
 useEffect(()=>{if(android&&plan)void bridge.sync({plan}).catch(()=>toast.show('Reminders could not sync. Reopen the app to retry.'))},[plan])
 return data?.dots||{}
}

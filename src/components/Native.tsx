import {db} from '../db'
import {parseAlert} from '../lib/alerts'
import {useLiveQuery} from 'dexie-react-hooks'
import {history} from '../data/activity'
import {summarize} from '../lib/engagement'
import {scheduled} from '../lib/schedule'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {useEffect,useState} from 'react'
import type {AlertItem} from '../lib/alerts'
import {enqueue} from '../lib/inbox'
import {useAppSettings} from '../theme'
import {useAccounts,useGoals,useHabitLogs,useHabits,useTransactions} from '../data/useLive'
import {todayISO} from '../lib/date'
import {monthTotals,netWorth} from '../lib/calc'
import {formatMoney} from '../lib/money'
import {useToast} from './toast'

export const android=Capacitor.getPlatform()==='android'
type Status={midorima:boolean;detection:boolean;restricted?:boolean;pipEnabled:boolean;pipCount:number;pinSupported:boolean;metrics:Record<string,string|number>;connected:boolean;permission:boolean;read:boolean;pending:number;access:boolean;personal:boolean;sms:boolean;packages:string[];error:boolean}
export const native=registerPlugin<{
  widgetFont(p:{reset:boolean}):Promise<Status>
  detection(p:{enabled:boolean}):Promise<Status>
  testParser(p:{sample:string}):Promise<Partial<AlertItem>>;clearStats():Promise<Status>;recent():Promise<Status>;authenticate():Promise<void>;status():Promise<Status>;access(p?:{defaults:boolean}):Promise<void>;widget(p:{enabled:boolean;pin?:boolean}):Promise<Status>;sms(p:{enabled:boolean}):Promise<Status>
  sharedPayment():Promise<{payment?:Partial<AlertItem>}>
  pickSource():Promise<{pkg?:string}>
  selectSource(p:{pkg:string;enabled:boolean}):Promise<Status>
  drain():Promise<{events:AlertItem[];action?:string}>;ack(p:{id:string;duplicate:boolean}):Promise<void>
  snapshot(p:Record<string,string>):Promise<void>;reset():Promise<void>
}>('Riser')
async function syncNow(){
  const {events}=await native.drain()
  for(const item of events){
    const duplicate=await enqueue(item,true)
    await native.ack({id:item.id,duplicate})
  }
  return native.status()
}
export function NativeSync({route}:{route:(action:string)=>void}){
  const {settings:s}=useAppSettings()
  const toast=useToast()
  const [refresh,bump]=useState(0)
  const [today,setDay]=useState(todayISO)
  const tx=useTransactions(),accounts=useAccounts()
  const month=monthTotals(tx,today.slice(0,7))
  const habits=useHabits().filter(h=>scheduled(h,today))
  const logs=useHabitLogs(today)
  const done=habits.filter(h=>logs.some(l=>l.completed&&l.habitId===h.id)).length
  const goals=useGoals()
  const g=goals.find(x=>x.id===s.widgetGoal)||goals[0]
  const fmt=(n:number)=>formatMoney(n,s.currency,s.locale)
  const finance=s.widgetValues?today.slice(5)+' −'+fmt(tx.filter(t=>t.date===today&&t.type==='expense').reduce((a,t)=>a+t.amount,0))+' · Mo −'+fmt(month.expense)+' +'+fmt(month.income)+' · Bal '+fmt(netWorth(accounts,tx)):'Values hidden'
  const goal=s.widgetValues&&g?g.title+' '+Math.floor(100*g.savedAmount/g.targetAmount)+'% • '+fmt(Math.max(0,g.targetAmount-g.savedAmount))+' left':'Open goals'
  const records=useLiveQuery(history)
  const best=useLiveQuery(async()=>(await db.streaks.get('main'))?.bestStreak||0)
  const dates=records&&JSON.stringify(summarize(records,today).dates)
  const latest=records?.reduce((n,e)=>Math.max(n,e.at),0)||0
  const progress=done+'/'+habits.length+' · '+Math.round(done*100/(habits.length||1))+'% · '+Math.max(0,...habits.map(h=>h.currentStreak))+'d · '+today.slice(5)
  useEffect(()=>{if(dates&&best!==undefined)void native.snapshot({best:String(best),language:s.pipLanguage||(s.locale==="ta-IN"?"ta":"auto"),dates,latest:String(latest),personality:s.personality||'Friendly',Finance:finance,Goals:goal,Habits:progress}).catch(()=>toast.show('Widget refresh failed'))},[finance,goal,progress,dates,latest,s.personality,s.pipLanguage,s.locale,best,refresh])
  useEffect(()=>{
    let active=true
    async function sync(){
      if(document.hidden)return
      setDay(todayISO())
      try{
        const {events,action}=await native.drain()
        if(!active)return
        if(action)route(action)
        const {payment}=await native.sharedPayment()
        if(payment&&active){
          const amount=Number(payment.amount)
          if(!amount||!payment.type)toast.show('No supported payment found in shared text.')
          else if(window.confirm('Add shared '+payment.type+' '+(payment.currency||'INR')+' '+amount+' to Smart Inbox for review?')){
            await enqueue({...payment,amount,type:payment.type,at:Date.now(),id:crypto.randomUUID(),source:'Share',state:'Review'})
            route('inbox')
          }
        }
        for(const item of events){const duplicate=await enqueue(item,true);await native.ack({id:item.id,duplicate})}
      }catch{if(active)toast.show('Inbox sync interrupted. Reopen to retry.')}
    }
    queueMicrotask(()=>{if(active)void sync()})
    function foreground(){if(!document.hidden){bump(n=>n+1);void sync()}}
    const timer=setInterval(sync,30000)
    window.addEventListener('focus',sync)
    document.addEventListener('visibilitychange',foreground)
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',foreground)}
  },[])
  return null
}
const sources:Record<string,string>={'com.truecaller':'Truecaller','com.google.android.apps.messaging':'Google Messages','com.samsung.android.messaging':'Samsung Messages','com.google.android.apps.nbu.paisa.user':'Google Pay','com.phonepe.app':'PhonePe','net.one97.paytm':'Paytm','in.org.npci.upiapp':'BHIM','com.sbi.lotusintouch':'SBI YONO'}
export function NativeSettings(){
  const waiting=useLiveQuery(()=>db.events.where('state').anyOf('Duplicate','Review').count())
  const [pkg,choose]=useState('')
  const [state,set]=useState<Status>()
  const {settings:s,update}=useAppSettings()
  const goals=useGoals()
  const toast=useToast()
  const error=()=>toast.show('Check notification access in Android Settings.')
  useEffect(()=>{
    const refresh=()=>native.status().then(set).catch(error)
    const timer=setInterval(refresh,10000)
    void refresh();window.addEventListener('focus',refresh)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[])
  return <section className="card cottage"><h3>Payment detection</h3><ParserLab/>
    <p>Android notification access can read all notifications. Only selected sources are parsed locally. Review payments in Smart Inbox.</p>
    {state&&<>
      <label><input type="checkbox" checked={state.detection} onChange={e=>native.detection({enabled:e.target.checked}).then(set).catch(error)}/> Detect payments · {state.detection&&state.connected&&state.access&&state.packages.length?"Active":"Inactive"}</label>
      <details><summary>Supported sources</summary>
      <button className="btn btn-primary" onClick={()=>native.access({defaults:true}).then(()=>native.status()).then(set).catch(error)}>Enable all supported sources</button>
      <button className="btn" onClick={()=>native.access().catch(error)}>Notification access · {state.access?'On':'Off'} →</button>
      {Object.entries({...Object.fromEntries(state.packages.map(k=>[k,k])),...sources}).map(([pkg,name])=><p key={pkg}><label><input type="checkbox" checked={state.packages.includes(pkg)} onChange={e=>native.selectSource({pkg,enabled:e.target.checked}).then(set).catch(error)}/> {name} · {state.packages.includes(pkg)?"On":"Off"}</label></p>)}
      {state.personal&&<label><input type="checkbox" checked={state.sms} onChange={e=>native.sms({enabled:e.target.checked}).then(set).catch(error)}/> Read incoming bank SMS locally · {state.sms?'Allowed':'Off or denied'}</label>}
      <form onSubmit={e=>{e.preventDefault();native.selectSource({pkg:pkg.trim(),enabled:true}).then(set).catch(error);choose('')}}>
        <button type="button" className="btn" onClick={()=>native.pickSource().then(({pkg})=>{if(pkg)choose(pkg)}).catch(()=>toast.show('App picker unavailable. Enter the package name below.'))}>Choose a banking or messaging app</button>
        <input className="input" aria-label="Additional messaging or bank app package" placeholder="com.example.messages" value={pkg} onChange={e=>choose(e.target.value)}/>
        <button disabled={!pkg.trim()} className="btn">Allow this package</button>
      </form>
      </details>
      <details><summary>Missing payments?</summary><p>Background restrictions · {state.restricted==null?"Unavailable":state.restricted?"Restricted":"No Android restriction reported"}. On Vivo, check background activity for both apps and enable payment notification previews. Reconnect to review active alerts. For dismissed alerts share redacted text or import a statement. Android may hide or redact messages.</p></details>
      <details><summary>Listener status</summary><p>Listener {state.connected?'connected':'disconnected'} · Personal SMS build {state.personal?'yes':'no'} · Receive {state.permission?'allowed':'off'} · Read {state.read?'allowed':'off'} · {state.pending} queued · {waiting??"…"} awaiting review</p></details>
      {state.access&&!state.connected&&<p>Access is granted but Android has not connected the listener. Toggle notification access off and on, then refresh.</p>}
      <details><summary>Redacted diagnostics</summary>
        {['Notification','SMS','Parsed at','Synced','Parsed','Duplicates','Rejected','Source','error','Rejected source','Rejected at','Reason'].map((k,i)=>{
          const value=state.metrics[k]
          return <p key={k}>{k} · {(i<4||k==='Rejected at')?(value?new Date(value).toLocaleString():'Never'):value??(i<7?0:'—')}</p>
        })}
        <button className="btn" onClick={()=>native.clearStats().then(set).catch(error)}>Clear diagnostic history</button>
      </details>
      <button className="btn" onClick={()=>native.status().then(set).catch(error)}>Refresh permissions</button>
      <button className="btn" onClick={()=>syncNow().then(set).catch(error)}>Sync pending</button>
      {state.personal&&<button className="btn" onClick={()=>native.recent().then(syncNow).then(set).catch(error)}>Import bank SMS · last 7 days</button>}
      {state.error&&<p>A capture failed. Review missing payments manually.</p>}
    </>}
    <p><label><input type="checkbox" checked={!!s.autoRecord} onChange={e=>update({autoRecord:e.target.checked})}/> Auto-save recognized UPI debits after unlock. Requires a reference, learned merchant category and mapped account. Alerts can be misclassified. Review Auto-saved entries regularly.</label></p>
    {state&&<div className="pip-controls">
      <div className="quest-banner"><strong>Rapi · {state.pipCount} pinned</strong><img className="rapi-bounce" src="/rapi.webp" alt="Rapi"/></div>
      <label className="quest-option"><span>Show Rapi and my streak</span><input type="checkbox" checked={state.pipEnabled} onChange={e=>native.widget({enabled:e.target.checked}).then(set).catch(error)}/></label>
      {!state.pipEnabled&&<p>Paused. Remove the tile by long pressing it on your home screen.</p>}
      {state.pinSupported&&<button className="btn btn-primary" disabled={!state.pipEnabled} onClick={()=>native.widget({enabled:true,pin:true}).then(set).catch(()=>toast.show('Use the launcher widget picker to add Rapi.'))}>Add Rapi to home screen</button>}
    </div>}
    <h3>Home widgets</h3><p>Long press the launcher, choose Widgets, then drag a Rupee Raiser widget to your home screen. Values reflect the last sync while unlocked.</p>
    <label><input type="checkbox" checked={!!s.widgetValues} onChange={e=>update({widgetValues:e.target.checked})}/> Show amounts and goal on the home screen even when locked</label>
    <select aria-label="Widget goal" value={s.widgetGoal||''} onChange={e=>update({widgetGoal:e.target.value})}><option value="">First goal</option>{goals.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select>
  </section>
}

export function ParserLab(){
  const [sample,set]=useState('')
  const [parsed,show]=useState<Partial<AlertItem>>()
  useEffect(()=>{
    let live=true
    show(undefined)
    if(android&&sample)native.testParser({sample}).then(r=>{if(live)show(r)}).catch(()=>{if(live)show({})})
    return ()=>{live=false}
  },[sample])
  const row=android?(parsed?.amount?parsed:null):parseAlert(sample)
  return <details className="card"><summary>Test local parser · nothing saved</summary>
    <p>Use a redacted message. Leave out passwords, PINs and OTPs.</p>
    <textarea className="input" aria-label="Parser sample" value={sample} onChange={e=>set(e.target.value)}/>
    {['SBI A/c XX1234 debited ₹1 to Tara UPI Ref 123456789012 Avl bal ₹800','HDFC NEFT credited INR 12.50','Payment failed ₹1'].map((s,i)=><button className="btn" key={i} onClick={()=>set(s)}>Synthetic {['debit','credit','failure'][i]}</button>)}
    {sample&&(android&&!parsed?'Checking…':row?<p>Detected {row.currency||'INR'} {row.amount} · {row.type==='income'?'Credit':'Debit'} · Bank {row.bank||'unknown'} · Account ••••{row.last4||'—'} · Merchant {row.merchant||'unknown'} · Reference {row.reference||'—'} · Confidence {row.reference&&row.last4?'high':'review'}</p>:<p>Rejected · {/failed|pending|otp|pin|password|request/i.test(sample)?'Authentication or incomplete payment':'No unambiguous successful amount and direction'}</p>)}
  </details>
}

import {Sheet} from './Sheet'
const microphone=registerPlugin<{
  checkPermissions():Promise<{mic:string}>
  requestPermissions(options:{permissions:string[]}):Promise<{mic:string}>
}>('Dictation')

export function PhoneSetup(){
  const key='phone-setup-v1'
  const [open,show]=useState(()=>!localStorage.getItem(key))
  const [status,set]=useState<Status>()
  const [mic,setMic]=useState('')
  const [busy,wait]=useState(false)
  const [message,info]=useState('')
  const refresh=async()=>{
    try{
      set(await native.status())
      setMic((await microphone.checkPermissions()).mic)
    }catch{info('Check app permissions in Android Settings.')}
  }
  useEffect(()=>{
    if(!open)return
    const resume=()=>{if(!document.hidden)void refresh()}
    resume()
    window.addEventListener('focus',resume)
    document.addEventListener('visibilitychange',resume)
    return ()=>{
      window.removeEventListener('focus',resume)
      document.removeEventListener('visibilitychange',resume)
    }
  },[open])
  async function ask(action:()=>Promise<unknown>){
    wait(true);info('')
    try{await action();await refresh()}
    catch{info('Access unavailable. You can retry from Android Settings.')}
    finally{wait(false)}
  }
  function close(){localStorage.setItem(key,'done');show(false)}
  if(!open)return null
  return <Sheet title="Set up your phone" onClose={close}>
    <div className="phone-setup">
      <p>Choose what to allow. You can keep typing and recording payments manually.</p>
      <section><strong>Voice diary and transactions</strong>
        <p>No recording starts here. Offline diary speech is preferred. Optional system speech can use a network.</p>
        <button className="btn" disabled={busy||mic==="granted"||mic==="denied"} onClick={()=>ask(()=>microphone.requestPermissions({permissions:['mic']}))}>{mic==='granted'?'✓ Microphone allowed':'Allow microphone'}</button>
        {mic==='denied'&&<p>Microphone off. Open App info → Permissions to allow it.</p>}
      </section>
      {status?.personal&&<section><strong>Incoming bank texts</strong>
        <p>Receive new SMS for local payment detection. Older texts require a separate import.</p>
        <button className="btn" disabled={busy||status.sms} onClick={()=>ask(()=>native.sms({enabled:true}).then(s=>{if(!s.sms)info('SMS off. You can retry in Smart Inbox.')}))}>{status.sms?'✓ SMS enabled':'Allow incoming SMS'}</button>
      </section>}
      {status&&<section><strong>Payment notifications</strong>
        <p>Android grants access to all notifications. Tap Rupee Raiser and allow access. Only enabled sources are parsed locally.</p>
        <p>{status.packages.length?'Keep your selected sources.':'Choose individual sources in Detection settings after enabling access.'} Manage other banking apps in Detection settings.</p>
        <button className="btn" disabled={busy} onClick={()=>ask(()=>native.access({defaults:false}))}>{status.access?'✓ Access on · Manage':'Open notification access'}</button>
      </section>}
      <small role="status">{message}</small>
      <button className="btn btn-primary" onClick={close}>Continue</button>
    </div>
  </Sheet>
}

export function WidgetFont(){
 const [enabled,set]=useState<boolean>()
 const [busy,wait]=useState(false)
 const toast=useToast()
 useEffect(()=>{if(android)void native.status().then(s=>set(!!s.midorima)).catch(()=>set(false))},[])
 if(!android||enabled===undefined)return null
 async function change(){
  wait(true)
  try{set((await native.widgetFont({reset:!!enabled})).midorima)}
  catch(e){toast.show(e instanceof Error?e.message:'Could not change widget font')}
  finally{wait(false)}
 }
 return <div className="card"><strong>Rapi widget font · {enabled?'Midorima':'System'}</strong>
 <p><button className="btn" disabled={busy} onClick={change}>{enabled?'Restore system font':'Choose Midorima TTF'}</button></p>
 {!enabled&&<small>Select Midorima-PersonalUse-Regular.ttf for personal use. It stays on this phone.</small>}</div>
}
